import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173';
let browser;
let failed = 0;
function check(name, ok, extra = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`);
  if (!ok) failed += 1;
}

try {
  browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.clock.install({ time: new Date('2026-12-21T15:00:00') });
  await page.goto(`${BASE}/#/meditation`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.removeItem('yawn.v1.history');
    localStorage.removeItem('yawn.v1.timer');
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('#med-tab-timer').click();
  await page.locator('.timer-idle').waitFor();

  // 5-minute preset, then step down to 1 minute.
  await page.getByRole('button', { name: '5 min', exact: true }).click();
  for (let i = 0; i < 4; i++) await page.locator('.stepper-btn').first().click();
  check('stepper reaches one minute', (await page.locator('.timer-stepper-value').innerText()).replace(/\s+/g, ' ').trim() === '1 min');
  check('summary reflects one minute', (await page.locator('.timer-summary-line').innerText()).startsWith('1 min'));
  check('begin button copy updates', (await page.locator('.timer-start').innerText()).includes('1-minute'));

  await page.locator('.ambient-btn', { hasText: 'Ocean' }).click();
  await page.locator('.timer-start').click();
  await page.locator('.timer-live').waitFor();
  await page.clock.fastForward(10_000);
  await page.waitForTimeout(300);

  check('timer shows 0:50 after 10s', (await page.locator('.timer-time').innerText()) === '0:50', await page.locator('.timer-time').innerText());
  await page.clock.fastForward(51_000);
  await page.waitForTimeout(400);

  const finished = await page.locator('.timer-finished').count();
  check('finished screen appears', finished === 1);
  const history = await page.evaluate(() => JSON.parse(localStorage.getItem('yawn.v1.history') || '[]'));
  check('timer completion logged once', history.length === 1 && history[0].kind === 'timer' && history[0].durationSec === 60, JSON.stringify(history));
  check('finished copy shows duration', (await page.locator('.timer-finished-copy').innerText()).includes('1 min'));

  // Sit again restarts; Done returns to idle.
  await page.locator('.timer-finished .btn--ghost').click();
  await page.waitForTimeout(200);
  check('Done returns to idle setup', (await page.locator('.timer-idle').count()) === 1);

  await page.goto(`${BASE}/#/you`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const mins = await page.locator('.stat-value').allInnerTexts();
  check('You stats include timer minute', mins[0]?.includes('1 min') && mins[2] === '1', mins.join(' | '));
  check('recent list shows timer entry', (await page.locator('.session-title').first().innerText()).includes('Unguided meditation'));

  // Reset flow
  await page.locator('.setting-row--reset .btn').click();
  await page.locator('.reset-confirm .btn--danger').click();
  await page.waitForTimeout(250);
  check('reset clears history', (await page.evaluate(() => JSON.parse(localStorage.getItem('yawn.v1.history') || '[]').length)) === 0);
  check('empty state returns', (await page.locator('.empty-state').count()) === 1);

  await ctx.close();

  // Mobile layout geometry check
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const m = await mctx.newPage();
  await m.goto(`${BASE}/#/nsdr`, { waitUntil: 'networkidle' });
  await m.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('yawn.v1.theme', '"light"');
  });
  await m.reload({ waitUntil: 'networkidle' });
  await m.locator('.featured .btn--accent').click();
  await m.locator('.player-overlay').waitFor();
  await m.waitForTimeout(600);
  const overlayBox = await m.locator('.player-overlay').boundingBox();
  const playBox = await m.locator('.player-play').boundingBox();
  check('mobile overlay fills viewport', overlayBox?.width === 390 && overlayBox?.height === 844, JSON.stringify(overlayBox));
  check('mobile play button fits viewport', !!playBox && playBox.y + playBox.height < 844, JSON.stringify(playBox));
  await m.locator('.player-close').click();
  await m.waitForTimeout(300);
  const geo = await m.evaluate(() => {
    const rect = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), height: Math.round(r.height) };
    };
    return { nav: rect('.bottom-nav'), dock: rect('.bottom-dock'), mini: rect('.mini-player'), vh: window.innerHeight };
  });
  console.log('mobile geometry', JSON.stringify(geo));
  check('mini player sits fully above bottom nav', !!geo.mini && !!geo.nav && geo.mini.bottom <= geo.nav.top, `${geo.mini?.bottom} <= ${geo.nav?.top}`);
  check('mini player stays in viewport', !!geo.mini && geo.mini.top >= 0 && geo.mini.bottom <= geo.vh && geo.mini.left >= 0 && geo.mini.right <= 390, JSON.stringify(geo.mini));
  await mctx.close();

  check('no console errors', errors.length === 0, errors.join(' | '));
  console.log(failed ? `\n${failed} check(s) failed` : '\nAll timer/layout checks passed');
  if (failed) process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
