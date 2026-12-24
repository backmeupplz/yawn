import { describe, expect, it } from 'vitest';
import type { Track } from '../types';
import { BY_LENGTH, nearest } from './catalog';

const some = (...minutes: number[]) => minutes.map((m, i) => ({ ...BY_LENGTH[0], id: `${m}-${i}`, pillar: 'nsdr', duration: m * 60 }) as Track);

describe('nearest', () => {
  it('puts the closest length first and stays with one kind', () => {
    const all = [...some(5, 10, 20, 25, 30), { ...some(21)[0], pillar: 'hypnosis' as const }];
    expect(nearest('nsdr', 21, undefined, all).map((t) => t.duration / 60)).toEqual([20, 25, 30, 10]);
  });

  it('copes with none, and with ten of one length', () => {
    expect(nearest('nsdr', 10, undefined, [])).toEqual([]);
    const all = some(...Array(10).fill(10), 5);
    expect(nearest('nsdr', 10, undefined, all).map((t) => t.duration)).toEqual([600, 600, 600, 600]);
    expect(nearest('nsdr', 10, all[7], all)).toContain(all[7]);
  });

  it('finds every picked recording at its own length', () => {
    for (const t of BY_LENGTH) expect(nearest(t.pillar, Math.round(t.duration / 60), t), t.id).toContain(t);
  });
});
