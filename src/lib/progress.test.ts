import { describe, expect, it } from 'vitest';
import type { HistoryEntry } from '../types';
import {
  computeStreak,
  dateKey,
  formatSessionTime,
  minutesThisWeek,
  recentSessions,
  startOfWeek,
  totalMinutes,
  weekBuckets,
} from './progress';

function entry(local: Date, minutes: number, overrides: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    id: `${local.getTime()}-${Math.random()}`,
    title: 'Test session',
    pillar: 'meditation',
    durationSec: minutes * 60,
    completedAt: local.toISOString(),
    kind: 'timer',
    ...overrides,
  };
}

// Monday, 21 December 2026, 10:00 local time.
const MON = new Date(2026, 11, 21, 10, 0, 0);
const TUE = new Date(2026, 11, 22, 9, 0, 0);
const WED = new Date(2026, 11, 23, 12, 0, 0);
const PREV_SUN = new Date(2026, 11, 20, 18, 0, 0);

describe('date helpers', () => {
  it('formats local date keys', () => {
    expect(dateKey(MON)).toBe('2026-12-21');
  });

  it('starts weeks on Monday', () => {
    expect(dateKey(startOfWeek(WED))).toBe('2026-12-21');
    expect(dateKey(startOfWeek(PREV_SUN))).toBe('2026-12-14');
  });
});

describe('computeStreak', () => {
  it('is zero with no history', () => {
    expect(computeStreak([], WED)).toBe(0);
  });

  it('counts consecutive days ending today', () => {
    const h = [entry(MON, 5), entry(TUE, 10), entry(WED, 3)];
    expect(computeStreak(h, WED)).toBe(3);
  });

  it('keeps a streak alive when today is not done yet', () => {
    const h = [entry(MON, 5), entry(TUE, 10)];
    expect(computeStreak(h, WED)).toBe(2);
  });

  it('breaks when a full day was missed', () => {
    const h = [entry(MON, 5)];
    expect(computeStreak(h, WED)).toBe(0);
  });

  it('counts multiple sessions on the same day once', () => {
    const h = [entry(WED, 5), entry(new Date(2026, 11, 23, 20, 0, 0), 10)];
    expect(computeStreak(h, WED)).toBe(1);
  });

  it('ignores earlier streaks separated by a gap', () => {
    const old = new Date(2026, 11, 10, 9, 0, 0);
    const h = [entry(old, 5), entry(TUE, 10), entry(WED, 5)];
    expect(computeStreak(h, WED)).toBe(2);
  });
});

describe('weekly totals', () => {
  it('sums all time in minutes', () => {
    expect(totalMinutes([entry(MON, 10), entry(WED, 5.5)])).toBe(15.5);
  });

  it('counts only sessions inside the current Monday–Sunday week', () => {
    const h = [
      entry(PREV_SUN, 20), // last week
      entry(new Date(2026, 11, 21, 0, 5, 0), 5), // this Monday
      entry(WED, 12),
    ];
    expect(minutesThisWeek(h, WED)).toBe(17);
  });

  it('buckets Monday through Sunday', () => {
    const buckets = weekBuckets([entry(MON, 10), entry(WED, 4)], WED);
    expect(buckets).toHaveLength(7);
    expect(buckets.map((b) => b.date.getDay())).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(buckets[0].minutes).toBe(10);
    expect(buckets[2].minutes).toBe(4);
    expect(buckets[2].isToday).toBe(true);
    expect(buckets[1].isToday).toBe(false);
  });
});

describe('recent sessions', () => {
  it('sorts newest first and limits the list', () => {
    const h = [entry(MON, 5), entry(WED, 5), entry(TUE, 5)];
    const list = recentSessions(h, 2);
    expect(list).toHaveLength(2);
    expect(list[0].completedAt).toBe(WED.toISOString());
    expect(list[1].completedAt).toBe(TUE.toISOString());
  });

  it('formats today, yesterday, and older dates', () => {
    const today = entry(WED, 5);
    expect(formatSessionTime(today.completedAt, WED)).toMatch(/^Today, /);
    expect(formatSessionTime(entry(TUE, 5).completedAt, WED)).toMatch(/^Yesterday, /);
    expect(formatSessionTime(entry(PREV_SUN, 5).completedAt, WED)).toMatch(/^Dec 20, /);
  });
});
