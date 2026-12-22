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
    args: ['--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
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

  await page.goto(`${BASE}/#/yawn-clear-focus-8`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('yawn.v1.theme', '"light"');
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('.stage.live').waitFor();
  await page.waitForTimeout(900);
  await shot(page, 'home-desktop');

  // The sheet: pull it with the mouse, with the arrow keys, and pick a length from the ruler
  const picked = () => page.locator('#rest-title').innerText();
  const grip = await page.locator('.grip').boundingBox();
  const hand = { x: grip.x + grip.width / 3, y: grip.y + grip.height / 2 };
  await page.mouse.move(hand.x, hand.y);
  await page.mouse.down();
  await page.mouse.move(hand.x, hand.y - 150, { steps: 8 });
  await page.mouse.up();
  const pulled = await picked();
  check('pulling the sheet up picks a longer rest', pulled !== 'Clear Focus', pulled);
  await page.locator('.length').focus();
  await page.keyboard.press('Home');
  check('the Home key goes to the shortest rest', (await picked()) === '2-Minute Reset', await picked());
  await page.locator('.ruler button', { hasText: 'Clear Focus' }).click();
  check('the ruler picks a recording', (await picked()) === 'Clear Focus', await picked());
  check('the address follows the recording', page.url().endsWith('#/yawn-clear-focus-8'), page.url());

  // Start the recording
  const time = () => page.locator('.player-times .clock').first().innerText();
  const state = () => page.locator('.player-play').getAttribute('aria-label');
  await page.locator('.go .start').click();
  await page.locator('.player[open]').waitFor();
  await page.waitForTimeout(2600);
  await shot(page, 'player-desktop');
  const timeText1 = await time();
  check('guided audio starts playing', timeText1 !== '0:00', `time=${timeText1}`);
  check('player shows chapter list', (await page.locator('.chapter-btn').count()) >= 5);

  // Pause / resume
  await page.locator('.player-play').click();
  await page.waitForTimeout(400);
  check('pause offers play', (await state()) === 'Play');
  await page.locator('.player-play').click();
  await page.waitForTimeout(500);
  check('play offers pause', (await state()) === 'Pause');

  // Leave it playing: the mini player takes over and brings the player back
  await page.locator('.player-close').click();
  await page.waitForTimeout(500);
  check('mini player visible after closing the player', (await page.locator('.mini-player').count()) === 1);
  await shot(page, 'home-with-mini-desktop');
  await page.locator('.mini-main').click();
  await page.locator('.player[open]').waitFor();

  // Jump to a chapter
  await page.locator('.chapter-btn', { hasText: 'Return' }).click();
  await page.waitForTimeout(500);
  const tAfterChapter = await time();
  check('chapter click seeks', tAfterChapter !== timeText1, `chapter time=${tAfterChapter}`);
  const currentChapter = await page.locator('.chapter-btn[aria-current]').innerText();
  check('active chapter updates', currentChapter.includes('Return'), currentChapter.replace(/\s+/g, ' '));

  // Seek near the end to trigger completion and history logging
  await page.locator('.seek').evaluate((el, value) => {
    const input = el;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, String(value));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, 476.5);
  await page.waitForTimeout(700);
  // Use the skip forward button until the track ends (max 6 clicks)
  for (let i = 0; i < 6; i++) {
    if (await page.locator('.after').count()) break;
    await page.locator('.player-skip').last().click();
    await page.waitForTimeout(350);
  }
  await page.waitForTimeout(1400);
  const done = await page.locator('.player-title').innerText();
  const hist1 = await page.evaluate(() => JSON.parse(localStorage.getItem('yawn.v1.history') || '[]'));
  check('completion state shown', done === 'That was 8 minutes', done);
  check('guided completion logged once', hist1.length === 1 && hist1[0].title === 'Clear Focus', JSON.stringify(hist1.map((h) => h.title)));
  await shot(page, 'player-complete-desktop');

  // Done: a finished recording leaves nothing behind
  await page.locator('.after .start').click();
  await page.waitForTimeout(500);
  check('done puts the recording away', (await page.locator('.player[open], .mini-player').count()) === 0);

  // The week reflects the completed session
  await page.goto(`${BASE}/#/you`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const week = await page.locator('.you').innerText();
  check('You page counts the session', week.includes('8 min this week') && week.includes('1 session'), week.replace(/\s+/g, ' ').slice(0, 80));
  check('recent sessions lists the track', (await page.locator('.session-title').first().innerText()) === 'Clear Focus');
  await shot(page, 'you-with-history-desktop', { fullPage: true });

  // Timer flow
  await page.locator('nav a', { hasText: 'Timer' }).click();
  await page.locator('.timer-start').waitFor();
  await page.locator('.ruler button', { hasText: 'Five minutes' }).click();
  await page.locator('.options select').first().selectOption('rain');
  await page.locator('.options select').nth(1).selectOption('5');
  await page.waitForTimeout(900);
  await shot(page, 'timer-desktop');
  await page.locator('.timer-start').click();
  await page.locator('.timer-time').waitFor();
  await page.waitForTimeout(1500);
  const t1 = await page.locator('.timer-time').innerText();
  check('timer running and counting down', t1 !== '5:00', `display=${t1}`);
  await shot(page, 'timer-running-desktop');

  // pause / resume
  const line = () => page.locator('.deck [role=status]').innerText();
  await page.locator('.player-play').click();
  await page.waitForTimeout(400);
  check('timer pause state', /paused/i.test(await line()), await line());
  await page.locator('.player-play').click();
  await page.waitForTimeout(400);

  // navigate away: the timer follows in the mini player
  const mini = page.locator('.mini-player');
  await page.locator('.player-close').click();
  await page.locator('nav a', { hasText: 'Recordings' }).click();
  await page.waitForTimeout(600);
  check('mini player shows the timer on other pages', (await mini.innerText()).includes('Timer'));
  await page.locator('.mini-play').click();
  await page.waitForTimeout(250);
  check('mini player pauses the timer', (await page.locator('.mini-play').getAttribute('aria-label')) === 'Play');
  await page.locator('.mini-main').click();
  await page.waitForTimeout(350);
  check('mini player opens the timer', (await page.locator('.player[open] .timer-time').count()) === 1);
  await page.getByRole('button', { name: 'End timer' }).click();
  await page.waitForTimeout(400);
  check('ending the timer puts it away', (await page.locator('.player[open], .mini-player').count()) === 0);

  // A guided track pauses the timer: start the timer again, then a recording
  await page.locator('nav a', { hasText: 'Timer' }).click();
  await page.locator('.timer-start').click();
  await page.locator('.timer-time').waitFor();
  await page.locator('.player-close').click();
  await page.locator('nav a', { hasText: 'Recordings' }).click();
  await page.locator('.go .start').click();
  await page.locator('.player[open] .player-times').waitFor();
  await page.waitForTimeout(600);
  await page.locator('.player-close').click();
  await page.locator('.mini-icon[aria-label="Close player"]').click();
  await page.waitForTimeout(300);
  check('starting a guided track pauses the timer', (await mini.innerText()).includes('Timer') && (await page.locator('.mini-play').getAttribute('aria-label')) === 'Play');
  await page.locator('.mini-icon[aria-label="End timer"]').click();

  // Dark theme check
  await page.locator('.theme-toggle').click();
  await page.waitForTimeout(1200);
  check('theme toggles to dark', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
  await shot(page, 'home-dark-desktop', { fullPage: true });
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
  const overflows = () => m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  await m.goto(`${BASE}/#/yawn-clear-focus-8`, { waitUntil: 'networkidle' });
  await m.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('yawn.v1.theme', '"light"');
  });
  await m.reload({ waitUntil: 'networkidle' });
  await m.locator('.stage.live').waitFor();
  await m.waitForTimeout(900);
  await shot(m, 'home-mobile');
  await m.locator('.go .start').tap();
  await m.locator('.player[open]').waitFor();
  await m.waitForTimeout(1600);
  await shot(m, 'player-mobile');
  check('mobile player has no horizontal overflow', !(await overflows()));
  await m.locator('.player-close').tap();
  await m.waitForTimeout(500);
  check('mobile mini player visible', (await m.locator('.mini-player').count()) === 1);
  await shot(m, 'home-with-mini-mobile');
  await m.locator('.mini-main').tap();
  await m.locator('.player[open]').waitFor();
  await m.locator('.player-close').tap();
  await m.locator('.mini-icon[aria-label="Close player"]').tap();

  // Mobile timer
  await m.locator('nav a', { hasText: 'Timer' }).tap();
  await m.locator('.timer-start').waitFor();
  await m.locator('.options select').first().selectOption('ocean');
  await m.waitForTimeout(900);
  await shot(m, 'timer-mobile');
  await m.locator('.timer-start').tap();
  await m.locator('.timer-time').waitFor();
  await m.waitForTimeout(1200);
  await shot(m, 'timer-running-mobile');
  check('mobile timer has no horizontal overflow', !(await overflows()));
  await m.getByRole('button', { name: 'End timer' }).tap();
  await mctx.close();

  await ctxCloseAll(browser);
  console.log('\nSUMMARY', JSON.stringify({ failed, checks: report.checks.length, errors: report.errors }, null, 2));
  if (failed || report.errors.length) process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}

async function ctxCloseAll(b) {
  for (const c of b.contexts()) await c.close().catch(() => {});
}
