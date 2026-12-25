import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { readStore, writeStore } from '../hooks/useStoredState';
import { clamp } from '../lib/format';
import { t } from '../lib/i18n';
import { inTime, LONGEST, rings, secondsLeft, wake, type TimerSession } from '../lib/timer';
import type { AmbientKey } from '../types';
import { usePlayer } from './PlayerContext';
import { useProgress } from './ProgressContext';

const TIMER_KEY = 'yawn.v1.timer';

interface TimerSettings {
  minutes: number;
  /** No end: it counts up until you stop it. */
  open: boolean;
  ambient: AmbientKey;
  intervalBell: boolean;
  intervalMinutes: number;
  endBell: boolean;
}

interface TimerState {
  settings: TimerSettings;
  session: TimerSession;
  /** When the page was last on the screen. */
  seen?: number;
}

interface TimerContextValue {
  settings: TimerSettings;
  status: TimerSession['status'];
  durationSec: number;
  isActive: boolean;
  /** Counts up, or will. */
  open: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  addFive: () => void;
  /** Changes how long the running or paused timer still has. */
  setLeft: (seconds: number) => void;
  /** Puts the timer away. One without an end is over then, if it ran for a minute: says whether it is. */
  end: () => boolean;
  reset: () => void;
  updateSettings: (patch: Partial<TimerSettings>) => void;
}

const DEFAULTS: TimerSettings = { minutes: 10, open: false, ambient: 'none', intervalBell: false, intervalMinutes: 5, endBell: true };

const idle = ({ minutes, open }: TimerSettings): TimerSession => {
  const seconds = open ? 0 : minutes * 60;
  return { status: 'idle', open, durationSec: seconds, endAt: 0, remainingSec: seconds };
};

function initialState(): TimerState {
  const stored = readStore<Partial<TimerState>>(TIMER_KEY, {});
  const settings = { ...DEFAULTS, ...stored.settings };
  return { settings, session: (stored.session && wake(stored.session, Date.now(), stored.seen)) ?? idle(settings) };
}

/**
 * Rain, ocean or noise that fades in when it is made and out when it is stopped.
 * An element that loops is silent for a moment at every repeat. The end of these files goes on in their beginning
 * (scripts/audio/synth.mjs), so many copies in a row are one long sound without a seam.
 */
function playAmbient(key: AmbientKey) {
  if (key === 'none') return null;
  const file = `/audio/loops/${key}.mp3`;
  const audio = new Audio();
  audio.loop = true;
  audio.volume = 0;
  audio.load(); // in the tap itself, or Safari does not let it play later
  let fading = 0, stopped = false, url = '';
  const fade = (to: number, ms: number) => {
    clearInterval(fading);
    const from = audio.volume, start = performance.now();
    fading = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / ms);
      audio.volume = from + (to - from) * p;
      if (p < 1) return;
      clearInterval(fading);
      if (to) return;
      audio.pause();
      URL.revokeObjectURL(url);
    }, 40);
  };
  audio.addEventListener('playing', () => !stopped && fade(0.55, 1400), { once: true });
  const play = () => {
    audio.src = url || `${file}?now`; // Chrome lets a second request for the same address wait for the first
    audio.play().catch(() => {}); // if playback is blocked, the timer still runs silently
  };
  const copies = async () => {
    const res = await fetch(file);
    if (!res.ok) throw new Error(String(res.status));
    const one = await res.blob();
    // ponytail: ten hours and more, then the element's own moment of silence. Two elements taking turns if that is ever heard.
    if (!stopped) url = URL.createObjectURL(new Blob(Array(601).fill(one), { type: 'audio/mpeg' }));
  };
  const begin = async () => {
    const ready = copies();
    await Promise.race([ready.catch(() => {}), new Promise((done) => setTimeout(done, 1000))]);
    if (stopped) return;
    play();
    if (url) return;
    // A slow connection: the file plays while it loads, and the copies take over where it ends.
    await ready;
    if (stopped) return;
    if (audio.error) return play();
    audio.loop = false;
    audio.onended = audio.onerror = () => {
      if (stopped) return;
      audio.onended = audio.onerror = null;
      audio.loop = true;
      play();
    };
  };
  begin().catch(() => {}); // not loaded: the element does what it can on its own
  return {
    stop: () => {
      stopped = true;
      fade(0, 250);
    },
    /** A phone call or a sleeping computer may have stopped it. */
    goOn: () => {
      if (audio.paused && !stopped) audio.play().catch(() => {});
    },
  };
}

