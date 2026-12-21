import { describe, expect, it } from 'vitest';
import { formatClock, formatDurationLabel, formatMinutes } from './format';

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
  });

  it('never goes below zero', () => {
    expect(formatClock(-4)).toBe('0:00');
  });
});

describe('formatDurationLabel', () => {
  it('formats seconds, minutes, and hours', () => {
    expect(formatDurationLabel(40)).toBe('40 sec');
    expect(formatDurationLabel(600)).toBe('10 min');
    expect(formatDurationLabel(1089)).toBe('18 min');
    expect(formatDurationLabel(3900)).toBe('1 hr 5 min');
    expect(formatDurationLabel(7200)).toBe('2 hr');
  });
});

describe('formatMinutes', () => {
  it('rounds and splits hours', () => {
    expect(formatMinutes(0)).toBe('0 min');
    expect(formatMinutes(0.4)).toBe('0 min');
    expect(formatMinutes(33.6)).toBe('34 min');
    expect(formatMinutes(125)).toBe('2 hr 5 min');
    expect(formatMinutes(120)).toBe('2 hr');
  });
});
