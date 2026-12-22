export type Pillar = 'nsdr' | 'meditation' | 'hypnosis';

export type Page = 'rest' | 'timer' | 'you' | 'credits';

export type AmbientKey = 'none' | 'rain' | 'ocean' | 'hum';

export interface Chapter {
  t: number;
  label: string;
}

export interface LicenseInfo {
  name: string;
  short?: string;
  url: string;
  author: string;
  sourceName: string;
  sourceUrl: string;
  modifications: string;
}

export interface Track {
  id: string;
  pillar: Pillar;
  order: number;
  title: string;
  shortTitle: string;
  tag: string;
  hook: string;
  description: string;
  when: string;
  duration: number;
  audio: string;
  chapters: Chapter[];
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
}
