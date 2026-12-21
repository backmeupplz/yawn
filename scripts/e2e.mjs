// End-to-end smoke test with headless Chrome + throwaway profile.
// Captures screenshots into scripts/.shots and prints a JSON report.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173';
const OUT = path.resolve('scripts/.shots');
fs.mkdirSync(OUT, { recursive: true });

const report = { checks: [], errors: [], shots: [] };
let failed = 0;
function check(name, condition, extra = '') {
  report.checks.push({ name, ok: !!condition, extra });
  if (!condition) failed += 1;
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`);
}
async function shot(page, name, opts = {}) {
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, ...opts });
  report.shots.push(file);
  return file;
}

let browser;
try {
  browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required'],
  });

  /* ----------------------------- Desktop flow ---------------------------- */
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    colorScheme: 'light',
  });
  const page = await ctx.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') report.errors.push(`desktop console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => report.errors.push(`desktop pageerror: ${err.message}`));

  await page.goto(`${BASE}/#/hypnosis`, { waitUntil: 'networkidle' });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('yawn.v1.theme', '"light"');
    } catch {}
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.removeItem('yawn.v1.history'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(300);

  // Start featured session
  await page.locator('.featured .btn--accent').click();
  await page.locator('.player-overlay').waitFor();
  await shot(page, 'player-overlay-desktop');
  await page.waitForTimeout(2600);
  const timeText1 = await page.locator('.player-times span').first().innerText();
  check('guided audio starts playing', timeText1 !== '0:00', `time=${timeText1}`);
  check('overlay shows chapter list', (await page.locator('.chapter-btn').count()) >= 5);

  // Pause / resume
  await page.locator('.player-play').click();
  await page.waitForTimeout(400);
  const pausedCaption = await page.locator('.player-stage-caption').innerText();
  check('pause updates state caption', /paused/i.test(pausedCaption), pausedCaption);
  await page.locator('.player-play').click();
  await page.waitForTimeout(500);
  const playingCaption = await page.locator('.player-stage-caption').innerText();
  check('resume updates state caption', /playing/i.test(playingCaption), playingCaption);

  // Jump to a chapter
  const returnChapter = page.locator('.chapter-btn', { hasText: 'Return' });
  await returnChapter.click();
  await page.waitForTimeout(500);
  const tAfterChapter = await page.locator('.player-times span').first().innerText();
  check('chapter click seeks', tAfterChapter !== timeText1, `chapter time=${tAfterChapter}`);
  const currentChapter = await page.locator('.chapter-btn.is-current .chapter-label').innerText();
  check('active chapter updates', currentChapter === 'Return', currentChapter);

  // Seek near the end to trigger completion and history logging
  await page.locator('.seek').evaluate((el, value) => {
    const input = el;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, String(value));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, 476.5);
  await page.waitForTimeout(700);
  // Use the skip forward button until the track ends (max 4 clicks)
  for (let i = 0; i < 6; i++) {
    if (await page.locator('.player-done').count()) break;
    await page.locator('.player-skip').last().click();
    await page.waitForTimeout(350);
  }
  await page.waitForTimeout(1400);
  const done = await page.locator('.player-done').count();
  const hist1 = await page.evaluate(() => JSON.parse(localStorage.getItem('yawn.v1.history') || '[]'));
  check('completion state shown', done === 1, `done=${done}`);
  check('guided completion logged once', hist1.length === 1 && hist1[0].title === 'Clear Focus', JSON.stringify(hist1.map((h) => h.title)));
  await shot(page, 'player-overlay-complete-desktop');

  // Close overlay, mini player appears
  await page.locator('.player-close').click();
  await page.waitForTimeout(300);
  check('mini player visible after closing overlay', (await page.locator('.mini-player').count()) === 1);
  await shot(page, 'hypnosis-with-mini-desktop');
  await page.locator('.mini-icon[aria-label="Close player"]').click();
  await page.waitForTimeout(250);
  check('mini player closes', (await page.locator('.mini-player').count()) === 0);

  // Today stats should reflect the completed session
  await page.goto(`${BASE}/#/you`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const statValues = await page.locator('.stat-value').allInnerTexts();
  check('You page stats update', statValues[0]?.includes('8 min') && statValues[2] === '1', statValues.join(' | '));
  check('recent sessions lists the track', (await page.locator('.session-title').first().innerText()) === 'Clear Focus');
  await shot(page, 'you-with-history-desktop', { fullPage: true });

  // Timer flow
  await page.goto(`${BASE}/#/meditation`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await page.locator('#med-tab-timer').click();
  await page.locator('.timer-idle').waitFor();
  await shot(page, 'timer-idle-desktop', { fullPage: true });
  await page.getByRole('button', { name: '5 min', exact: true }).click();
  await page.locator('.ambient-btn', { hasText: 'Rain' }).click();
  await page.locator('.switch').first().click();
  await page.locator('.timer-start').click();
  await page.locator('.timer-live').waitFor();
  await page.waitForTimeout(1500);
  const t1 = await page.locator('.timer-time').innerText();
  check('timer running and counting down', t1 !== '5:00', `display=${t1}`);
  await shot(page, 'timer-live-desktop');

  // pause / resume
  await page.locator('.timer-live-controls .btn--accent').click();
  await page.waitForTimeout(400);
  const pausedHeading = await page.locator('.timer-live-head .display-2').innerText();
  check('timer pause state', /paused/i.test(pausedHeading), pausedHeading);
  check('timer meta shows ambient', (await page.locator('.timer-live-meta').innerText()).includes('Rain'));
  await page.locator('.timer-live-controls .btn--accent').click();
  await page.waitForTimeout(400);

  // navigate away: timer pill appears
  await page.locator('.side-nav-item', { hasText: 'Today' }).click();
  await page.waitForTimeout(350);
  check('timer pill appears on other pages', (await page.locator('.timer-pill').count()) === 1);
  await shot(page, 'today-with-timer-pill-desktop');
  await page.locator('.timer-pill-btn').click();
  await page.waitForTimeout(250);
  check('pill pauses timer', (await page.locator('.timer-pill-label').innerText()).includes('paused'));
  await page.locator('.timer-pill-main').click();
  await page.waitForTimeout(350);
  check('pill opens timer tab', (await page.locator('.timer-live').count()) === 1 && (await page.locator('#med-tab-timer').getAttribute('aria-selected')) === 'true');
  await page.locator('.timer-live-controls .btn--quiet').click();
  await page.waitForTimeout(250);
  check('ending timer returns to setup', (await page.locator('.timer-idle').count()) === 1);

  // Guided start pauses timer: start timer again, then start a track via hash nav
  await page.getByRole('button', { name: '5 min', exact: true }).click();
  await page.locator('.timer-start').click();
  await page.locator('.timer-live').waitFor();
  await page.locator('#med-tab-guided').click();
  await page.waitForTimeout(200);
  check('timer pill visible on guided tab', (await page.locator('.timer-pill').count()) === 1);
  await page.locator('.featured .btn--accent').click();
  await page.locator('.player-overlay').waitFor();
  await page.waitForTimeout(600);
  // close overlay, timer should now be paused while the mini player plays
  await page.locator('.player-close').click();
  await page.waitForTimeout(300);
  check('starting a guided track pauses the timer', (await page.locator('.timer-pill-label').innerText()).includes('paused'));
  await page.locator('.mini-icon[aria-label="Close player"]').click();
  await page.locator('.timer-pill-main').click();
  await page.locator('.timer-live-controls .btn--quiet').click();

  // Dark theme check
  await page.goto(`${BASE}/#/today`, { waitUntil: 'networkidle' });
  await page.locator('.theme-toggle').click();
  await page.waitForTimeout(500);
  check('theme toggles to dark', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
  await shot(page, 'today-dark-desktop', { fullPage: true });
  await page.locator('.theme-toggle').click();

  await ctx.close();

  /* ----------------------------- Mobile flow ----------------------------- */
  const mctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    colorScheme: 'light',
  });
  const m = await mctx.newPage();
  m.on('console', (msg) => {
    if (msg.type() === 'error') report.errors.push(`mobile console: ${msg.text()}`);
  });
  m.on('pageerror', (err) => report.errors.push(`mobile pageerror: ${err.message}`));
  await m.goto(`${BASE}/#/hypnosis`, { waitUntil: 'networkidle' });
  await m.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('yawn.v1.theme', '"light"');
  });
  await m.reload({ waitUntil: 'networkidle' });
  await m.waitForTimeout(300);
  await m.locator('.featured .btn--accent').click();
  await m.locator('.player-overlay').waitFor();
  await m.waitForTimeout(1600);
  await shot(m, 'player-overlay-mobile');
  const mOverflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check('mobile overlay has no horizontal overflow', !mOverflow);
  await m.locator('.player-close').click();
  await m.waitForTimeout(300);
  check('mobile mini player visible', (await m.locator('.mini-player').count()) === 1);
  await shot(m, 'hypnosis-with-mini-mobile');
  await m.locator('.mini-main').click();
  await m.locator('.player-overlay').waitFor();
  await m.locator('.player-close').click();
  await m.locator('.mini-icon[aria-label="Close player"]').click();

  // Mobile timer
  await m.goto(`${BASE}/#/meditation`, { waitUntil: 'networkidle' });
  await m.locator('#med-tab-timer').click();
  await m.locator('.timer-idle').waitFor();
  await shot(m, 'timer-idle-mobile', { fullPage: true });
  await m.locator('.ambient-btn', { hasText: 'Ocean' }).click();
  await m.locator('.timer-start').click();
  await m.locator('.timer-live').waitFor();
  await m.waitForTimeout(1200);
  await shot(m, 'timer-live-mobile');
  const mLiveOverflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check('mobile timer has no horizontal overflow', !mLiveOverflow);
  await m.locator('.timer-live-controls .btn--quiet').click();
  await mctx.close();
  await page.close().catch(() => {});

  await ctxCloseAll(browser);
  console.log('\nSUMMARY', JSON.stringify({ failed, checks: report.checks.length, errors: report.errors }, null, 2));
  if (failed || report.errors.length) process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}

async function ctxCloseAll(b) {
  for (const c of b.contexts()) await c.close().catch(() => {});
}
