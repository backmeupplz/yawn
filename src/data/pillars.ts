import type { Pillar } from '../types';

export interface PillarMeta {
  id: Pillar;
  name: string;
  /** The name in the menu. */
  short: string;
  summary: string;
  /** What to do, and what to keep in mind. */
  how: string;
  footnote: string;
}

export const PILLARS: Record<Pillar, PillarMeta> = {
  nsdr: {
    id: 'nsdr',
    name: 'Non-sleep deep rest',
    short: 'NSDR',
    summary:
      'A lying-down practice for the space between awake and asleep. Guided body awareness and slow breath, with nothing to learn and nothing to achieve. NSDR is the modern name; yoga nidra is the older one.',
    how: 'Lie down somewhere quiet, with the body fully supported, and cover up if you can. You may fall asleep. That’s okay. Come back to the voice whenever you notice.',
    footnote: 'Do not listen while driving or operating machinery.',
  },
  meditation: {
    id: 'meditation',
    name: 'Meditation',
    short: 'Meditation',
    summary:
      'Guided practices for steadiness, kindness, and sleep. On a cushion, in a chair, walking, or in bed.',
    how: 'Prefer silence? Set the timer, add rain or the ocean if you like, and let soft bells mark the start and the end.',
    footnote: 'Nothing to fix. Even 3 minutes counts.',
  },
  hypnosis: {
    id: 'hypnosis',
    name: 'Self-hypnosis',
    short: 'Hypnosis',
    summary:
      'Focused attention with a relaxed body. Yawn’s own sessions use the eye-roll induction and divided-screen technique popularized by Stanford’s Dr. David Spiegel. You stay in control, and you choose what to carry back.',
    how: 'Look up, let the lids close, and turn inward. Settle into a safe place, warm and still. See the problem on a split screen, from a calmer distance. Keep a cue, and come back on 3.',
    footnote:
      'Self-hypnosis is a wellness practice, not a substitute for medical or mental-health care. Do not listen while driving or operating machinery.',
  },
};

export const PILLAR_ORDER: Pillar[] = ['nsdr', 'meditation', 'hypnosis'];
