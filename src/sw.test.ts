import { beforeEach, describe, expect, it, vi } from 'vitest';
import source from './sw.js?raw';

// The worker itself, with a Cache API of maps.
const HOST = 'https://useyawn.com';
class FakeCache extends Map<string, Response> {
  constructor(private net: (url: string) => Response | undefined) { super(); }
  path = (key: string | Request) => new URL(typeof key === 'string' ? key : key.url, HOST).pathname;
  match = async (key: string | Request) => this.get(this.path(key))?.clone();
  put = async (key: string | Request, res: Response) => void this.set(this.path(key), res);
  add = async (key: string | Request) => {
    const res = this.net(this.path(key));
    if (!res?.ok) throw new TypeError('not there');
    await this.put(key, res);
  };
  addAll = async (keys: (string | Request)[]) => void (await Promise.all(keys.map(this.add)));
  all = async () => [...super.keys()].map((path) => ({ url: HOST + path }));
}

const build = (n: number) => ({
  id: `b${n}`,
  files: [`/assets/main-${n}.js`, `/assets/lang/en.${n}.js`, '/index.html', '/privacy.html'],
  languages: { en: `/assets/lang/en.${n}.js`, de: `/assets/lang/de.${n}.js` },
  sounds: ['/audio/bells/bell-soft.mp3'],
});
const server = (n: number): Record<string, string> => ({
  [`/assets/main-${n}.js`]: 'js', [`/assets/lang/en.${n}.js`]: 'en', [`/assets/lang/de.${n}.js`]: 'de',
  '/index.html': `<script src="/assets/main-${n}.js">`, '/privacy.html': 'privacy', '/audio/bells/bell-soft.mp3': '0123456789', '/media/x.1.mp3': 'online',
});

let files: Record<string, string>, online = true;
const stores = new Map<string, FakeCache>();
const net = (path: string) => (path in files ? new Response(files[path]) : new Response('', { status: 404 }));
const caches = {
  open: async (name: string) => {
    if (!stores.has(name)) stores.set(name, new FakeCache(net));
    const cache = stores.get(name)!;
    return new Proxy(cache, { get: (target, key) => (key === 'keys' ? target.all : Reflect.get(target, key)) });
  },
  keys: async () => [...stores.keys()],
  delete: async (name: string) => stores.delete(name),
  match: async (key: string) => {
    for (const cache of stores.values()) if (cache.has(key)) return cache.match(key);
  },
};

function worker(n: number) {
  const on: Record<string, (event: object) => void> = {};
  const self = { BUILD: build(n), location: { origin: HOST }, addEventListener: (type: string, f: () => void) => (on[type] = f), skipWaiting: vi.fn(), clients: { claim: vi.fn() } };
  class Req extends Request {
    constructor(url: string, init?: RequestInit) { super(new URL(url, HOST), init); }
  }
  const fetch = async (req: Request) => {
    if (!online) throw new TypeError('offline');
    return net(new URL(req.url).pathname);
  };
  new Function('self', 'caches', 'fetch', 'Request', source)(self, caches, fetch, Req);
  const wait = async (type: string, event = {}) => {
    let done: Promise<unknown> | undefined;
    on[type]({ ...event, waitUntil: (p: Promise<unknown>) => (done = p) });
    await done;
  };
  const get = async (path: string, { range, navigate }: { range?: string; navigate?: boolean } = {}) => {
    const request = new Request(HOST + path, { headers: range ? { range } : {} });
    if (navigate) Object.defineProperty(request, 'mode', { value: 'navigate' });
    let answer: Promise<Response> | undefined;
    on.fetch({ request, respondWith: (p: Promise<Response>) => (answer = p) });
    return answer;
  };
  return { wait, get, start: async () => { await wait('install'); await wait('activate'); } };
}

beforeEach(() => {
  stores.clear();
  files = server(1);
  online = true;
});

describe('a downloaded recording', () => {
  const ask = async (range?: string) => {
    const sw = worker(1);
    await (await caches.open('yawn-media-1')).put('/media/y.1.mp3', new Response('0123456789', { headers: { 'content-type': 'audio/mpeg' } }));
    const res = (await sw.get('/media/y.1.mp3', { range }))!;
    return [res.status, res.headers.get('content-range'), await res.text()];
  };
  it('is answered in the pieces a player asks for', async () => {
    expect(await ask('bytes=0-1')).toEqual([206, 'bytes 0-1/10', '01']);
    expect(await ask('bytes=4-')).toEqual([206, 'bytes 4-9/10', '456789']);
    expect(await ask('bytes=8-99')).toEqual([206, 'bytes 8-9/10', '89']);
    expect(await ask('bytes=-3')).toEqual([206, 'bytes 7-9/10', '789']);
    expect(await ask('bytes=10-')).toEqual([416, 'bytes */10', '']);
    expect(await ask()).toEqual([200, null, '0123456789']);
  });
  it('leaves the others to the server', async () => {
    expect(await (await worker(1).get('/media/x.1.mp3', { range: 'bytes=0-1' }))!.text()).toBe('online');
  });
});

describe('without a connection', () => {
  it('opens the app at every address, in the language in use, and the timer has its bells', async () => {
    const sw = worker(1);
    await sw.start();
    await sw.wait('message', { data: ['/assets/lang/de.1.js'] });
    online = false;
    expect(await (await sw.get('/de/timer', { navigate: true }))!.text()).toContain('main-1.js');
    expect(await (await sw.get('/privacy', { navigate: true }))!.text()).toBe('privacy');
    expect(await (await sw.get('/assets/lang/de.1.js'))!.text()).toBe('de');
    expect((await sw.get('/audio/bells/bell-soft.mp3', { range: 'bytes=0-' }))!.status).toBe(206);
  });
});

describe('an update', () => {
  it('brings the language in use, and keeps the build before it for the pages that are open', async () => {
    const old = worker(1);
    await old.start();
    await old.wait('message', { data: ['/assets/lang/de.1.js'] });
    files = server(2);
    const sw = worker(2);
    await sw.start();
    online = false;
    expect(await (await sw.get('/', { navigate: true }))!.text()).toContain('main-2.js');
    for (const path of ['/assets/main-2.js', '/assets/lang/de.2.js', '/assets/main-1.js']) expect((await sw.get(path))!.ok, path).toBe(true);
    online = true;
    files = server(3);
    await worker(3).start();
    expect([...stores.keys()].filter((key) => key.includes('shell'))).toEqual(['yawn-shell-b2', 'yawn-shell-b3']);
  });

  it('has the new sounds before it throws the old ones away', async () => {
    await (await caches.open('yawn-sounds-1')).put('/audio/bells/bell-soft.mp3', new Response('old'));
    await worker(1).start();
    online = false;
    expect([...stores.keys()]).not.toContain('yawn-sounds-1');
    expect(await (await worker(1).get('/audio/bells/bell-soft.mp3'))!.text()).toBe('0123456789');
  });

  it('waits when the server still has the old page', async () => {
    files = { ...server(2), '/index.html': server(1)['/index.html'] };
    await expect(worker(2).start()).rejects.toThrow('another build');
    expect(stores.has('yawn-shell-b2')).toBe(false);
  });

  it('replaces 1.2', async () => {
    await (await caches.open('yawn-shell-v8')).put('/assets/old.js', new Response('old'));
    await worker(1).start();
    expect([...stores.keys()]).toEqual(['yawn-shell-v8', 'yawn-shell-b1']);
  });
});
