import { describe, expect, it } from 'vitest';
import { lightAt, markOf, minutesAt, TIMER_MARKS, VOICE_MARKS } from './ruler';

describe('the rulers', () => {
  it('put every length they can show back in the same place', () => {
    const upTo20 = [...Array(20).keys()].map((i) => i + 1);
    for (const minutes of [...upTo20, 25, 30, 35, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240]) expect(minutesAt(markOf(minutes, TIMER_MARKS), TIMER_MARKS)).toBe(minutes);
    for (const minutes of [...upTo20, 25, 30]) expect(minutesAt(markOf(minutes, VOICE_MARKS), VOICE_MARKS)).toBe(minutes);
    for (const marks of [TIMER_MARKS, VOICE_MARKS]) marks.forEach((minutes, i) => expect(markOf(minutes, marks)).toBe(i));
  });

  it('stop at both ends, also for a timer that is longer', () => {
    expect(minutesAt(-3, TIMER_MARKS)).toBe(1);
    expect(minutesAt(99, TIMER_MARKS)).toBe(240);
    expect(markOf(5999, TIMER_MARKS)).toBe(TIMER_MARKS.length - 1);
  });

  it('let the sheet down past the first mark in the last minute', () => {
    expect(markOf(0.5, TIMER_MARKS)).toBe(-0.5);
    expect(markOf(0, TIMER_MARKS)).toBe(-1);
  });
});

describe('lightAt', () => {
  it('follows the clock', () => {
    expect([4, 5, 10, 11, 16, 17, 23].map((hour) => lightAt(hour, 'light'))).toEqual([
      'evening', 'morning', 'morning', 'day', 'day', 'evening', 'evening',
    ]);
  });

  it('is always night in the dark theme', () => {
    expect(lightAt(9, 'dark')).toBe('night');
  });
});
