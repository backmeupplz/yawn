import { BASE, DESKTOP, fresh, playing, run } from './lib/browser.mjs';

await run(async ({ open, check }) => {
  const page = await open(DESKTOP);
  await fresh(page, `${BASE}/open-yoga-nidra-chakras`);

  // Open licensed recording: read about it, play, skip forward, close, resume.
  const start = page.locator('.go .start');
  const clock = () => page.locator('.player-times .clock').first().innerText();
  const seconds = (label) => label.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
  check('about section credits the open recording', (await page.locator('#about').innerText()).includes('CC0 1.0'));
  await start.click();
  await page.locator('.player[open]').waitFor();
  const t1 = await playing(page);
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

  // The store badges: one in sight on the first screen of a computer, none inside the apps.
  const badges = async (setUp) => {
    const page = await open(DESKTOP);
    if (setUp) await page.addInitScript(setUp);
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    return page.locator('.top .stores a').evaluateAll((links) => links.map((a) => `${a.href} ${a.firstChild.naturalWidth > 0 && a.firstChild.checkVisibility()}`));
  };
  const web = await badges(), inApp = await badges(() => (window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios' }));
  check('Google Play badge on the web', web.includes('https://play.google.com/store/apps/details?id=com.borodutch.yawn true'), web.join(', '));
  check('no store badges inside the apps', !inApp.length, inApp.join(', '));

  // Without WebGL the bed is drawn with CSS: the cloth is there, and the grip stays on the hem from page to page.
  const plain = await open(DESKTOP);
  await plain.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, ...rest);
    };
  });
  for (const route of ['nsdr', 'timer']) {
    await plain.goto(`${BASE}/${route}`, { waitUntil: 'networkidle' });
    await plain.waitForTimeout(800);
    const bed = await plain.evaluate(() => ({
      cloth: getComputedStyle(document.querySelector('.light')).filter,
      picture: getComputedStyle(document.querySelector('.light i')).backgroundImage.includes('.webp'),
      apart: Math.abs(document.querySelector('.grip').getBoundingClientRect().top - document.querySelector('.sheet').getBoundingClientRect().top),
    }));
    check(`${route} without WebGL has its cloth and grip`, bed.cloth.includes('#cloth') && bed.picture && bed.apart < 80, JSON.stringify(bed));
  }
});