const TimerContext = createContext<TimerContextValue | null>(null);
/** Whole seconds left, or gone by if there is no end. Apart from the rest for the same reason as the player's clock. */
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
  const bell = useRef<HTMLAudioElement>(null);

  const update = useCallback((patch: Partial<TimerState>) => {
    latest.current = { ...latest.current, ...patch };
    setState(latest.current);
  }, []);
  const updateSession = useCallback((patch: Partial<TimerSession>) => update({ session: { ...latest.current.session, ...patch } }), [update]);

  useEffect(() => writeStore(TIMER_KEY, state), [state]);

  const { settings, session } = state;
  const { status, durationSec } = session;

  const ring = useCallback((file: string, volume: number) => {
    if (!bell.current) return;
    bell.current.src = `/audio/bells/${file}`;
    bell.current.volume = volume;
    bell.current.play().catch(() => {}); // a blocked bell does not stop the timer
  }, []);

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
      // Safari lets an element play later if it was loaded in a tap, so every bell rings on this one.
      bell.current ??= new Audio();
      bell.current.src = '/audio/bells/bell-soft.mp3';
      bell.current.load();
    },
    [closePlayer, startSound, updateSession],
  );

  const start = useCallback(() => {
    const next = idle(latest.current.settings);
    updateSession(next);
    run(next.durationSec, next.durationSec);
    ring('bell-soft.mp3', 0.6);
  }, [ring, run, updateSession]);

  const resume = useCallback(() => {
    const cur = latest.current.session;
    if (cur.status === 'paused') run(cur.durationSec, cur.remainingSec);
  }, [run]);

  const pause = useCallback(() => {
    const cur = latest.current.session;
    if (cur.status === 'running') updateSession({ status: 'paused', remainingSec: secondsLeft(cur, Date.now()) });
  }, [updateSession]);

  const reset = useCallback(() => update({ session: idle(latest.current.settings) }), [update]);

  const finish = useCallback(
    (durationSec: number, at: number) => {
      updateSession({ status: 'finished', durationSec, remainingSec: 0 });
      logSession({ title: t('timer.label'), pillar: 'meditation', durationSec: Math.round(durationSec), kind: 'timer', completedAt: new Date(at).toISOString() });
    },
    [logSession, updateSession],
  );

  const end = useCallback(() => {
    const cur = latest.current.session, at = Date.now(), elapsed = cur.durationSec - secondsLeft(cur, at);
    const counts = !!cur.open && elapsed >= 60;
    if (counts) finish(elapsed, at);
    else reset();
    return counts;
  }, [finish, reset]);

  const setLeft = useCallback(
    (seconds: number) => {
      const cur = latest.current.session;
      const at = Date.now();
      setNow(at);
      updateSession({ open: false, durationSec: cur.durationSec + seconds - secondsLeft(cur, at), endAt: at + seconds * 1000, remainingSec: seconds });
    },
    [updateSession],
  );
  const addFive = useCallback(() => setLeft(secondsLeft(latest.current.session, Date.now()) + 300), [setLeft]);

  const updateSettings = useCallback(
    (patch: Partial<TimerSettings>) => {
      const cur = latest.current;
      const next = { ...cur.settings, ...patch };
      next.minutes = clamp(Math.round(next.minutes), 1, LONGEST);
      update({ settings: next, session: cur.session.status === 'idle' ? idle(next) : cur.session });
      if (patch.ambient && cur.session.status === 'running') startSound();
    },
    [startSound, update],
  );

  // Drive the countdown while running.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 250);
    const worker = new Worker(new URL('../lib/tick.ts', import.meta.url), { type: 'module' });
    worker.onmessage = tick;
    return () => {
      clearInterval(id);
      worker.terminate();
    };
  }, [status]);

  // Bells and completion, checked on every tick while running.
  useEffect(() => {
    const cur = latest.current.session;
    if (status !== 'running' || cur.status !== 'running') return;
    const { intervalBell, intervalMinutes, endBell } = latest.current.settings;
    const left = secondsLeft(cur, now), elapsed = cur.durationSec - left;
    const over = !cur.open && left <= 0.04;
    if (intervalBell && !over && rings(lastElapsed.current, elapsed, intervalMinutes * 60)) ring('bell-soft.mp3', 0.5);
    lastElapsed.current = elapsed;
    if (!over) return;
    if (endBell && inTime(cur, now)) ring('bell-double.mp3', 0.8);
    finish(cur.durationSec, Math.min(cur.endAt, now));
  }, [now, status, finish, ring]);

  // The sound ends with the run, however it ends.
  useEffect(() => {
    if (status === 'running') return () => sound.current?.stop();
  }, [status]);

  // Where a timer without an end stops, should the page never come back.
  useEffect(() => {
    if (status !== 'running') return;
    const leave = () => {
      if (document.visibilityState === 'visible') sound.current?.goOn();
      else writeStore(TIMER_KEY, { ...latest.current, seen: Date.now() });
    };
    document.addEventListener('visibilitychange', leave);
    return () => document.removeEventListener('visibilitychange', leave);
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
    () => ({ settings, status, durationSec, isActive: status === 'running' || status === 'paused', open: !!session.open, start, pause, resume, addFive, setLeft, end, reset, updateSettings }),
    [settings, status, durationSec, session.open, start, pause, resume, addFive, setLeft, end, reset, updateSettings],
  );

  const left = secondsLeft(session, now);
  return (
    <TimerContext.Provider value={value}>
      <TimerTimeContext.Provider value={session.open ? Math.floor(-left) : Math.ceil(left)}>{children}</TimerTimeContext.Provider>
    </TimerContext.Provider>
  );
}

export const useTimerTime = (): number => useContext(TimerTimeContext);

export function useTimer(): TimerContextValue {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used inside TimerProvider');
  return ctx;
}
