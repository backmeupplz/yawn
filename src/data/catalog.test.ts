import { describe, expect, it } from 'vitest';
import { minutesOf } from '../lib/tracks';
import { BY_LENGTH, nearest } from './catalog';

describe('nearest', () => {
  it('puts the closest length first and stays with one kind', () => {
    const found = nearest('nsdr', 21);
    expect(found.map((t) => minutesOf(t.duration))).toEqual([20, 25, 30, 10]);
    expect(found.every((t) => t.pillar === 'nsdr')).toBe(true);
  });

  it('finds every recording at its own length', () => {
    for (const t of BY_LENGTH) expect(nearest(t.pillar, minutesOf(t.duration)), t.id).toContain(t);
  });
});
