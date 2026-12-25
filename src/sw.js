/* Yawn's service worker. scripts/site.mjs writes in what a build is made of, so every build has a worker of its own, with a
   cache of its own: a page never gets the parts of two builds. */
const BUILD = self.BUILD; // { id, files, languages: { de: '/assets/lang/de.x.js' }, sounds }
const SHELL = `yawn-shell-${BUILD.id}`;
const SOUNDS = 'yawn-sounds-2'; // one higher when a sound changes
const OLD_SOUNDS = 'yawn-sounds-1';
const MEDIA = 'yawn-media-1'; // filled by src/lib/downloads.ts

self.addEventListener('install', (event) => event.waitUntil(install().then(() => self.skipWaiting())));

async function install() {
  // The languages in use are those the builds before this one have kept.
  const languages = new Set();
  for (const key of await shells()) {
    for (const { url } of await (await caches.open(key)).keys()) languages.add(BUILD.languages[url.match(/\/assets\/lang\/([\w-]+)\./)?.[1]]);
  }
  languages.delete(undefined);
  const cache = await caches.open(SHELL);
  await cache.addAll([...new Set([...BUILD.files, ...languages])].map((url) => new Request(url, { cache: 'reload' })));
  // While a deployment is changing over, the page may still be the old one. Then this worker gives up and the browser tries again later.
  const page = await (await cache.match('/index.html')).text();
  if (!page.includes(BUILD.files.find((url) => url.endsWith('.js')))) {
    await caches.delete(SHELL);
    throw new Error('The page is of another build');
  }
  // The page that is open has asked the worker before this one for the sounds, and activating throws those away.
  if ((await caches.keys()).includes(OLD_SOUNDS)) await keep(SOUNDS, BUILD.sounds);
}

const shells = async () => (await caches.keys()).filter((key) => key.startsWith('yawn-shell-') && key !== SHELL);

self.addEventListener('activate', (event) => {
  // The build before this one stays for the pages that are open.
  event.waitUntil(
    shells()
      .then((old) => Promise.all(old.slice(0, -1).map((key) => caches.delete(key))))
      .then(() => caches.delete(OLD_SOUNDS))
      .then(() => self.clients.claim()),
  );
});

// The page has loaded: keep its language, and what the timer needs without a connection.
self.addEventListener('message', (event) => event.waitUntil(Promise.all([keep(SHELL, event.data), keep(SOUNDS, BUILD.sounds)])));

async function keep(name, urls) {
  const cache = await caches.open(name);
  for (const url of urls) if (!(await cache.match(url))) await cache.add(url).catch(() => {});
}

self.addEventListener('fetch', (event) => {
  const { request } = event, { origin, pathname: asked } = new URL(request.url);
  const pathname = asked.replace('/audio/ambient/', '/audio/loops/'); // where a page of 2.0.0 that is still open looks
  if (request.method !== 'GET' || origin !== self.location.origin) return;
  if (pathname.startsWith('/media/')) event.respondWith(sound(request, MEDIA, pathname));
  else if (BUILD.sounds.includes(pathname)) event.respondWith(sound(request, SOUNDS, pathname));
  else if (request.mode === 'navigate') event.respondWith(fetch(request).catch(() => page(pathname)));
  else if (pathname.startsWith('/assets/') || BUILD.files.includes(pathname)) event.respondWith(part(request, pathname));
});

/** Without a connection every address is the app, but for the two pages that are not. */
async function page(pathname) {
  const cache = await caches.open(SHELL), alone = /^\/(privacy|support)(\.html)?$/.exec(pathname)?.[1];
  return (await cache.match(alone ? `/${alone}.html` : '/index.html')) ?? Response.error();
}

/** A file of the app. Its address has its hash in it, so it may also come from the build before. */
async function part(request, pathname) {
  const cache = await caches.open(SHELL), any = { ignoreVary: true };
  const kept = (await cache.match(pathname, any)) ?? (pathname.startsWith('/assets/') ? await caches.match(pathname, any) : undefined);
  if (kept) return kept;
  const res = await fetch(request);
  if (res.ok && pathname.startsWith('/assets/lang/')) await cache.put(pathname, res.clone());
  return res;
}

async function sound(request, name, pathname) {
  const kept = await (await caches.open(name)).match(pathname, { ignoreVary: true });
  return kept ? ranged(request, kept) : fetch(request);
}

/** Players ask for a piece at a time, and Safari plays nothing that is answered with the whole. */
async function ranged(request, whole) {
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '') ?? [];
  if (!from && !to) return whole;
  const blob = await whole.blob(), { size } = blob;
  const start = from ? Number(from) : Math.max(size - Number(to), 0);
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': whole.headers.get('Content-Type') ?? 'audio/mpeg',
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Accept-Ranges': 'bytes',
    },
  });
}
