import type { Light } from '../bed/bed';

/** The rulers. The sheet moves freely between the marks. A timer can be longer than its ruler. */
export const TIMER_MARKS = [1, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240] as const;
export const VOICE_MARKS = [1, 2, 3, 5, 7, 10, 15, 20, 25, 30] as const;
export type Marks = typeof TIMER_MARKS | typeof VOICE_MARKS;

export function minutesAt(pos: number, marks: Marks): number {
  const i = Math.min(Math.max(Math.floor(pos), 0), marks.length - 2);
  const minutes = marks[i] + (marks[i + 1] - marks[i]) * Math.min(Math.max(pos - i, 0), 1);
  return minutes < 20 ? Math.round(minutes) : Math.round(minutes / 5) * 5;
}

export function markOf(minutes: number, marks: Marks): number {
  if (minutes < 1) return minutes - 1; // the last minute lets the sheet down past the first mark
  const m = Math.min(minutes, marks[marks.length - 1]);
  const i = Math.max(marks.findIndex((v) => v >= m) - 1, 0);
  return i + (m - marks[i]) / (marks[i + 1] - marks[i]);
}

/** The light in the room at this hour. index.html repeats this before the first paint. */
export function lightAt(hour: number, theme: 'light' | 'dark'): Light {
  if (theme === 'dark') return 'night';
  if (hour >= 5 && hour < 11) return 'morning';
  return hour >= 11 && hour < 17 ? 'day' : 'evening';
}
