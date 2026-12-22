import yawnRaw from './tracks.json';
import openRaw from './open-tracks.json';
import type { Pillar, Track } from '../types';

interface RawYawnTrack {
  id: string;
  pillar: Pillar;
  title: string;
  shortTitle: string;
  tag: string;
  hook: string;
  description: string;
  when: string;
  duration: number;
  voiceName: string;
  audio: string;
  chapters: { t: number; label: string }[];
  sleep: boolean;
}

export const YAWN_ORDER: Record<string, number> = {
  // NSDR: featured 10-Minute Reset, then shorter resets, long rest, and the open Yoga Nidra.
  'yawn-ten-minute-reset-10': 1,
  'yawn-four-minute-body-scan': 2,
  'yawn-nine-minute-reset': 3,
  'yawn-deep-rest-20': 4,
  'yawn-twenty-five-minute-deep-rest': 5,
  'yawn-thirty-minute-deep-rest': 6,
  // Meditation: every length from one minute to twelve minutes.
  'yawn-one-minute-pause': 1,
  'yawn-three-minute-breathing-space': 3,
  'yawn-five-minute-grounding': 7,
  'yawn-seven-minute-unwind': 10,
  'yawn-twelve-minute-open-awareness': 12,
  // Hypnosis: featured Clear Focus, then the 2, 6, 10 and 15 minute sessions.
  'yawn-clear-focus-8': 1,
  'yawn-two-minute-reset': 2,
  'yawn-six-minute-reset': 3,
  'yawn-softening-stress-10': 4,
  'yawn-nightfall-15': 5,
};

const yawnTracks: Track[] = (yawnRaw as RawYawnTrack[]).map((t) => ({
  ...t,
  order: YAWN_ORDER[t.id] ?? 99,
  source: 'yawn',
  narrator: `${t.voiceName} · AI voice`,
  voiceName: t.voiceName,
  note: t.pillar === 'hypnosis' ? 'Spiegel-inspired · Yawn original' : 'Original Yawn voiceover',
}));

const openTracks = openRaw as unknown as Track[];

export const TRACKS: Track[] = [...yawnTracks, ...openTracks].sort((a, b) => a.order - b.order);

const byId = new Map(TRACKS.map((t) => [t.id, t]));

export function getTrack(id: string | null | undefined): Track | undefined {
  return id ? byId.get(id) : undefined;
}

export function tracksByPillar(pillar: Pillar): Track[] {
  return TRACKS.filter((t) => t.pillar === pillar).sort((a, b) => a.order - b.order);
}

export function featuredTrack(pillar: Pillar): Track {
  const list = tracksByPillar(pillar);
  if (!list.length) throw new Error(`No tracks for pillar ${pillar}`);
  return list[0];
}

export function pickDailyTrack(now: Date = new Date()): { track: Track; reason: string } {
  const h = now.getHours();
  if (h >= 5 && h < 11) {
    return { track: getTrack('yawn-clear-focus-8')!, reason: 'For a clear start' };
  }
  if (h >= 11 && h < 16) {
    return { track: getTrack('open-doggo-3-min-reset')!, reason: 'For the afternoon dip' };
  }
  if (h >= 16 && h < 21) {
    return { track: getTrack('yawn-softening-stress-10')!, reason: 'To put the day down' };
  }
  return { track: getTrack('yawn-nightfall-15')!, reason: 'For winding down' };
}

export const OPEN_TRACK_COUNT = TRACKS.filter((t) => t.source === 'open').length;
