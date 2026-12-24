export type Pillar = 'nsdr' | 'meditation' | 'hypnosis';

export type Page = 'rest' | 'timer' | 'you' | 'credits';

export type Feeling = 'bad' | 'ok' | 'great';

export type AmbientKey = 'none' | 'rain' | 'ocean' | 'hum';

interface LicenseInfo {
  name: string;
  url: string;
  author: string;
  sourceName: string;
  sourceUrl: string;
  modifications: string;
}

/** A session as the catalogue lists it (scripts/catalogue.mjs, SPEC.md). */
export interface Track {
  id: string;
  pillar: Pillar;
  duration: number;
  sleep: boolean;
  source: 'yawn' | 'open';
  voice: string;
  ai: boolean;
  /** What is spoken in it. */
  language: string;
  audio: { url: string; bytes: number; sha256: string };
  title: string;
  short: string;
  hook: string;
  description: string;
  when: string;
  chapters: { t: number; label: string }[];
  license: LicenseInfo | null;
  note: string | null;
}

export interface HistoryEntry {
  id: string;
  trackId?: string;
  title: string;
  pillar: Pillar;
  durationSec: number;
  completedAt: string;
  kind: 'guided' | 'timer';
  /** How it felt, if you said so. */
  feeling?: Feeling;
}
