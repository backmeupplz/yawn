import type { Pillar } from '../types';

export interface PillarStep {
  title: string;
  body: string;
}

export interface PillarMeta {
  id: Pillar;
  name: string;
  kicker: string;
  titleLead: string;
  titleEm: string;
  blurb: string;
  short: string;
  steps: PillarStep[];
  stepsTitle: string;
  footnote?: string;
}

export const PILLARS: Record<Pillar, PillarMeta> = {
  nsdr: {
    id: 'nsdr',
    name: 'NSDR',
    kicker: 'Non-sleep deep rest',
    titleLead: 'Rest without',
    titleEm: 'sleeping.',
    blurb:
      'A lying-down practice for the space between awake and asleep. Guided body awareness and slow breath — nothing to learn, nothing to achieve.',
    short: 'Lie down, close your eyes, and let the voice lead.',
    stepsTitle: 'The whole practice',
    steps: [
      { title: 'Lie down', body: 'Anywhere quiet, with the body fully supported.' },
      { title: 'Let the eyes close', body: 'Nothing to watch, nothing to control.' },
      { title: 'Follow the voice', body: 'Attention softens, the breath slows, and you rest.' },
    ],
    footnote:
      'Not while driving or operating machinery. Falling asleep is not a failure — come back to the voice whenever you notice.',
  },
  meditation: {
    id: 'meditation',
    name: 'Meditation',
    kicker: 'Guided & unguided',
    titleLead: 'Sit, breathe,',
    titleEm: 'notice.',
    blurb:
      'Guided practices for steadiness, kindness, and sleep — or set your own timer and sit in your own company, with a little ambient sound if you like.',
    short: 'Guided sessions, or an unguided timer.',
    stepsTitle: 'Ways to practice',
    steps: [
      { title: 'Guided', body: 'Short and long sessions with a human voice.' },
      { title: 'Unguided', body: 'Choose a time, sit, and let the bell mark the way.' },
      { title: 'Anywhere', body: 'On a cushion, in a chair, walking, or in bed.' },
    ],
    footnote: 'Nothing to fix. Even three minutes counts.',
  },
  hypnosis: {
    id: 'hypnosis',
    name: 'Hypnosis',
    kicker: 'Self-hypnosis',
    titleLead: 'A calmer mind,',
    titleEm: 'on cue.',
    blurb:
      'Focused attention with a relaxed body. Yawn’s original sessions use the eye-roll induction and divided-screen technique popularized by Stanford’s Dr. David Spiegel. You stay in control, and you choose what to carry back.',
    short: 'Spiegel-inspired sessions for focus, stress, and sleep.',
    stepsTitle: 'Inside a session',
    steps: [
      { title: 'Eye-roll induction', body: 'Look up, let the lids close, and turn inward.' },
      { title: 'Float', body: 'Settle into a safe place, warm and still.' },
      { title: 'Split screen', body: 'See the problem from a calmer distance.' },
      { title: 'Return', body: 'Keep a cue, and come back on three.' },
    ],
    footnote:
      'Self-hypnosis is a wellness practice, not a substitute for medical or mental-health care. Do not listen while driving or operating machinery.',
  },
};

export const PILLAR_ORDER: Pillar[] = ['nsdr', 'meditation', 'hypnosis'];
