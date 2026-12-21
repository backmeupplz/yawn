/* Yawn service worker: offline app shell. Audio is left to the browser cache. */
const CACHE = 'yawn-shell-v3';
const SHELL = [
  '/',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

async function precacheAppShell(cache) {
  // Base files first.
  await cache.addAll(SHELL);

  // Vite fingerprints JS/CSS/font filenames, so read index.html at install time
  // and precache exactly the assets this build needs. That keeps a reload
  // working offline right after the very first visit.
  const htmlRes = await fetch('/index.html', { cache: 'reload' });
  if (!htmlRes.ok) return;
  const html = await htmlRes.clone().text();
  await cache.put('/index.html', htmlRes.clone());
  try {
    const root = await fetch('/', { cache: 'reload' });
    if (root.ok) await cache.put('/', root);
  } catch {
    // The cached /index.html is enough for navigations.
  }

  const assetMatches = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  const assets = [...new Set(assetMatches)];
  if (!assets.length) return;
  await cache.addAll(assets);

  // Self-hosted fonts are referenced from the CSS bundle.
  for (const href of assets.filter((a) => a.endsWith('.css'))) {
    try {
      const cssRes = await cache.match(href);
      if (!cssRes) continue;
      const css = await cssRes.text();
      const fontMatches = [...css.matchAll(/url\((?:"|')?(\/assets\/[^"')]+\.woff2?)(?:"|')?\)/g)].map(
        (m) => m[1],
      );
      const fonts = [...new Set(fontMatches)];
      if (fonts.length) await cache.addAll(fonts);
    } catch {
      // Fonts fall back to system serif/sans if one fails to cache.
    }
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => precacheAppShell(cache))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Large audio files use HTTP range requests; let the browser handle them.
  if (url.pathname.startsWith('/audio/')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put('/index.html', copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          return (await cache.match('/index.html')) || (await cache.match('/')) || Response.error();
        }),
    );
    return;
  }

  event.respondWith(
    // Module scripts send an Origin header while our precache fetches may not,
    // so ignore Vary: Origin when matching hashed build assets.
    caches.match(req, { ignoreVary: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    }),
  );
});
