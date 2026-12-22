// Checks the production build. Run `npm run build && npm run preview` first.
import { DESKTOP, playing, run } from './lib/browser.mjs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';

await run(async ({ open, check }) => {
  const page = await open(DESKTOP);
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const head = await page.evaluate(() => ({
    title: document.title,
    manifest: document.querySelector('link[rel="manifest"]')?.getAttribute('href'),
    ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute('content'),
    themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
    appleIcon: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href'),
  }));
  check('title', head.title.includes('Yawn'), head.title);
  check('manifest linked', head.manifest === '/manifest.webmanifest');
  check('OG image meta', head.ogImage === 'https://useyawn.com/og.jpg', String(head.ogImage));
  check('apple touch icon linked', head.appleIcon === '/icons/apple-touch-icon.png');

  const sw = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return { supported: false };
    const reg = await navigator.serviceWorker.ready;
    const keys = await caches.keys();
    const cache = await caches.open(keys[0]);
    const cached = (await cache.keys()).map((r) => new URL(r.url).pathname);
    return { supported: true, scope: reg.scope, active: !!reg.active, keys, cached };
  });
  check('service worker active', sw.supported && sw.active, sw.scope);
  check('app shell cached', sw.cached.includes('/index.html') && sw.cached.includes('/manifest.webmanifest'), sw.cached.join(', '));

  // Offline reload should still render the app shell.
  await page.context().setOffline(true);
  let offlineOk = false;
  try {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 10000 });
    await page.locator('.stage.live').waitFor({ timeout: 5000 });
    offlineOk = (await page.locator('.go .start').innerText()).trim() === 'Start';
  } catch (e) {
    console.log('offline reload error', e.message.split('\n')[0]);
  }
  check('offline reload renders the app, bed included', offlineOk);
  await page.context().setOffline(false);

  // Assets and media are served with expected content.
  const urls = ['/og.jpg', '/favicon.ico', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/audio/ambient/rain.mp3', '/audio/bells/bell-soft.mp3', '/audio/guided/yawn-clear-focus-8.mp3', '/audio/open/open-yoga-nidra-chakras.mp3'];
  for (const u of urls) {
    const res = await page.context().request.get(`${BASE}${u}`);
    check(`asset ${u}`, res.ok() && (await res.body()).length > 400, `${res.status()} ${res.headers()['content-type'] || ''}`);
  }

  // Production build: start a guided track, confirm playback.
  await page.goto(`${BASE}/yawn-clear-focus-8`, { waitUntil: 'networkidle' });
  await page.locator('.go .start').click();
  await page.locator('.player[open]').waitFor();
  const time = await playing(page);
  check('production audio plays', time !== '0:00', `time=${time}`);
  await page.locator('.player-close').click();
  await page.locator('.mini-icon[aria-label="Close player"]').click();
});
