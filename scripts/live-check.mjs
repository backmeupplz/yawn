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

  // Open Graph / Twitter cards: every required tag, absolute URLs, and a real 1200x630 PNG.
  const meta = await page.evaluate(() => {
    const get = (sel, attr = 'content') => document.querySelector(sel)?.getAttribute(attr) || '';
    return {
      ogType: get('meta[property="og:type"]'),
      ogSite: get('meta[property="og:site_name"]'),
      ogLocale: get('meta[property="og:locale"]'),
      ogUrl: get('meta[property="og:url"]'),
      ogTitle: get('meta[property="og:title"]'),
      ogDesc: get('meta[property="og:description"]'),
      ogImage: get('meta[property="og:image"]'),
      ogImageSecure: get('meta[property="og:image:secure_url"]'),
      ogImageType: get('meta[property="og:image:type"]'),
      ogImageWidth: get('meta[property="og:image:width"]'),
      ogImageHeight: get('meta[property="og:image:height"]'),
      ogImageAlt: get('meta[property="og:image:alt"]'),
      twCard: get('meta[name="twitter:card"]'),
      twTitle: get('meta[name="twitter:title"]'),
      twDesc: get('meta[name="twitter:description"]'),
      twImage: get('meta[name="twitter:image"]'),
      twImageAlt: get('meta[name="twitter:image:alt"]'),
      title: document.title,
      desc: get('meta[name="description"]'),
    };
  });
  check('OG core tags complete', meta.ogType === 'website' && meta.ogSite === 'Yawn' && meta.ogLocale === 'en_US' && meta.ogUrl === 'https://useyawn.com/' && meta.ogTitle === meta.title, JSON.stringify({ t: meta.ogTitle, u: meta.ogUrl }));
  check('OG descriptions present', meta.ogDesc.length > 50 && meta.ogDesc.length < 220 && meta.desc.length > 50, `${meta.ogDesc.length}/${meta.desc.length} chars`);
  check('OG image tags complete', meta.ogImage === 'https://useyawn.com/og.png' && meta.ogImageSecure === 'https://useyawn.com/og.png' && meta.ogImageType === 'image/png' && meta.ogImageWidth === '1200' && meta.ogImageHeight === '630' && meta.ogImageAlt.length > 20, meta.ogImage);
  check('Twitter card tags complete', meta.twCard === 'summary_large_image' && meta.twTitle === meta.ogTitle && meta.twDesc === meta.ogDesc && meta.twImage === 'https://useyawn.com/og.png' && meta.twImageAlt.length > 20);
  const ogFile = await page.evaluate(async () => {
    const res = await fetch('/og.png');
    const buf = new Uint8Array(await res.arrayBuffer());
    const view = new DataView(buf.buffer);
    return { status: res.status, type: res.headers.get('content-type'), bytes: buf.length, signature: String.fromCharCode(...buf.slice(1, 4)), width: view.getUint32(16), height: view.getUint32(20) };
  });
  check('OG image is a 1200x630 PNG', ogFile.status === 200 && ogFile.type === 'image/png' && ogFile.signature === 'PNG' && ogFile.width === 1200 && ogFile.height === 630 && ogFile.bytes > 20000 && ogFile.bytes < 1048576, JSON.stringify(ogFile));

  check('home renders', (await page.locator('h1').innerText()).trim() === 'Today');
  check('home notes open source + MIT', (await page.locator('.page--today').innerText()).includes('open source (MIT)'));
  const homeText = await page.locator('.page--today').innerText();
  check('home states open + original counts', homeText.includes('9 human-voiced recordings') && homeText.includes('16 original Yawn voiceovers'));
  check('home has a Send feedback button', (await page.locator('.feedback-btn').first().innerText()).includes('Send feedback'));
  check('no removed Learn to Relax track', !(await page.content()).includes('Learn to Relax'));

  // Credits page: 9 open recordings, 16 originals, commercial wording.
  await page.goto(`${BASE}/#/credits`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const openEntries = await page.locator('.credit-entry').count();
  const yawnRows = await page.locator('.credit-table-row:not(.credit-table-head)').count();
  const creditsText = await page.locator('.page--credits').innerText();
  check('credits lists 9 open recordings', openEntries === 9, `entries=${openEntries}`);
  check('credits lists 16 Yawn originals', yawnRows === 16, `rows=${yawnRows}`);
  check('credits state commercial-use clearance', creditsText.includes('free for commercial use'));
  check('credits name the new AI voices', ['George', 'Lily', 'Serena'].every((v) => creditsText.includes(v)));
  check('credits still exclude removed track', !creditsText.includes('Learn to Relax') && !creditsText.includes('Larry Reitz'));

  // NSDR page: new 10-minute original, 20-minute original, open yoga nidra.
  await page.goto(`${BASE}/#/nsdr`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  check('NSDR featured is 10-Minute Reset', (await page.locator('.featured-title').innerText()).trim() === '10-Minute Reset');
  const nsdrRows = await page.locator('.track-card-title').allInnerTexts();
  check('NSDR lists Deep Rest and Yoga Nidra', nsdrRows.some((x) => x.includes('Deep Rest')) && nsdrRows.some((x) => x.includes('Yoga Nidra')), nsdrRows.join(', '));
  check('NSDR page keeps the note', (await page.locator('.note').innerText()).includes('You may fall asleep'));
  check('NSDR has the short and long ladder', nsdrRows.some((x) => x.includes('4-Minute Body Scan')) && nsdrRows.some((x) => x.includes('30-Minute Deep Rest')), nsdrRows.join(', '));

  // Meditation + Hypnosis content ladder.
  await page.goto(`${BASE}/#/meditation`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const medText = await page.locator('.page--pillar.pillar-meditation').innerText();
  check('Meditation features 1-Minute Pause and lists 12-Minute Open Awareness', (await page.locator('.featured-title').innerText()).trim() === '1-Minute Pause' && medText.includes('12-Minute Open Awareness') && medText.includes('5-Minute Grounding'));
  await page.goto(`${BASE}/#/hypnosis`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const hypText = await page.locator('.page--pillar.pillar-hypnosis').innerText();
  check('Hypnosis lists 6-Minute Reset and 5 originals', hypText.includes('6-Minute Reset') && hypText.includes('5 Yawn self-hypnosis sessions'));
  await page.goto(`${BASE}/#/nsdr`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);

  // Play the open yoga nidra recording through Cloudflare and verify time advances.
  await page.locator('.track-card', { hasText: 'Yoga Nidra' }).click();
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
    offlineOk = (await page.locator('h1').innerText()).trim() === 'NSDR';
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
