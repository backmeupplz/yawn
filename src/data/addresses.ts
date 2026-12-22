import { BY_LENGTH } from './catalog';
import { PILLARS, PILLAR_ORDER } from './pillars';

/** Every address of the app but home. The build writes a page for each, so any other one is a real 404. */
export const ADDRESSES: Record<string, { title: string; description?: string }> = {
  ...Object.fromEntries(PILLAR_ORDER.map((id) => [id, { title: `${PILLARS[id].name} · Yawn`, description: PILLARS[id].summary }])),
  timer: { title: 'Timer · Yawn', description: 'A meditation timer with no voice: from one minute to two hours, with rain, ocean, or brown noise, and bells if you want them.' },
  you: { title: 'Your week · Yawn' },
  credits: { title: 'Credits & licenses · Yawn', description: 'Who made each recording, how it may be reused, and what was changed.' },
  ...Object.fromEntries(BY_LENGTH.map((t) => [t.id, { title: `${t.title} · Yawn`, description: t.description }])),
};
