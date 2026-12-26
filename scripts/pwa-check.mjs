// Checks the production build as it is served: the image from the Dockerfile with the recordings at /srv/media.
//   docker run -d --name yawn-check -p 127.0.0.1:4173:80 -v "$PWD/media:/srv/media:ro" $(docker build -q .)
// `npm run build && npm run preview` does too, but for the headers, the redirects and the real 404s of the Caddyfile.
import { catalogue } from './catalogue.mjs';
import { DESKTOP, playing, run } from './lib/browser.mjs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const FOCUS = catalogue('en').sessions.find(({ id }) => id === 'yawn-clear-focus-8');

await run(async ({ open, check, setOffline }) => {
  const page = await open(DESKTOP);
  const get = (path, options) => page.request.get(`${BASE}${path}`, options);
  const answer = await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const caddy = 'content-security-policy' in answer.headers();
  await page.waitForTimeout(400);
  const head = await page.evaluate(() => ({
    title: document.title,
    manifest: document.querySelector('link[rel="manifest"]')?.getAttribute('href'),
    ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute('content'),
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    appleIcon: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href'),
  }));
  check('title', head.title === 'Yawn: rest, as long as you like', head.title);
  check('manifest linked', head.manifest === '/manifest.webmanifest');
  check('OG image meta', head.ogImage === 'https://useyawn.com/og.jpg', String(head.ogImage));
  check('canonical', head.canonical === 'https://useyawn.com/', String(head.canonical));
  check('apple touch icon linked', head.appleIcon === '/icons/apple-touch-icon.png');

  // Assets and media are served with expected content.
  const media = new URL(FOCUS.audio.url).pathname;
  for (const u of ['/og.jpg', '/favicon.ico', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/audio/loops/rain.mp3', '/audio/bells/bell-soft.mp3', '/privacy.html', '/support.html']) {
    const res = await get(u);
    check(`asset ${u}`, res.ok() && (await res.body()).length > 400, `${res.status()} ${res.headers()['content-type'] || ''}`);
  }
  const piece = await get(media, { headers: { range: 'bytes=0-9' } });
  check('recordings come in pieces', piece.status() === 206 && (await piece.body()).length === 10, String(piece.status()));
  const list = await (await get('/catalogue/v1/de.json')).json();
  check('the catalogue for the apps', list.version === 1 && list.sessions.length === catalogue('de').sessions.length, `${list.sessions.length} sessions`);
  const sitemap = await (await get('/sitemap.xml')).text();
  check('the sitemap has every session', catalogue('en').sessions.every(({ id }) => sitemap.includes(`<loc>https://useyawn.com/${id}</loc>`)));
  if (caddy) {
    const old = await get('/audio/guided/yawn-clear-focus-8.mp3', { maxRedirects: 0 }), open = await get('/audio/open/open-yoga-nidra-chakras.mp3', { headers: { range: 'bytes=0-9' } });
    check('1.x still finds its recordings', old.status() === 301 && old.headers().location === '/media/yawn-clear-focus-8.c692e2c0.mp3' && open.status() === 206, `${old.status()} ${old.headers().location}`);
    const ocean = await get('/audio/ambient/ocean.mp3', { maxRedirects: 0 });
    check('2.0.0 still finds the sounds of its timer', ocean.status() === 301 && ocean.headers().location === '/audio/loops/ocean.mp3', `${ocean.status()} ${ocean.headers().location}`);
    check('anything else is not found', (await get('/audio/guided/nope.mp3')).status() === 404 && (await get('/nope')).status() === 404 && (await get('/assets/nope.js')).status() === 404);
    check('recordings are kept forever, open to the apps', piece.headers()['cache-control'].includes('immutable') && piece.headers()['access-control-allow-origin'] === '*');
  }

  const sw = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    const kept = async () => (await Promise.all((await caches.keys()).map(async (key) => (await (await caches.open(key)).keys()).map((r) => new URL(r.url).pathname)))).flat();
    for (let i = 0; i < 40 && !(await kept()).includes('/audio/bells/bell-double.mp3'); i++) await new Promise((done) => setTimeout(done, 250));
    return { active: !!reg.active, cached: await kept() };
  });
  check('service worker active', sw.active);
  check('app shell cached, with its language and the sounds of the timer', ['/index.html', '/manifest.webmanifest', '/assets/lang/en.', '/assets/tick-', '/audio/loops/rain.mp3'].every((start) => sw.cached.some((path) => path.startsWith(start))), sw.cached.join(', '));

  // Start a recording, then keep it: heart and download.
  await page.goto(`${BASE}/yawn-clear-focus-8`, { waitUntil: 'networkidle' });
  await page.locator('.go .start').click();
  await page.locator('.player[open]').waitFor();
  const time = await playing(page);
  check('production audio plays', time !== '0:00', `time=${time}`);
  await page.locator('.corner .heart').click();
  await page.locator('.corner').getByRole('button', { name: 'Download' }).click();
  await page.locator('.corner').getByRole('img', { name: 'On this device' }).waitFor({ timeout: 60000 });
  check('a recording downloads', true);
  await page.locator('.player-close').click();
  await page.locator('.mini-icon[aria-label="Close player"]').click();
  await page.locator('nav a', { hasText: 'You' }).click();
  await page.locator('.kept section').nth(1).waitFor();
  const [favorites, downloads] = await page.locator('.kept section').allInnerTexts();
  check('it is on both lists', favorites.includes('The Eye of the Needle') && downloads.includes('The Eye of the Needle') && downloads.includes('5.8 MB on this device'), downloads.replace(/\s+/g, ' '));

  // Without a connection: everything of the app, the download from any place in it, and the timer.
  await setOffline(page, true);
  await page.goto(`${BASE}/hypnosis`, { waitUntil: 'domcontentloaded' });
  await page.locator('.stage.live').waitFor({ timeout: 5000 });
  check('offline reload renders the app, bed included', (await page.locator('.go .start').innerText()).trim() === 'Start');
  const away = await page.locator('.list li > :first-child').evaluateAll((rows) => rows.map((row) => [row.querySelector('b').textContent, row.className]));
  check('what is not here is dimmed', away.every(([name, className]) => (className === 'away') === (name !== 'The Eye of the Needle')), JSON.stringify(away));
  await page.locator('.list button', { hasText: 'The Eye of the Needle' }).click();
  await page.locator('.player[open]').waitFor();
  await playing(page);
  await page.locator('.chapter-btn', { hasText: 'Three, two, one' }).click();
  await page.waitForTimeout(1500);
  const far = await page.locator('.player-times .clock').first().innerText();
  check('a download plays offline, from anywhere in it', /^7:(1[89]|2[0-3])$/.test(far), far);
  await page.locator('.player-close').click();
  await page.locator('.mini-icon').click();
  await page.locator('.list button', { hasText: 'Turn It Down' }).click();
  await page.waitForFunction(() => document.querySelector('.deck [role=status]').textContent.includes('offline'), null, { timeout: 8000 }).catch(() => {});
  check('another says why it does not', (await page.locator('.deck [role=status]').innerText()) === 'You are offline, and this session is not on this device.', await page.locator('.deck [role=status]').innerText());
  await page.locator('.player-close').click();
  await page.locator('nav a', { hasText: 'Timer' }).click();
  const sounds = [];
  page.on('response', (r) => r.url().includes('/audio/') && sounds.push(`${r.status()} ${new URL(r.url()).pathname}`));
  await page.locator('.options select').first().selectOption('rain');
  await page.locator('.timer-start').click();
  await page.waitForTimeout(1500);
  check('the timer sounds offline', sounds.some((s) => /20[06] .*rain/.test(s)) && sounds.some((s) => /20[06] .*bell/.test(s)), sounds.join(', '));
  await page.getByRole('button', { name: 'End', exact: true }).click();
  await page.goto(`${BASE}/privacy`, { waitUntil: 'domcontentloaded' });
  check('the privacy page too', (await page.locator('h1').innerText()) === 'Privacy policy');
  await setOffline(page, false);

  // A recording that was made again since it was downloaded: the new one takes its place.
  const files = () => page.evaluate(async () => (await (await caches.open('yawn-media-1')).keys()).map((r) => new URL(r.url).pathname));
  await page.evaluate(async () => (await caches.open('yawn-media-1')).put('/media/yawn-two-minute-reset.00000000.mp3', new Response('old', { headers: { 'content-length': '3' } })));
  await page.goto(`${BASE}/you`, { waitUntil: 'networkidle' });
  for (let i = 0; i < 60 && (await files()).some((path) => path.includes('.00000000.')); i++) await page.waitForTimeout(250);
  check('a new recording replaces the old download', (await files()).filter((path) => /yawn-two-minute-reset\.(?!0{8})/.test(path)).length === 1 && (await files()).length === 2, (await files()).join(', '));

  await page.getByRole('button', { name: 'Remove all downloads' }).click();
  await page.locator('.ask[open]').getByRole('button', { name: 'Remove all downloads' }).click();
  await page.waitForTimeout(300);
  check('downloads can be removed', (await page.locator('.kept').innerText()).includes('Download a session') && (await page.evaluate(async () => (await (await caches.open('yawn-media-1')).keys()).length)) === 0);

  // In another language, if this build has one: an address, a page and a menu of its own.
  const [other] = [...(await (await get('/')).text()).matchAll(/hreflang="([\w-]+)"/g)].map((m) => m[1]).filter((l) => l !== 'en' && l !== 'x-default');
  if (other) {
    const source = await (await get(`/${other}/timer`)).text();
    check(`/${other}/timer is a page of its own`, source.includes(`<html lang="${other}"`) && source.includes(`rel="canonical" href="https://useyawn.com/${other}/timer"`) && source.includes('hreflang="x-default" href="https://useyawn.com/timer"') && !/<title>Timer · Yawn/.test(source));
    const theirs = await open({ ...DESKTOP, locale: other });
    const loaded = [];
    theirs.on('request', (r) => r.url().includes('/assets/lang/') && loaded.push(new URL(r.url()).pathname));
    await theirs.goto(`${BASE}/${other}/nsdr`, { waitUntil: 'networkidle' });
    check('only its own words are loaded', loaded.length > 0 && loaded.every((path) => path.startsWith(`/assets/lang/${other}.`)), loaded.join(', '));
    await theirs.goto(`${BASE}/you`, { waitUntil: 'networkidle' });
    check('the browser chooses the language', theirs.url() === `${BASE}/${other}/you` && (await theirs.evaluate(() => document.documentElement.lang)) === other, theirs.url());
    await theirs.waitForTimeout(1500);
    await setOffline(theirs, true);
    await theirs.reload({ waitUntil: 'domcontentloaded' });
    check('also offline', (await theirs.evaluate(() => document.documentElement.lang)) === other && (await theirs.locator('.you h1').innerText()) !== 'Nothing yet this week', await theirs.locator('.you h1').innerText());
    await setOffline(theirs, false);
    await theirs.locator('.settings select').selectOption('en');
    await theirs.waitForURL(`${BASE}/you`);
    await theirs.reload({ waitUntil: 'networkidle' });
    check('Settings overrules it', theirs.url() === `${BASE}/you` && (await theirs.locator('.you h1').innerText()) === 'Nothing yet this week', theirs.url());
    await theirs.context().close();
  }
});
