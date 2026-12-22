import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { readStore, writeStore } from '../hooks/useStoredState';
import { clamp } from '../lib/format';
import type { AmbientKey } from '../types';
import { usePlayer } from './PlayerContext';
import { useProgress } from './ProgressContext';

const TIMER_KEY = 'yawn.v1.timer';

interface TimerSettings {
  minutes: number;
  ambient: AmbientKey;
  intervalBell: boolean;
  intervalMinutes: number;
  endBell: boolean;
}

interface TimerSession {
  status: 'idle' | 'running' | 'paused' | 'finished';
  durationSec: number;
  /** When a running timer ends. */
  endAt: number;
  /** What a timer that is not running has left. */
  remainingSec: number;
}

interface TimerState {
  settings: TimerSettings;
  session: TimerSession;
}

interface TimerContextValue {
  settings: TimerSettings;
  status: TimerSession['status'];
  durationSec: number;
  isActive: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  addFive: () => void;
  /** Changes how long the running or paused timer still has. */
  setLeft: (seconds: number) => void;
  reset: () => void;
  updateSettings: (patch: Partial<TimerSettings>) => void;
}

const DEFAULTS: TimerSettings = { minutes: 10, ambient: 'none', intervalBell: false, intervalMinutes: 5, endBell: true };

const idle = ({ minutes }: TimerSettings): TimerSession => ({ status: 'idle', durationSec: minutes * 60, endAt: 0, remainingSec: minutes * 60 });

const secondsLeft = (session: TimerSession, now: number) =>
  session.status === 'running' ? Math.max(0, (session.endAt - now) / 1000) : session.remainingSec;

function initialState(): TimerState {
  const stored = readStore<Partial<TimerState>>(TIMER_KEY, {});
  const settings = { ...DEFAULTS, ...stored.settings };
  const session = { ...idle(settings), ...stored.session };
  // A reload cannot resume the sound without a tap, so a running session
  // returns as paused at the correct remaining time.
  const remainingSec = Math.round(secondsLeft(session, Date.now()));
  const waiting = (session.status === 'running' || session.status === 'paused') && remainingSec > 0;
  return { settings, session: waiting ? { ...session, status: 'paused', remainingSec } : idle(settings) };
}

function playBell(file: string, volume: number): void {
  const bell = new Audio(`/audio/bells/${file}`);
  bell.volume = volume;
  bell.play().catch(() => {}); // a blocked bell does not stop the timer
}

/** Rain, ocean or noise that fades in when it is made and out when it is stopped. */
function playAmbient(key: AmbientKey) {
  if (key === 'none') return null;
  const audio = new Audio(`/audio/ambient/${key}.mp3`);
  audio.loop = true;
  audio.volume = 0;
  audio.play().catch(() => {}); // if playback is blocked, the timer still runs silently
  let fading = 0;
  const fade = (to: number, ms: number) => {
    clearInterval(fading);
    const from = audio.volume, start = performance.now();
    fading = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / ms);
      audio.volume = from + (to - from) * p;
      if (p < 1) return;
      clearInterval(fading);
      if (!to) audio.pause();
    }, 40);
  };
  fade(0.55, 1400);
  return { stop: () => fade(0, 250) };
}

const TimerContext = createContext<TimerContextValue | null>(null);
/** Whole seconds left, apart from the rest for the same reason as the player's clock. */
const TimerTimeContext = createContext(0);

