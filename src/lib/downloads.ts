/* Recordings kept on this device. They live in the Cache API under their /media address, and src/sw.js plays them from
   there, so nothing else has to know. The cache itself is the list: a file is called <id>.<hash>.<ending>. */
import { useSyncExternalStore } from 'react';
import { getTrack } from '../data/catalog';
import type { Track } from '../types';

const CACHE = 'yawn-media-1'; // also in src/sw.js
export const canDownload = 'caches' in globalThis && 'serviceWorker' in navigator;

export type Download = {
  status: 'waiting' | 'loading' | 'done' | 'failed' | 'full';
  /** How much has arrived, 0..100. */
  percent: number;
  /** The file that is here: the one of the catalogue or, until that has replaced it, an older one. */
  file?: { path: string; bytes: number };
};

let all: Readonly<Record<string, Download>> = {};
const listeners = new Set<() => void>();
const queue: Track[] = [];
let current: { id: string; stop: AbortController } | undefined;

const pathOf = (track: Track) => new URL(track.audio.url).pathname;

function set(id: string, next?: Partial<Download>) {
  const { [id]: old, ...rest } = all;
  // The latest goes first.
  if (next) all = old ? { ...all, [id]: { ...old, ...next } } : { [id]: { status: 'waiting', percent: 0, ...next }, ...rest };
  else all = old?.file ? { ...all, [id]: { ...old, status: 'done' } } : rest;
  for (const tell of listeners) tell();
}

export const useDownloads = () =>
  useSyncExternalStore(
    (tell) => {
      listeners.add(tell);
      return () => listeners.delete(tell);
    },
    () => all,
  );

/** What to play: the downloaded file, or the one on the server. */
export const fileOf = (track: Track) => all[track.id]?.file?.path ?? pathOf(track);

export function download(track: Track) {
  if (current?.id === track.id || queue.includes(track)) return;
  queue.push(track);
  set(track.id, { status: 'waiting', percent: 0 });
  void navigator.storage?.persist?.();
  void work();
}

/** Stops a download, or forgets one that failed. */
export function cancel(id: string) {
  const at = queue.findIndex((track) => track.id === id);
  if (at >= 0) queue.splice(at, 1);
  if (current?.id === id) current.stop.abort();
  set(id);
}

export async function remove(ids: string[]) {
  const cache = await caches.open(CACHE);
  for (const id of ids) {
    const { file } = all[id] ?? {};
    if (file) await cache.delete(file.path);
    set(id, { file: undefined });
    cancel(id);
  }
}

// ponytail: one at a time and from the start again if it breaks off. Worth more when recordings get much bigger than 30 MB.
async function work() {
  if (current || !navigator.onLine) return;
  const track = queue.shift();
  if (!track) return;
  const { id, audio } = track, stop = new AbortController();
  current = { id, stop };
  set(id, { status: 'loading' });
  try {
    await fetchInto(track, stop.signal);
  } catch (error) {
    if (!stop.signal.aborted) {
      if (!navigator.onLine) {
        queue.unshift(track);
        set(id, { status: 'waiting', percent: 0 });
      } else if (all[id]?.file) set(id); // the older file is still good
      else set(id, { status: (error as Error).name === 'QuotaExceededError' ? 'full' : 'failed', percent: 0 });
    }
  }
  current = undefined;
  void work();

  async function fetchInto(track: Track, signal: AbortSignal) {
    const { quota = Infinity, usage = 0 } = (await navigator.storage?.estimate?.()) ?? {};
    if (quota - usage < audio.bytes * 1.1) throw new DOMException('', 'QuotaExceededError');

    const path = pathOf(track);
    const res = await fetch(path, { signal });
    if (!res.ok || !res.body) throw new Error(String(res.status));
    const parts: BlobPart[] = [], reader = res.body.getReader();
    for (let got = 0, percent = 0; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.length;
      const now = Math.min(Math.floor((got / audio.bytes) * 100), 99);
      if (now > percent) set(id, { percent: (percent = now) });
    }
    const type = res.headers.get('content-type') ?? 'audio/mpeg', blob = new Blob(parts, { type });
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
    if ([...sum].map((b) => b.toString(16).padStart(2, '0')).join('') !== audio.sha256) throw new Error('damaged');
    signal.throwIfAborted();

    const cache = await caches.open(CACHE), old = all[id]?.file?.path;
    await cache.put(path, new Response(blob, { headers: { 'Content-Type': type, 'Content-Length': String(blob.size) } }));
    if (old && old !== path) await cache.delete(old);
    set(id, { status: 'done', file: { path, bytes: blob.size } });
  }
}

async function look() {
  const cache = await caches.open(CACHE);
  for (const { url } of await cache.keys()) {
    const path = new URL(url).pathname, id = path.match(/^\/media\/(.+)\.[^.]+\.\w+$/)?.[1];
    const res = id && (await cache.match(path));
    if (res) set(id, { status: 'done', file: { path, bytes: Number(res.headers.get('content-length')) } });
  }
  // Recorded again since: the old one plays until the new one is here.
  for (const [id, { file }] of Object.entries(all)) {
    const track = getTrack(id);
    if (track && file && file.path !== pathOf(track)) download(track);
  }
}
if (canDownload) {
  look().catch(() => {}); // no storage in a private window
  window.addEventListener('online', () => void work());
}
