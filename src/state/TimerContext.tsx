import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { readStore, writeStore } from '../hooks/useStoredState';
import { clamp } from '../lib/format';
import type { AmbientKey } from '../types';
import { usePlayer } from './PlayerContext';
import { useProgress } from './ProgressContext';

const TIMER_KEY = 'yawn.v1.timer';

export interface TimerSettings {
  minutes: number;
  ambient: AmbientKey;
  intervalBell: boolean;
  intervalMinutes: number;
  endBell: boolean;
}

export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface TimerSession {
  status: TimerStatus;
  durationSec: number;
  endAt: number | null;
  remainingSec: number;
  ambient: AmbientKey;
  intervalBell: boolean;
  intervalMinutes: number;
  endBell: boolean;
}

interface TimerState {
  settings: TimerSettings;
  session: TimerSession;
}

interface TimerContextValue {
  settings: TimerSettings;
  status: TimerStatus;
  durationSec: number;
  isActive: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  addFive: () => void;
  /** Changes how long the running or paused timer still has. */
  setLeft: (seconds: number) => void;
  reset: () => void;
  setMinutes: (minutes: number) => void;
  setAmbient: (ambient: AmbientKey) => void;
  setIntervalBell: (on: boolean) => void;
  setIntervalMinutes: (minutes: number) => void;
  setEndBell: (on: boolean) => void;
}

export const DEFAULT_TIMER_SETTINGS: TimerSettings = {
  minutes: 10,
  ambient: 'none',
  intervalBell: false,
  intervalMinutes: 5,
  endBell: true,
};

export function idleSession(settings: TimerSettings): TimerSession {
  return {
    status: 'idle',
    durationSec: Math.round(settings.minutes * 60),
    endAt: null,
    remainingSec: Math.round(settings.minutes * 60),
    ambient: settings.ambient,
    intervalBell: settings.intervalBell,
    intervalMinutes: settings.intervalMinutes,
    endBell: settings.endBell,
  };
}

function initialTimerState(): TimerState {
  const stored = readStore<TimerState | null>(TIMER_KEY, null);
  if (!stored || !stored.settings || !stored.session) {
    return { settings: DEFAULT_TIMER_SETTINGS, session: idleSession(DEFAULT_TIMER_SETTINGS) };
  }
  const settings: TimerSettings = { ...DEFAULT_TIMER_SETTINGS, ...stored.settings };
  let session: TimerSession = { ...idleSession(settings), ...stored.session };

  // A reload cannot resume ambient audio without a tap, so a running session
  // returns as paused at the correct remaining time.
  if (session.status === 'running') {
    const remainingSec = Math.max(0, Math.round(((session.endAt ?? Date.now()) - Date.now()) / 1000));
    session =
      remainingSec > 0
        ? { ...session, status: 'paused', endAt: null, remainingSec }
        : idleSession(settings);
  } else if (session.status === 'finished' || session.status === 'idle') {
    session = idleSession(settings);
  }
  return { settings, session };
}

const TimerContext = createContext<TimerContextValue | null>(null);
/** Whole seconds left, apart from the rest for the same reason as the player's clock. */
const TimerTimeContext = createContext(0);