export function TimerProvider({ children }: { children: ReactNode }) {
  const { close: closePlayer, isPlaying } = usePlayer();
  const { logSession } = useProgress();

  const [state, setState] = useState(initialState);
  const [now, setNow] = useState(() => Date.now());
  /** The same state for the callbacks, which may run twice before the next render. */
  const latest = useRef(state);
  const lastElapsed = useRef(0);
  const sound = useRef<ReturnType<typeof playAmbient>>(null);

  const update = useCallback((patch: Partial<TimerState>) => {
    latest.current = { ...latest.current, ...patch };
    setState(latest.current);
  }, []);
  const updateSession = useCallback((patch: Partial<TimerSession>) => update({ session: { ...latest.current.session, ...patch } }), [update]);

  useEffect(() => writeStore(TIMER_KEY, state), [state]);

  const { settings, session } = state;
  const { status, durationSec } = session;

  // Called from the tap itself, or Safari does not let it play.
  const startSound = useCallback(() => {
    sound.current?.stop();
    sound.current = playAmbient(latest.current.settings.ambient);
  }, []);

  const run = useCallback(
    (duration: number, left: number) => {
      closePlayer();
      const start = Date.now();
      lastElapsed.current = duration - left;
      setNow(start);
      updateSession({ status: 'running', durationSec: duration, endAt: start + left * 1000 });
      startSound();
    },
    [closePlayer, startSound, updateSession],
  );

  const start = useCallback(() => {
    const duration = latest.current.settings.minutes * 60;
    run(duration, duration);
    playBell('bell-soft.mp3', 0.6);
  }, [run]);

  const resume = useCallback(() => {
    const cur = latest.current.session;
    if (cur.status === 'paused') run(cur.durationSec, cur.remainingSec);
  }, [run]);

  const pause = useCallback(() => {
    const cur = latest.current.session;
    if (cur.status === 'running') updateSession({ status: 'paused', remainingSec: secondsLeft(cur, Date.now()) });
  }, [updateSession]);

  const reset = useCallback(() => update({ session: idle(latest.current.settings) }), [update]);

  const setLeft = useCallback(
    (seconds: number) => {
      const cur = latest.current.session;
      const at = Date.now();
      setNow(at);
      updateSession({ durationSec: cur.durationSec + seconds - secondsLeft(cur, at), endAt: at + seconds * 1000, remainingSec: seconds });
    },
    [updateSession],
  );
  const addFive = useCallback(() => setLeft(secondsLeft(latest.current.session, Date.now()) + 300), [setLeft]);

  const updateSettings = useCallback(
    (patch: Partial<TimerSettings>) => {
      const cur = latest.current;
      const next = { ...cur.settings, ...patch };
      next.minutes = clamp(Math.round(next.minutes), 1, 120);
      update({ settings: next, session: cur.session.status === 'idle' ? idle(next) : cur.session });
      if (patch.ambient && cur.session.status === 'running') startSound();
    },
    [startSound, update],
  );

  // Drive the countdown while running.
  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [status]);

  // Bells and completion, checked on every tick while running.
  useEffect(() => {
    const cur = latest.current.session;
    if (status !== 'running' || cur.status !== 'running') return;
    const { intervalBell, intervalMinutes, endBell } = latest.current.settings;
    const left = secondsLeft(cur, now), elapsed = cur.durationSec - left;
    const bells = (seconds: number) => Math.floor((seconds + 0.05) / (intervalMinutes * 60));
    if (intervalBell && left > 0.35 && bells(elapsed) > bells(lastElapsed.current)) playBell('bell-soft.mp3', 0.5);
    lastElapsed.current = elapsed;
    if (left > 0.04) return;
    if (endBell) playBell('bell-double.mp3', 0.8);
    updateSession({ status: 'finished', remainingSec: 0 });
    logSession({
      title: `Unguided meditation · ${Math.max(1, Math.round(cur.durationSec / 60))} min`,
      pillar: 'meditation',
      durationSec: Math.round(cur.durationSec),
      kind: 'timer',
    });
  }, [now, status, logSession, updateSession]);

  // The sound ends with the run, however it ends.
  useEffect(() => {
    if (status === 'running') return () => sound.current?.stop();
  }, [status]);

  // The screen stays on while the timer runs, where that is supported. The browser lets go of it in a hidden tab, so ask again on return.
  useEffect(() => {
    if (status !== 'running' || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | undefined, over = false;
    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (over) await lock.release();
      } catch {
        // Low battery, or not focused.
      }
    };
    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', request);
      lock?.release().catch(() => {});
    };
  }, [status]);

  // A guided track and the unguided timer should never play at the same time.
  useEffect(() => {
    if (isPlaying) pause();
  }, [isPlaying, pause]);

  const value = useMemo<TimerContextValue>(
    () => ({ settings, status, durationSec, isActive: status === 'running' || status === 'paused', start, pause, resume, addFive, setLeft, reset, updateSettings }),
    [settings, status, durationSec, start, pause, resume, addFive, setLeft, reset, updateSettings],
  );

  return (
    <TimerContext.Provider value={value}>
      <TimerTimeContext.Provider value={Math.ceil(secondsLeft(session, now))}>{children}</TimerTimeContext.Provider>
    </TimerContext.Provider>
  );
}

export const useTimerTime = (): number => useContext(TimerTimeContext);

export function useTimer(): TimerContextValue {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used inside TimerProvider');
  return ctx;
}
