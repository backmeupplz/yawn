import yawn from './tracks.json';
import open from './open-tracks.json';
import type { Pillar, Track } from '../types';

const originals = yawn.map((t) => ({ ...t, source: 'yawn', narrator: `${t.voiceName} · AI voice` }));

/** Every recording, shortest first. */
export const BY_LENGTH = ([...originals, ...open] as Track[]).sort((a, b) => a.duration - b.duration);

const byId = new Map(BY_LENGTH.map((t) => [t.id, t]));

export function getTrack(id: string | null | undefined): Track | undefined {
  return id ? byId.get(id) : undefined;
}

/** The recordings of one kind closest to a length, closest first. Any recording is among those for its own length. */
export function nearest(pillar: Pillar, minutes: number): Track[] {
  const off = (t: Track) => Math.abs(t.duration - minutes * 60);
  return BY_LENGTH.filter((t) => t.pillar === pillar).sort((a, b) => off(a) - off(b)).slice(0, 4);
}

export const OPEN_TRACK_COUNT = BY_LENGTH.filter((t) => t.source === 'open').length;