export function TimerProvider({ children }: { children: ReactNode }) {
  const { close: closePlayer, isPlaying } = usePlayer();
  const { logSession } = useProgress();

  const [state, setState] = useState<TimerState>(() => initialTimerState());
  const [nowTick, setNowTick] = useState(() => Date.now());

  const stateRef = useRef(state);
  stateRef.current = state;
  const sessionRef = useRef(state.session);
  const prevElapsedRef = useRef(0);

  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);
  const ambientTimerRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const clearAmbientTimer = useCallback(() => {
    if (ambientTimerRef.current !== null) {
      window.clearInterval(ambientTimerRef.current);
      ambientTimerRef.current = null;
    }
  }, []);

  const stopAmbient = useCallback(
    (fadeMs = 250) => {
      const a = ambientAudioRef.current;
      ambientAudioRef.current = null;
      clearAmbientTimer();
      if (!a) return;
      if (fadeMs <= 0) {
        a.pause();
        a.removeAttribute('src');
        a.load();
        return;
      }
      const startVol = a.volume;
      const start = performance.now();
      ambientTimerRef.current = window.setInterval(() => {
        const p = Math.min(1, (performance.now() - start) / fadeMs);
        a.volume = Math.max(0, startVol * (1 - p));
        if (p >= 1) {
          clearAmbientTimer();
          a.pause();
          a.removeAttribute('src');
          a.load();
        }
      }, 40);
    },
    [clearAmbientTimer],
  );

  const startAmbient = useCallback(
    (key: AmbientKey) => {
      stopAmbient(0);
      if (key === 'none' || typeof Audio === 'undefined') return;
      const a = new Audio(`/audio/ambient/${key}.mp3`);
      a.loop = true;
      a.volume = 0;
      ambientAudioRef.current = a;
      void a.play().catch(() => {
        // If playback is blocked, the timer still runs silently.
      });
      const target = 0.55;
      const start = performance.now();
      clearAmbientTimer();
      ambientTimerRef.current = window.setInterval(() => {
        if (ambientAudioRef.current !== a) {
          clearAmbientTimer();
          return;
        }
        const p = Math.min(1, (performance.now() - start) / 1400);
        a.volume = target * p;
        if (p >= 1) clearAmbientTimer();
      }, 50);
    },
    [clearAmbientTimer, stopAmbient],
  );

  const playCue = useCallback((file: string, volume = 1) => {
    try {
      const a = new Audio(`/audio/bells/${file}`);
      a.volume = volume;
      void a.play().catch(() => {});
    } catch {
      // Cues are optional.
    }
  }, []);

  const requestWake = useCallback(async () => {
    try {
      if (typeof navigator !== 'undefined' && 'wakeLock' in navigator && !wakeLockRef.current) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      }
    } catch {
      // Wake Lock is optional (unsupported, low battery, or not focused).
    }
  }, []);

  const releaseWake = useCallback(() => {
    try {
      void wakeLockRef.current?.release();
    } catch {
      // Ignore.
    }
    wakeLockRef.current = null;
  }, []);

  const setSession = useCallback((next: TimerSession) => {
    sessionRef.current = next;
    stateRef.current = { ...stateRef.current, session: next };
    setState((prev) => ({ ...prev, session: next }));
  }, []);

  const finish = useCallback(() => {
    const cur = sessionRef.current;
    if (cur.status !== 'running' && cur.status !== 'paused') return;
    stopAmbient(120);
    releaseWake();
    if (cur.endBell) playCue('bell-double.mp3', 0.8);
    setSession({ ...cur, status: 'finished', endAt: null, remainingSec: 0 });
    logSession({
      title: `Unguided meditation · ${Math.max(1, Math.round(cur.durationSec / 60))} min`,
      pillar: 'meditation',
      durationSec: Math.round(cur.durationSec),
      kind: 'timer',
    });
  }, [logSession, playCue, releaseWake, setSession, stopAmbient]);

  const start = useCallback(() => {
    const s = stateRef.current.settings;
    closePlayer();
    const duration = Math.max(60, Math.round(s.minutes * 60));
    const now = Date.now();
    const next: TimerSession = {
      status: 'running',
      durationSec: duration,
      endAt: now + duration * 1000,
      remainingSec: duration,
      ambient: s.ambient,
      intervalBell: s.intervalBell,
      intervalMinutes: s.intervalMinutes,
      endBell: s.endBell,
    };
    prevElapsedRef.current = 0;
    setNowTick(now);
    setSession(next);
    playCue('bell-soft.mp3', 0.6);
    startAmbient(s.ambient);
    void requestWake();
  }, [closePlayer, playCue, requestWake, setSession, startAmbient]);

  const pause = useCallback(() => {
    const cur = sessionRef.current;
    if (cur.status !== 'running') return;
    const remMs = Math.max(0, (cur.endAt ?? Date.now()) - Date.now());
    if (remMs <= 50) {
      finish();
      return;
    }
    stopAmbient(280);
    releaseWake();
    setSession({ ...cur, status: 'paused', endAt: null, remainingSec: remMs / 1000 });
  }, [finish, releaseWake, setSession, stopAmbient]);

  const resume = useCallback(() => {
    const cur = sessionRef.current;
    if (cur.status !== 'paused' || cur.remainingSec <= 0.05) return;
    closePlayer();
    const now = Date.now();
    prevElapsedRef.current = cur.durationSec - cur.remainingSec;
    setNowTick(now);
    setSession({ ...cur, status: 'running', endAt: now + cur.remainingSec * 1000 });
    startAmbient(cur.ambient);
    void requestWake();
  }, [closePlayer, requestWake, setSession, startAmbient]);

  const addTime = useCallback((seconds: (left: number) => number) => {
    const cur = sessionRef.current;
    const now = Date.now();
    const more = seconds(cur.status === 'running' ? ((cur.endAt ?? now) - now) / 1000 : cur.remainingSec);
    if (cur.status === 'running') {
      setNowTick(now);
      setSession({ ...cur, durationSec: cur.durationSec + more, endAt: (cur.endAt ?? now) + more * 1000 });
    } else if (cur.status === 'paused') {
      setSession({ ...cur, durationSec: cur.durationSec + more, remainingSec: cur.remainingSec + more });
    }
  }, [setSession]);
  const addFive = useCallback(() => addTime(() => 300), [addTime]);
  const setLeft = useCallback((seconds: number) => addTime((left) => seconds - left), [addTime]);

  const reset = useCallback(() => {
    stopAmbient(160);
    releaseWake();
    prevElapsedRef.current = 0;
    setSession(idleSession(stateRef.current.settings));
  }, [releaseWake, setSession, stopAmbient]);

  const updateSettings = useCallback(
    (patch: Partial<TimerSettings>) => {
      setState((prev) => {
        const settings: TimerSettings = { ...prev.settings, ...patch };
        const { minutes: _length, ...bells } = settings;
        const session = prev.session.status === 'idle' ? idleSession(settings) : { ...prev.session, ...bells };
        sessionRef.current = session;
        stateRef.current = { ...prev, settings, session };
        return { settings, session };
      });
    },
    [],
  );

  const setMinutes = useCallback(
    (minutes: number) => updateSettings({ minutes: clamp(Math.round(minutes), 1, 120) }),
    [updateSettings],
  );
  const setAmbient = useCallback((ambient: AmbientKey) => updateSettings({ ambient }), [updateSettings]);
  const setIntervalBell = useCallback((intervalBell: boolean) => updateSettings({ intervalBell }), [updateSettings]);
  const setIntervalMinutes = useCallback(
    (minutes: number) => updateSettings({ intervalMinutes: clamp(Math.round(minutes), 1, 60) }),
    [updateSettings],
  );
  const setEndBell = useCallback((endBell: boolean) => updateSettings({ endBell }), [updateSettings]);

  // Persist state (settings + session) whenever it changes.
  useEffect(() => {
    writeStore(TIMER_KEY, state);
  }, [state]);

  const status = state.session.status;

  // Drive the countdown while running.
  useEffect(() => {
    if (status !== 'running') return;
    setNowTick(Date.now());
    const id = window.setInterval(() => setNowTick(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [status]);

  // Interval bells and completion, checked on every tick while running.
  useEffect(() => {
    if (status !== 'running') return;
    const cur = sessionRef.current;
    if (cur.status !== 'running' || cur.endAt == null) return;
    const remainingMs = Math.max(0, cur.endAt - nowTick);
    const remaining = remainingMs / 1000;
    const elapsed = cur.durationSec - remaining;
    const prevElapsed = prevElapsedRef.current;
    if (cur.intervalBell && cur.intervalMinutes > 0) {
      const step = cur.intervalMinutes * 60;
      if (
        elapsed < cur.durationSec - 0.35 &&
        Math.floor((elapsed + 0.05) / step) > Math.floor((prevElapsed + 0.05) / step)
      ) {
        playCue('bell-soft.mp3', 0.5);
      }
    }
    prevElapsedRef.current = elapsed;
    if (remainingMs <= 40) finish();
  }, [nowTick, status, finish, playCue]);

  // A guided track and the unguided timer should never play at the same time.
  useEffect(() => {
    if (isPlaying && sessionRef.current.status === 'running') pause();
  }, [isPlaying, pause]);

  // Release audio and wake locks on unmount.
  useEffect(
    () => () => {
      stopAmbient(0);
      releaseWake();
    },
    [releaseWake, stopAmbient],
  );

  const remainingSec =
    status === 'running' && state.session.endAt != null
      ? Math.max(0, (state.session.endAt - nowTick) / 1000)
      : state.session.remainingSec;
  const durationSec = state.session.durationSec;

  const value = useMemo<TimerContextValue>(
    () => ({
      settings: state.settings,
      status,
      durationSec,
      isActive: status === 'running' || status === 'paused',
      start,
      pause,
      resume,
      addFive,
      setLeft,
      reset,
      setMinutes,
      setAmbient,
      setIntervalBell,
      setIntervalMinutes,
      setEndBell,
    }),
    [
      state.settings, status, durationSec,
      start, pause, resume, addFive, setLeft, reset, setMinutes, setAmbient,
      setIntervalBell, setIntervalMinutes, setEndBell,
    ],
  );

  return (
    <TimerContext.Provider value={value}>
      <TimerTimeContext.Provider value={Math.ceil(remainingSec)}>{children}</TimerTimeContext.Provider>
    </TimerContext.Provider>
  );
}

export const useTimerTime = (): number => useContext(TimerTimeContext);

export function useTimer(): TimerContextValue {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used inside TimerProvider');
  return ctx;
}
