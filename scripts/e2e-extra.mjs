import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173';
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
    args: ['--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto(`${BASE}/#/nsdr`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('yawn.v1.theme', '"light"');
  });
  await page.reload({ waitUntil: 'networkidle' });

  // Open licensed recording (Yoga Nidra, now a row in the NSDR list): play, check UI, skip forward, close, resume.
  const yogaRow = page.locator('.track-card', { hasText: 'Yoga Nidra' });
  await yogaRow.click();
  await page.locator('.player-overlay').waitFor();
  await page.waitForTimeout(2300);
  const t1 = await page.locator('.player-times span').first().innerText();
  check('open recording plays', t1 !== '0:00', `time=${t1}`);
  check('open recording shows About + CC0 credit', (await page.locator('.player-about').count()) === 1 && (await page.locator('.player-credit').innerText()).includes('CC0 1.0'));
  await page.locator('.player-close').click();
  await page.waitForTimeout(300);
  await page.locator('.mini-icon[aria-label="Close player"]').click(); // saves position
  await page.waitForTimeout(250);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('yawn.v1.positions') || '{}'));
  const nsdrPos = saved['open-yoga-nidra-chakras'] || 0;
  check('position saved on close', nsdrPos > 1, `saved=${nsdrPos.toFixed(1)}s`);

  // Replay should resume where it left off.
  await yogaRow.click();
  await page.locator('.player-overlay').waitFor();
  await page.waitForTimeout(1200);
  const tResume = await page.locator('.player-times span').first().innerText();
  const [mm, ss] = tResume.split(':').map(Number);
  const resumedSec = mm * 60 + ss;
  check('replay resumes near saved position', Math.abs(resumedSec - nsdrPos) < 6, `resume=${tResume}, saved=${nsdrPos.toFixed(1)}s`);

  // Skip buttons work.
  await page.locator('.player-skip').last().click();
  await page.waitForTimeout(350);
  const tSkip = await page.locator('.player-times span').first().innerText();
  const [m2, s2] = tSkip.split(':').map(Number);
  check('skip forward moves ~15s', m2 * 60 + s2 >= resumedSec + 13, `${tResume} -> ${tSkip}`);

  // Seek back to 0, close overlay: mini player keeps playing.
  await page.locator('.seek').evaluate((el) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(el, '0');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('.player-close').click();
  await page.waitForTimeout(500);
  const miniSub = await page.locator('.mini-sub').innerText();
  check('mini player keeps audio playing', miniSub.startsWith('Playing'), miniSub);
  await page.locator('.mini-play').click();
  await page.waitForTimeout(300);
  check('mini pause works', (await page.locator('.mini-sub').innerText()).startsWith('Paused'));
  await page.locator('.mini-icon[aria-label="Close player"]').click();

  // Theme persistence across reload.
  await page.locator('.theme-toggle').click();
  await page.waitForTimeout(200);
  await page.reload({ waitUntil: 'networkidle' });
  check('theme persists after reload', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
  await page.locator('.theme-toggle').click();

  // Hash navigation back/forward.
  await page.goto(`${BASE}/#/hypnosis`, { waitUntil: 'networkidle' });
  await page.locator('.featured .btn--accent').click();
  await page.locator('.player-close').click();
  await page.locator('.mini-icon[aria-label="Close player"]').click();
  await page.goBack();
  await page.waitForTimeout(300);
  check('browser back switches view', (await page.locator('h1').innerText()).trim() === 'NSDR');

  check('no console errors', errors.length === 0, errors.join(' | '));
  console.log(failed ? `${failed} failed` : 'All extra checks passed');
  if (failed) process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
