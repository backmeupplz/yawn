import type { HistoryEntry, Pillar } from '../types';

export function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** Monday-based start of the week. */
export function startOfWeek(date: Date): Date {
  const day = date.getDay(); // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(startOfDay(date), diff);
}

export function computeStreak(history: HistoryEntry[], now: Date = new Date()): number {
  if (!history.length) return 0;
  const days = new Set(history.map((h) => dateKey(new Date(h.completedAt))));
  let cursor = startOfDay(now);
  if (!days.has(dateKey(cursor))) {
    cursor = addDays(cursor, -1);
    if (!days.has(dateKey(cursor))) return 0;
  }
  let streak = 0;
  while (days.has(dateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function totalMinutes(history: HistoryEntry[]): number {
  return history.reduce((sum, h) => sum + h.durationSec, 0) / 60;
}

export function minutesThisWeek(history: HistoryEntry[], now: Date = new Date()): number {
  const start = startOfWeek(now).getTime();
  const end = addDays(startOfWeek(now), 7).getTime();
  const seconds = history.reduce((sum, h) => {
    const t = new Date(h.completedAt).getTime();
    return t >= start && t < end ? sum + h.durationSec : sum;
  }, 0);
  return seconds / 60;
}

export interface WeekBucket {
  date: Date;
  key: string;
  label: string;
  minutes: number;
  isToday: boolean;
}

const DAY_INITIALS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function weekBuckets(history: HistoryEntry[], now: Date = new Date()): WeekBucket[] {
  const monday = startOfWeek(now);
  const todayKey = dateKey(now);
  const minutesByDay = new Map<string, number>();
  for (const h of history) {
    const key = dateKey(new Date(h.completedAt));
    minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + h.durationSec / 60);
  }
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    const key = dateKey(date);
    return {
      date,
      key,
      label: DAY_INITIALS[i],
      minutes: minutesByDay.get(key) ?? 0,
      isToday: key === todayKey,
    };
  });
}

export function sessionsByPillar(history: HistoryEntry[]): Record<Pillar, number> {
  const counts: Record<Pillar, number> = { nsdr: 0, meditation: 0, hypnosis: 0 };
  for (const h of history) counts[h.pillar] += 1;
  return counts;
}

export function formatSessionTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const today = startOfDay(now).getTime();
  const that = startOfDay(date).getTime();
  const dayDiff = Math.round((today - that) / 86400000);
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(date);
  if (dayDiff === 0) return `Today, ${time}`;
  if (dayDiff === 1) return `Yesterday, ${time}`;
  const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date);
  return `${day}, ${time}`;
}

export function recentSessions(history: HistoryEntry[], limit = 8): HistoryEntry[] {
  return [...history]
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
    .slice(0, limit);
}
