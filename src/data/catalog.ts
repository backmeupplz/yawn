import yawn from './tracks.json';
import open from './open-tracks.json';
import type { Track } from '../types';

const originals = yawn.map((t) => ({ ...t, source: 'yawn', narrator: `${t.voiceName} · AI voice` }));

/** Every recording, shortest first. */
export const BY_LENGTH = ([...originals, ...open] as Track[]).sort((a, b) => a.duration - b.duration);

const byId = new Map(BY_LENGTH.map((t) => [t.id, t]));

export function getTrack(id: string | null | undefined): Track | undefined {
  return id ? byId.get(id) : undefined;
}

export function pickDailyTrack(now: Date = new Date()): Track {
  const h = now.getHours();
  if (h >= 5 && h < 11) {
    return getTrack('yawn-clear-focus-8')!;
  }
  if (h >= 11 && h < 16) {
    return getTrack('open-doggo-3-min-reset')!;
  }
  if (h >= 16 && h < 21) {
    return getTrack('yawn-softening-stress-10')!;
  }
  return getTrack('yawn-nightfall-15')!;
}

export const OPEN_TRACK_COUNT = BY_LENGTH.filter((t) => t.source === 'open').length;
