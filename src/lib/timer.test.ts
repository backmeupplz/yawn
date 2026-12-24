import { describe, expect, it } from 'vitest';
import { inTime, rings, secondsLeft, wake, type TimerSession } from './timer';

const T = Date.UTC(2026, 11, 23, 22), HOUR = 3600;
const running = (seconds: number): TimerSession => ({ status: 'running', durationSec: seconds, endAt: T + seconds * 1000, remainingSec: seconds });
const endless: TimerSession = { status: 'running', open: true, durationSec: 0, endAt: T, remainingSec: 0 };
const at = (seconds: number) => T + seconds * 1000;

describe('a timer over many hours', () => {
  it('knows what is left, or how long it has run', () => {
    expect(secondsLeft(running(99 * HOUR), at(98 * HOUR))).toBe(HOUR);
    expect(secondsLeft(running(HOUR), at(2 * HOUR))).toBe(0);
    expect(secondsLeft(endless, at(30 * HOUR))).toBe(-30 * HOUR);
  });

  it('rings every bell once, whatever the ticks do', () => {
    for (const step of [0.25, 1, 59]) {
      let bells = 0, before = 0;
      for (let now = step; now < 12 * HOUR; now += step) {
        if (rings(before, now, 45 * 60)) bells++;
        before = now;
      }
      expect(bells, `a tick every ${step} s`).toBe(15); // the sixteenth is at the end
    }
  });

  it('leaves out the bells it slept through', () => {
    expect(rings(100, 3 * HOUR + 500, 15 * 60)).toBe(false);
    expect(rings(100, 3 * HOUR + 5, 15 * 60)).toBe(true);
    expect(inTime(running(HOUR), at(HOUR + 1))).toBe(true);
    expect(inTime(running(HOUR), at(3 * HOUR))).toBe(false);
  });
});

describe('a page that is loaded again', () => {
  it('waits where the timer is by now', () => {
    expect(wake(running(8 * HOUR), at(5 * HOUR))).toMatchObject({ status: 'paused', remainingSec: 3 * HOUR });
    expect(wake(endless, at(5 * HOUR), at(HOUR))).toMatchObject({ status: 'paused', remainingSec: -5 * HOUR });
  });

  it('finds out that it ended meanwhile, but not days later', () => {
    expect(wake(running(HOUR), at(2 * HOUR))?.status).toBe('running');
    expect(wake(running(HOUR), at(40 * HOUR))).toBeUndefined();
  });

  it('does not count the days it was closed', () => {
    expect(wake(endless, at(72 * HOUR), at(2 * HOUR))).toMatchObject({ remainingSec: -2 * HOUR });
  });

  it('leaves the others alone', () => {
    const paused: TimerSession = { ...running(HOUR), status: 'paused', remainingSec: 90 };
    expect(wake(paused, at(900 * HOUR))).toBe(paused);
    expect(wake({ ...paused, status: 'finished' }, T)).toBeUndefined();
  });
});
