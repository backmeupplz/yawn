import type { Pillar } from '../types';

export interface PillarMeta {
  id: Pillar;
  name: string;
  summary: string;
  short: string;
  footnote: string;
}

export const PILLARS: Record<Pillar, PillarMeta> = {
  nsdr: {
    id: 'nsdr',
    name: 'NSDR',
    summary:
      'Non-sleep deep rest: a lying-down practice of guided body awareness and slow breath, rooted in yoga nidra. Nothing to learn, nothing to achieve.',
    short: 'Guided rest for lying down.',
    footnote: 'Do not listen while driving or operating machinery.',
  },
  meditation: {
    id: 'meditation',
    name: 'Meditation',
    summary:
      'Guided practices for steadiness, kindness, and sleep, plus an unguided timer for sitting in your own company.',
    short: 'Guided sessions, or a timer to sit on your own.',
    footnote: 'Nothing to fix. Even 3 minutes counts.',
  },
  hypnosis: {
    id: 'hypnosis',
    name: 'Hypnosis',
    summary:
      'Self-hypnosis: focused attention with a relaxed body. Yawn’s sessions use the eye-roll induction and divided-screen technique popularized by Stanford’s Dr. David Spiegel. You stay in control, and you choose what to carry back.',
    short: 'Self-hypnosis for focus, stress, and sleep.',
    footnote:
      'Self-hypnosis is a wellness practice, not a substitute for medical or mental-health care. Do not listen while driving or operating machinery.',
  },
};

export const PILLAR_ORDER: Pillar[] = ['nsdr', 'meditation', 'hypnosis'];
