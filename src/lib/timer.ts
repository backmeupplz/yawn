/** The timer's arithmetic. It only ever compares moments, so it stays exact however long the page was asleep, hidden or closed. */
export interface TimerSession {
  status: 'idle' | 'running' | 'paused' | 'finished';
  /** Without an end: it counts up from zero, so what is "left" is below zero. */
  open?: boolean;
  durationSec: number;
  /** When a running timer ends. */
  endAt: number;
  /** What a timer that is not running has left. */
  remainingSec: number;
}

/** 99 hours and 59 minutes. */
export const LONGEST = 5999;
/** A bell that is later than this, because the computer slept, stays silent. */
const LATE = 60;
/** Nobody is still resting after the page was away for this long. */
const AWAY = 12 * 3600_000;

export const secondsLeft = (session: TimerSession, now: number) => {
  const left = session.status === 'running' ? (session.endAt - now) / 1000 : session.remainingSec;
  return session.open ? left : Math.max(0, left);
};

/** Whether a bell every so many seconds rings between two moments of a timer. */
export const rings = (before: number, elapsed: number, every: number) =>
  Math.floor(elapsed / every) > Math.floor(before / every) && elapsed % every < LATE;

/** Whether the closing bell still makes sense. */
export const inTime = (session: TimerSession, now: number) => now - session.endAt < LATE * 1000;

/**
 * What became of a timer when the page is loaded again; undefined if there is nothing to go on with.
 * The browser plays no sound without a tap, so a running timer waits, paused where it is by now.
 * One that ended meanwhile is left running: the first tick finds out and says so.
 */
export function wake(session: TimerSession, now: number, lastSeen = now): TimerSession | undefined {
  if (session.status === 'paused') return session;
  if (session.status !== 'running') return undefined;
  const left = secondsLeft(session, session.open && now - lastSeen > AWAY ? lastSeen : now);
  if (session.open || left > 0) return { ...session, status: 'paused', remainingSec: left };
  return now - session.endAt < AWAY ? session : undefined;
}
