/* Yawn service worker: offline app shell. Audio is left to the browser cache. */
const CACHE = 'yawn-shell-v8';
const SHELL = [
  '/',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/fonts/yawn-sans.woff2',
  '/icons/icon-192.png',
];

async function precacheAppShell(cache) {
  // Base files first, past the browser's own cache: what lands here is served until the next version.
  await cache.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' })));

  // Vite fingerprints JS, CSS and picture filenames, so read index.html at install
  // time and precache exactly the assets this build needs. That keeps a reload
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

  // The pictures of the sheet are named in the script.
  for (const href of assets.filter((a) => a.endsWith('.js'))) {
    try {
      const script = await cache.match(href);
      if (!script) continue;
      const pictures = (await script.text()).match(/\/assets\/[\w.-]+\.webp/g) ?? [];
      await cache.addAll([...new Set(pictures)]);
    } catch {
      // Without them the app draws a plain sheet.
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
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          return (await cache.match(req, { ignoreSearch: true })) || (await cache.match('/index.html')) || (await cache.match('/')) || Response.error();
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
