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
    args: ['--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto(`${BASE}/#/open-yoga-nidra-chakras`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('yawn.v1.theme', '"light"');
  });
  await page.reload({ waitUntil: 'networkidle' });

  // Open licensed recording: read about it, play, skip forward, close, resume.
  const start = page.locator('.go .start');
  const clock = () => page.locator('.player-times .clock').first().innerText();
  const seconds = (label) => label.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
  check('about section credits the open recording', (await page.locator('#about').innerText()).includes('CC0 1.0'));
  await start.click();
  await page.locator('.player[open]').waitFor();
  await page.waitForTimeout(2300);
  const t1 = await clock();
  check('open recording plays', t1 !== '0:00', `time=${t1}`);
  await page.locator('.player-skip').last().click();
  await page.waitForTimeout(350);
  const tSkip = await clock();
  check('skip forward moves ~15s', seconds(tSkip) >= seconds(t1) + 13, `${t1} -> ${tSkip}`);
  await page.locator('.player-close').click();
  await page.locator('.mini-icon[aria-label="Close player"]').click(); // saves position
  await page.waitForTimeout(250);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('yawn.v1.positions') || '{}'));
  const position = saved['open-yoga-nidra-chakras'] || 0;
  check('position saved on close', position > 13, `saved=${position.toFixed(1)}s`);

  // Replay should resume where it left off.
  check('start offers to resume', (await start.innerText()).trim() === 'Resume', await start.innerText());
  await start.click();
  await page.locator('.player[open]').waitFor();
  await page.waitForTimeout(1200);
  const tResume = await clock();
  check('replay resumes near saved position', Math.abs(seconds(tResume) - position) < 6, `resume=${tResume}, saved=${position.toFixed(1)}s`);

  // Seek back to 0, close the player: the mini player keeps playing.
  await page.locator('.seek').evaluate((el) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(el, '0');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('.player-close').click();
  const left = () => page.locator('.mini-player .clock').innerText();
  const before = await left();
  await page.waitForTimeout(1600);
  check('mini player keeps audio playing', seconds(await left()) < seconds(before), `${before} -> ${await left()} left`);
  await page.locator('.mini-play').click();
  await page.waitForTimeout(300);
  check('mini pause works', (await page.locator('.mini-play').getAttribute('aria-label')) === 'Play');
  await page.locator('.mini-icon[aria-label="Close player"]').click();

  // Theme persistence across reload.
  await page.locator('.theme-toggle').click();
  await page.waitForTimeout(200);
  await page.reload({ waitUntil: 'networkidle' });
  check('theme persists after reload', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
  await page.locator('.theme-toggle').click();

  // Back and forward.
  await page.locator('nav a', { hasText: 'You' }).click();
  await page.locator('.you').waitFor();
  await page.goBack();
  await page.locator('.rest').waitFor();
  check('browser back switches view', (await page.locator('#rest-title').innerText()) === 'Yoga Nidra', await page.locator('#rest-title').innerText());

  check('no console errors', errors.length === 0, errors.join(' | '));
  console.log(failed ? `${failed} failed` : 'All extra checks passed');
  if (failed) process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
