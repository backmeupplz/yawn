import type { Light } from '../bed/bed';

/** The ruler. The sheet moves freely between the marks. The timer uses all of it, the recordings only as far as they go. */
export const MARKS = [1, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120];
export const LONGEST_RECORDING = 30;

export function minutesAt(pos: number): number {
  const i = Math.min(Math.max(Math.floor(pos), 0), MARKS.length - 2);
  const minutes = MARKS[i] + (MARKS[i + 1] - MARKS[i]) * Math.min(Math.max(pos - i, 0), 1);
  return minutes < 20 ? Math.round(minutes) : Math.round(minutes / 5) * 5;
}

export function markOf(minutes: number): number {
  if (minutes < 1) return minutes - 1; // the last minute lets the sheet down past the first mark
  const m = Math.min(minutes, MARKS[MARKS.length - 1]);
  const i = Math.max(MARKS.findIndex((v) => v >= m) - 1, 0);
  return i + (m - MARKS[i]) / (MARKS[i + 1] - MARKS[i]);
}

/** The light in the room at this hour. index.html repeats this before the first paint. */
export function lightAt(hour: number, theme: 'light' | 'dark'): Light {
  if (theme === 'dark') return 'night';
  if (hour >= 5 && hour < 11) return 'morning';
  return hour >= 11 && hour < 17 ? 'day' : 'evening';
}
