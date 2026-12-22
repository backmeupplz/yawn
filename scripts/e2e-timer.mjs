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
    args: ['--no-first-run', '--no-default-browser-check', '--mute-audio'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.clock.install({ time: new Date('2026-12-21T15:00:00') });
  await page.goto(`${BASE}/#/timer`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.removeItem('yawn.v1.history');
    localStorage.removeItem('yawn.v1.timer');
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('.timer-start').waitFor();

  // Five minutes on the ruler, then down to one with the arrow keys.
  const picked = () => page.locator('#rest-title').innerText();
  await page.locator('.ruler button', { hasText: 'Five minutes' }).click();
  check('ruler sets five minutes', (await picked()) === '5 minutes', await picked());
  await page.locator('.length').focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
  check('arrow keys reach one minute', (await picked()) === '1 minute', await picked());
  check('begin button copy updates', (await page.getByRole('button', { name: 'Begin 1-minute sit' }).count()) === 1);

  await page.locator('.options select').first().selectOption('ocean');
  await page.locator('.timer-start').click();
  await page.locator('.timer-time').waitFor();
  await page.clock.fastForward(10_000);
  await page.waitForTimeout(300);

  check('timer shows 0:50 after 10s', (await page.locator('.timer-time').innerText()) === '0:50', await page.locator('.timer-time').innerText());
  await page.clock.fastForward(51_000);
  await page.waitForTimeout(400);

  const finished = await page.locator('.player-title').innerText();
  check('finished copy shows duration', finished === 'That was 1 minute', finished);
  const history = await page.evaluate(() => JSON.parse(localStorage.getItem('yawn.v1.history') || '[]'));
  check('timer completion logged once', history.length === 1 && history[0].kind === 'timer' && history[0].durationSec === 60, JSON.stringify(history));

  await page.locator('.after .start').click();
  await page.waitForTimeout(200);
  check('Done returns to the ruler', (await page.locator('.player[open], .mini-player').count()) === 0 && (await picked()) === '1 minute');

  await page.locator('nav a', { hasText: 'You' }).click();
  await page.waitForTimeout(300);
  const week = await page.locator('.you').innerText();
  check('You counts the timer minute', week.includes('1 min this week') && week.includes('1 session'), week.replace(/\s+/g, ' ').slice(0, 80));
  check('recent list shows timer entry', (await page.locator('.session-title').first().innerText()).includes('Unguided meditation'));

  // Clearing the history asks first.
  const logged = () => page.evaluate(() => JSON.parse(localStorage.getItem('yawn.v1.history') || '[]').length);
  await page.locator('.reset').click();
  await page.getByRole('button', { name: 'Keep them' }).click();
  check('keeping the history keeps it', (await logged()) === 1);
  await page.locator('.reset').click();
  await page.getByRole('button', { name: 'Clear everything' }).click();
  await page.waitForTimeout(250);
  check('reset clears history', (await logged()) === 0);
  check('empty state returns', (await page.locator('.you h1').innerText()).startsWith('Nothing yet'));

  await ctx.close();

  // Phone geometry, with the browser's own bars taking their share of the screen
  const mctx = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
  const m = await mctx.newPage();
  await m.goto(`${BASE}/#/yawn-nsdr-reset-10`, { waitUntil: 'networkidle' });
  await m.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('yawn.v1.theme', '"light"');
  });
  await m.reload({ waitUntil: 'networkidle' });
  await m.locator('.go .start').tap();
  await m.locator('.player[open]').waitFor();
  await m.waitForTimeout(600);
  const playerBox = await m.locator('.player').boundingBox();
  const playBox = await m.locator('.player-play').boundingBox();
  check('mobile player fills viewport', playerBox?.width === 390 && playerBox?.height === 664, JSON.stringify(playerBox));
  check('mobile play button fits viewport', !!playBox && playBox.y + playBox.height < 664, JSON.stringify(playBox));
  await m.locator('.player-close').tap();
  // The mini player floats over the page: nothing you can press may be under it.
  const uncovered = async (where) => {
    await m.waitForTimeout(700);
    const geo = await m.evaluate(() => {
      const mini = document.querySelector('.mini-player').getBoundingClientRect();
      const inside = mini.left >= 0 && mini.right <= innerWidth && mini.bottom <= innerHeight;
      const under = [...document.querySelectorAll('.band :is(button, select)')].filter((el) => el.checkVisibility() && el.getBoundingClientRect().bottom > mini.top);
      return { inside, under: under.map((el) => el.textContent.trim()) };
    });
    check(`mini player covers nothing ${where}`, geo.inside && geo.under.length === 0, JSON.stringify(geo));
  };
  await uncovered('on the recordings');
  await m.locator('nav a', { hasText: 'Timer' }).tap();
  await uncovered('on the timer');
  check('timer can start while a recording waits', await m.locator('.timer-start').isVisible());
  await m.locator('.timer-start').tap();
  await m.locator('.player-close').tap();
  await uncovered('while the timer runs');
  check('starting the timer puts the recording away', (await m.locator('.mini-main b').textContent()) === 'Timer');
  await mctx.close();

  check('no console errors', errors.length === 0, errors.join(' | '));
  console.log(failed ? `\n${failed} check(s) failed` : '\nAll timer/layout checks passed');
  if (failed) process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
