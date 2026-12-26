// End-to-end smoke test on a desktop and a phone. Captures screenshots into scripts/.shots.
import { catalogue } from './catalogue.mjs';
import { BASE, DESKTOP, PHONE, fresh, playing, run, shot } from './lib/browser.mjs';

/** The lengths a section offers for this many minutes, whatever the catalogue holds. */
const closest = (pillar, minutes) =>
  catalogue('en').sessions.filter((s) => s.pillar === pillar).sort((a, b) => a.duration - b.duration)
    .sort((a, b) => Math.abs(a.duration - minutes * 60) - Math.abs(b.duration - minutes * 60)).slice(0, 4).map((s) => Math.max(1, Math.round(s.duration / 60))).join();

await run(async ({ open, check }) => {
  /* ----------------------------- Desktop flow ---------------------------- */
  const page = await open(DESKTOP);
  await fresh(page, `${BASE}/hypnosis-7-the-coin`);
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
  check('pulling the sheet up picks a longer rest', pulled !== 'The Coin', pulled);
  await page.locator('.length').focus();
  await page.keyboard.press('Home');
  check('the Home key goes to the shortest rest', (await page.locator('.grip b').innerText()) === '1 min', await page.locator('.grip b').innerText());
  await page.locator('.ruler button', { hasText: '7' }).click();
  await page.locator('.near button', { hasText: 'The Coin' }).click();
  check('the list picks a recording', (await picked()) === 'The Coin', await picked());
  check('the address follows the recording', page.url().endsWith('/hypnosis-7-the-coin'), page.url());

  // Section, length, session: the length stays when the section changes and after a reload
  const offered = () => page.locator('.near span').allInnerTexts();
  await page.locator('nav a', { hasText: 'NSDR' }).click();
  await page.locator('.ruler button', { hasText: '20' }).click();
  check('the closest session comes first', (await offered()).join() === closest('nsdr', 20), (await offered()).join());
  await page.locator('nav a', { hasText: 'Meditation' }).click();
  await page.waitForTimeout(500);
  check('another section keeps the length', (await page.locator('.near h2').innerText()) === 'Closest to 20 minutes' && (await offered()).join() === closest('meditation', 20), (await offered()).join());
  await page.goto(`${BASE}/you`);
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  check('section and length are remembered', (await page.locator('nav [aria-current]').innerText()) === 'Meditation' && (await page.locator('.near h2').innerText()) === 'Closest to 20 minutes', page.url());

  // Every page has an address of its own; the old ones with a # still lead there.
  await page.goto(`${BASE}/#/timer`);
  await page.waitForURL(`${BASE}/timer`, { timeout: 3000 }).catch(() => {});
  await page.waitForFunction(() => document.title === 'Timer · Yawn', null, { timeout: 3000 }).catch(() => {});
  check('an old address moves to the new one', new URL(page.url()).href === `${BASE}/timer` && (await page.title()) === 'Timer · Yawn', page.url());
  await page.evaluate(() => (window.here = true));
  await page.locator('nav a', { hasText: 'You' }).click();
  await page.locator('.you').waitFor();
  check('a link turns the page without loading it', page.url() === `${BASE}/you` && (await page.evaluate(() => window.here)), page.url());
  await page.goBack();
  await page.locator('.options').waitFor();
  check('back goes back', page.url() === `${BASE}/timer`, page.url());
  await page.goto(`${BASE}/#//example.com/x`);
  await page.locator('.rest').waitFor();
  check('an odd old address stays on this site', page.url().startsWith(BASE), page.url());
  await page.goto(`${BASE}/hypnosis-7-the-coin`);
  await page.waitForTimeout(500);
  check('a shared address picks its recording', (await picked()) === 'The Coin', await picked());

  // Start the recording
  const time = () => page.locator('.player-times .clock').first().innerText();
  const state = () => page.locator('.player-play').getAttribute('aria-label');
  await page.locator('.go .start').click();
  await page.locator('.player[open]').waitFor();
  const timeText1 = await playing(page);
  await shot(page, 'player-desktop');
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
  await page.locator('.chapter-btn', { hasText: 'Three, two, one' }).click();
  await page.waitForTimeout(500);
  const tAfterChapter = await time();
  check('chapter click seeks', tAfterChapter !== timeText1, `chapter time=${tAfterChapter}`);
  const currentChapter = await page.locator('.chapter-btn[aria-current]').innerText();
  check('active chapter updates', currentChapter.includes('Three, two, one'), currentChapter.replace(/\s+/g, ' '));

  // Seek near the end to trigger completion and history logging
  await page.locator('.seek').evaluate((el, value) => {
    const input = el;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, String(value));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, 416.5);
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
  check('completion state shown', done === 'That was 7 minutes', done);
  check('guided completion logged once', hist1.length === 1 && hist1[0].title === 'The Coin', JSON.stringify(hist1.map((h) => h.title)));
  await shot(page, 'player-complete-desktop');

  // How it felt: asked at the end, and changeable
  const feeling = () => page.evaluate(() => JSON.parse(localStorage.getItem('yawn.v1.history'))[0].feeling);
  await page.locator('.feelings button', { hasText: 'OK' }).click();
  await page.locator('.feelings button', { hasText: 'Great' }).click();
  check('the answer is kept', (await feeling()) === 'great', await feeling());

  // Done: a finished recording leaves nothing behind
  await page.locator('.after .start').click();
  await page.waitForTimeout(500);
  check('done puts the recording away', (await page.locator('.player[open], .mini-player').count()) === 0);

  // The week reflects the completed session
  await page.goto(`${BASE}/you`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const week = await page.locator('.you').innerText();
  check('You page counts the session', week.includes('7 min this week') && week.includes('1 session'), week.replace(/\s+/g, ' ').slice(0, 80));
  check('recent sessions lists the track', (await page.locator('.session-title').first().innerText()) === 'The Coin');
  check('the answer is on the chart', (await page.locator('.felt-chart li').innerText()).startsWith('Great: The Coin'));
  await page.locator('.recent select').selectOption('bad');
  check('an answer can be changed later', (await feeling()) === 'bad' && (await page.locator('.felt-chart li').innerText()).startsWith('Bad'));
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
  await page.locator('nav a', { hasText: 'NSDR' }).click();
  await page.waitForTimeout(600);
  check('mini player shows the timer on other pages', (await mini.innerText()).includes('Timer'));
  await page.locator('.mini-play').click();
  await page.waitForTimeout(250);
  check('mini player pauses the timer', (await page.locator('.mini-play').getAttribute('aria-label')) === 'Play');
  await page.locator('.mini-main').click();
  await page.waitForTimeout(350);
  check('mini player opens the timer', (await page.locator('.player[open] .timer-time').count()) === 1);
  await page.getByRole('button', { name: 'End', exact: true }).click();
  await page.waitForTimeout(400);
  check('ending the timer puts it away', (await page.locator('.player[open], .mini-player').count()) === 0);

  // A guided track pauses the timer: start the timer again, then a recording
  await page.locator('nav a', { hasText: 'Timer' }).click();
  await page.locator('.timer-start').click();
  await page.locator('.timer-time').waitFor();
  await page.locator('.player-close').click();
  await page.locator('nav a', { hasText: 'NSDR' }).click();
  await page.locator('.go .start').click();
  await page.locator('.player[open] .player-times').waitFor();
  await page.waitForTimeout(600);
  await page.locator('.player-close').click();
  await page.locator('.mini-icon[aria-label="Close player"]').click();
  await page.waitForTimeout(300);
  check('starting a guided track pauses the timer', (await mini.innerText()).includes('Timer') && (await page.locator('.mini-play').getAttribute('aria-label')) === 'Play');
  await page.locator('.mini-icon[aria-label="End"]').click();

  // Dark theme check
  await page.locator('.theme-toggle').click();
  await page.waitForTimeout(1200);
  check('theme toggles to dark', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
  await shot(page, 'home-dark-desktop', { fullPage: true });
  await page.locator('.theme-toggle').click();

  /* ----------------------------- Mobile flow ----------------------------- */
  const m = await open(PHONE);
  const overflows = () => m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  await fresh(m, `${BASE}/hypnosis-7-the-coin`);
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
  await m.getByRole('button', { name: 'End', exact: true }).tap();
});
