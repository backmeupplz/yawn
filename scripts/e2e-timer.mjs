import { BASE, DESKTOP, PHONE, fresh, run } from './lib/browser.mjs';

await run(async ({ open, check }) => {
  const page = await open(DESKTOP);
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

  check('the timer asks how it felt too', (await page.locator('.feelings button').count()) === 3);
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

  // Phone geometry, with the browser's own bars taking their share of the screen
  const m = await open({ ...PHONE, viewport: { width: 390, height: 664 } });
  await fresh(m, `${BASE}/#/nsdr`);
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
      const under = [...document.querySelectorAll('.near button, .band :is(button, select)')].filter((el) => el.checkVisibility() && el.getBoundingClientRect().bottom > mini.top);
      const start = document.querySelector('.go .start'), rows = [...document.querySelectorAll('.near button')];
      if (start?.checkVisibility()) under.push(...rows.filter((el) => el.getBoundingClientRect().bottom > start.getBoundingClientRect().top + 1));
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
});
