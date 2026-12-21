// Smoke-test the production site through Cloudflare. Uses a pinned Cloudflare
// edge IP via host-resolver-rules so a cold local DNS cache doesn't matter.
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';

const edgeIp = process.env.EDGE_IP || execFileSync('dig', ['+short', 'A', 'useyawn.com', '@1.1.1.1']).toString().trim().split('\n')[0];
const BASE = 'https://useyawn.com';
let browser;
let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`);
  if (!ok) failed += 1;
};

try {
  browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: [
      '--no-first-run',
      '--no-default-browser-check',
      '--autoplay-policy=no-user-gesture-required',
      `--host-resolver-rules=MAP useyawn.com ${edgeIp}, MAP www.useyawn.com ${edgeIp}`,
    ],
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  const errors = [];
  const origins = new Set();
  const badResponses = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => origins.add(new URL(r.url()).origin));
  page.on('response', (r) => {
    if (r.status() >= 400) badResponses.push(`${r.status()} ${r.url()}`);
  });

  const resp = await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  check('live apex responds 200', resp?.status() === 200, String(resp?.status()));
  check('title', (await page.title()).includes('Yawn'));
  check('canonical domain', (await page.locator('link[rel=canonical]').getAttribute('href')) === 'https://useyawn.com/');
  check('OG image absolute', (await page.locator('meta[property="og:image"]').getAttribute('content')) === 'https://useyawn.com/og.png');
  check('home renders', (await page.locator('h1').innerText()).includes('How would you like'));
  check('sidebar says 9 human-voiced recordings', (await page.locator('.sidebar-card').innerText()).includes('9 human-voiced recordings'));
  check('no removed Learn to Relax track', !(await page.content()).includes('Learn to Relax'));

  // Credits page: 9 open recordings, 4 originals, commercial wording.
  await page.goto(`${BASE}/#/credits`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const openCards = await page.locator('.credit-card').count();
  const yawnRows = await page.locator('.credit-table-row:not(.credit-table-head)').count();
  const creditsText = await page.locator('.page--credits').innerText();
  check('credits lists 9 open recordings', openCards === 9, `cards=${openCards}`);
  check('credits lists 4 Yawn originals', yawnRows === 4, `rows=${yawnRows}`);
  check('credits state commercial-use clearance', creditsText.includes('free for commercial use'));
  check('credits still exclude removed track', !creditsText.includes('Learn to Relax') && !creditsText.includes('Larry Reitz'));

  // NSDR page: one featured recording, no empty library grid.
  await page.goto(`${BASE}/#/nsdr`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  check('NSDR has one featured recording', (await page.locator('.featured').count()) === 1 && (await page.locator('.featured-title').innerText()).includes('Yoga Nidra'));
  check('NSDR note explains one recording', (await page.locator('.nsdr-info').innerText()).includes('commercially'));

  // Play the open recording through Cloudflare and verify time advances.
  await page.locator('.featured .btn--accent').click();
  await page.locator('.player-overlay').waitFor();
  await page.waitForTimeout(2600);
  const t = await page.locator('.player-times span').first().innerText();
  check('audio plays from useyawn.com', t !== '0:00', `time=${t}`);
  check('player shows CC0 credit', (await page.locator('.player-credit').innerText()).includes('CC0 1.0'));
  await page.locator('.player-close').click();
  await page.locator('.mini-icon[aria-label="Close player"]').click();

  // Service worker active on the live domain.
  const sw = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return { ok: false };
    const reg = await navigator.serviceWorker.ready;
    const keys = await caches.keys();
    const cache = await caches.open(keys[0]);
    const cached = (await cache.keys()).map((r) => new URL(r.url).pathname);
    return { ok: !!reg.active, cached };
  });
  check('live service worker active', sw.ok);
  check('live app shell cached', sw.cached.includes('/index.html') && sw.cached.some((p) => p.endsWith('.js')) && sw.cached.some((p) => p.endsWith('.css')));

  // Offline reload.
  await ctx.setOffline(true);
  let offlineOk = false;
  try {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 10000 });
    await page.waitForTimeout(600);
    offlineOk = (await page.locator('h1').innerText()).includes('Rest without');
  } catch (e) {
    console.log('offline reload error:', e.message.split('\n')[0]);
  }
  check('live site works offline after first visit', offlineOk);
  await ctx.setOffline(false);

  // www redirect.
  const www = await page.goto('https://www.useyawn.com/', { waitUntil: 'domcontentloaded' });
  check('www redirects to apex', page.url() === 'https://useyawn.com/' && (www?.status() === 200 || www?.status() === 301), `url=${page.url()} status=${www?.status()}`);

  const uniqueOrigins = [...origins].sort();
  check('no third-party runtime origins', uniqueOrigins.every((o) => o === 'https://useyawn.com' || o === 'https://www.useyawn.com'), uniqueOrigins.join(', '));
  check('no failed requests', badResponses.length === 0, badResponses.slice(0, 4).join(' | '));
  check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));

  await ctx.close();
  console.log(failed ? `${failed} check(s) failed` : 'All live-site checks passed');
  if (failed) process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
