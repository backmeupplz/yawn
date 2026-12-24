import type { Key } from '../lib/i18n';
import type { Track } from '../types';
import { PILLARS } from './pillars';

/** Every address of the app but home. The build writes a page for each in every language, so any other one is a real 404. */
export function addresses(t: (key: Key) => string, sessions: Track[]): Record<string, { title: string; description?: string }> {
  return {
    ...Object.fromEntries(PILLARS.map((id) => [id, { title: `${t(`pillar.${id}.name`)} · Yawn`, description: t(`pillar.${id}.summary`) }])),
    timer: { title: `${t('nav.timer')} · Yawn`, description: t('seo.timer') },
    you: { title: `${t('seo.you')} · Yawn` },
    credits: { title: `${t('you.credits')} · Yawn`, description: t('seo.credits') },
    ...Object.fromEntries(sessions.map((s) => [s.id, { title: `${s.title} · Yawn`, description: s.description }])),
  };
}
