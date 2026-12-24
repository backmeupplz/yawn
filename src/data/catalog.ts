import { sessions } from '../lib/i18n';
import type { Pillar, Track } from '../types';

/** Every recording, shortest first. */
export const BY_LENGTH: Track[] = [...sessions].sort((a, b) => a.duration - b.duration);

const byId = new Map(BY_LENGTH.map((t) => [t.id, t]));

export function getTrack(id: string | null | undefined): Track | undefined {
  return id ? byId.get(id) : undefined;
}

/** The four recordings of one kind closest to a length, closest first. The picked one is always among them. */
export function nearest(pillar: Pillar, minutes: number, picked?: Track, all = BY_LENGTH): Track[] {
  const off = (t: Track) => Math.abs(t.duration - minutes * 60);
  const found = all.filter((t) => t.pillar === pillar).sort((a, b) => off(a) - off(b)).slice(0, 4);
  return picked?.pillar === pillar && !found.includes(picked) ? [...found.slice(0, 3), picked] : found;
}
