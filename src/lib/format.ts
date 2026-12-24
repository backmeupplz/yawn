import { locale, t } from './i18n';

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Clock format for players and timers: 4:05, 12:00, 1:02:10. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function length(minutes: number, short: 'unit.minutes' | 'unit.minutes_short'): string {
  const total = Math.round(minutes);
  const h = Math.floor(total / 60), m = total % 60;
  if (!h) return t(short, { n: m });
  return m ? t('unit.hours_minutes_short', { h, m }) : t('unit.hours', { n: h });
}
/** "34 min", "2 hours", "2 h 5 min". */
export const formatMinutes = (minutes: number) => length(minutes, 'unit.minutes_short');
/** "34 minutes", and over an hour the same. */
export const spoken = (minutes: number) => length(minutes, 'unit.minutes');

/** "7.7 MB" */
export const formatBytes = (bytes: number) =>
  new Intl.NumberFormat(locale, { style: 'unit', unit: 'megabyte', maximumFractionDigits: bytes < 1e8 ? 1 : 0 }).format(bytes / 1e6);
