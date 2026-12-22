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

export interface Track {
  id: string;
  pillar: Pillar;
  title: string;
  shortTitle: string;
  hook: string;
  description: string;
  when: string;
  duration: number;
  audio: string;
  chapters: { t: number; label: string }[];
  sleep: boolean;
  source: 'yawn' | 'open';
  narrator: string;
  voiceName?: string;
  note?: string | null;
  license?: LicenseInfo;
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
