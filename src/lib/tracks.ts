import type { Track } from '../types';
import { spoken } from './format';
import { lang, t } from './i18n';

export const minutesOf = (seconds: number) => Math.max(1, Math.round(seconds / 60));

/** The name next to its minutes on a ruler or a list, where "10-Minute Reset" would say 10 twice. */
export const rulerName = (track: Track) => track.short.replace(/^\d+-Min(ute)? /, '');

export const voiceOf = (track: Track) => (track.ai ? t('session.voice_ai', { name: track.voice }) : track.voice);
export const readBy = (track: Track) => t(track.ai ? 'session.read_by_ai' : 'session.read_by', { name: track.voice });
/** How long, by whom, and in what language if it is not yours. */
export const factsOf = (track: Track) =>
  [spoken(minutesOf(track.duration)), readBy(track), track.language === 'en' && lang !== 'en' && t('session.in_english')].filter(Boolean).join(' · ');
