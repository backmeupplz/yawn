import { describe, expect, it } from 'vitest';
import { MARKS, lightAt, markOf, minutesAt } from './ruler';

describe('the timer ruler', () => {
  it('puts every length it can show back in the same place', () => {
    const lengths = [...Array(20).keys()].map((i) => i + 1).concat([25, 30, 35, 45, 60, 75, 90, 105, 120]);
    for (const minutes of lengths) expect(minutesAt(markOf(minutes))).toBe(minutes);
    MARKS.forEach((minutes, i) => expect(markOf(minutes)).toBe(i));
  });

  it('stops at both ends', () => {
    expect(minutesAt(-3)).toBe(1);
    expect(minutesAt(99)).toBe(120);
    expect(markOf(500)).toBe(MARKS.length - 1);
  });

  it('lets the sheet down past the first mark in the last minute', () => {
    expect(markOf(0.5)).toBe(-0.5);
    expect(markOf(0)).toBe(-1);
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
