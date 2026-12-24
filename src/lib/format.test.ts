import { describe, expect, it } from 'vitest';
import { formatBytes, formatClock, formatMinutes, spoken } from './format';

describe('formatClock', () => {
  it('formats minutes and seconds', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(5)).toBe('0:05');
    expect(formatClock(65)).toBe('1:05');
    expect(formatClock(600)).toBe('10:00');
    expect(formatClock(599.9)).toBe('9:59');
  });

  it('formats hours', () => {
    expect(formatClock(3661)).toBe('1:01:01');
    expect(formatClock(359940)).toBe('99:59:00');
  });

  it('never goes below zero', () => {
    expect(formatClock(-4)).toBe('0:00');
  });
});

describe('formatMinutes', () => {
  it('rounds and splits hours', () => {
    expect(formatMinutes(0)).toBe('0 min');
    expect(formatMinutes(0.4)).toBe('0 min');
    expect(formatMinutes(33.6)).toBe('34 min');
    expect(formatMinutes(125)).toBe('2 h 5 min');
    expect(formatMinutes(120)).toBe('2 hours');
    expect(formatMinutes(59.7)).toBe('1 hour');
    expect(formatMinutes(5999)).toBe('99 h 59 min');
  });

  it('says it in full', () => {
    expect([1, 25, 60, 90].map(spoken)).toEqual(['1 minute', '25 minutes', '1 hour', '1 h 30 min']);
  });
});

it('formats sizes', () => {
  expect([7680933, 240e6].map(formatBytes)).toEqual(['7.7 MB', '240 MB']);
});
