import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { readStore, writeStore } from '../hooks/useStoredState';
import { clamp } from '../lib/format';
import { syncNativePlayback } from '../lib/playback';
import type { Track } from '../types';
import { useProgress } from './ProgressContext';

const POS_KEY = 'yawn.v1.positions';

interface PlayerContextValue {
  track: Track | undefined;
  isPlaying: boolean;
  isLoading: boolean;
  completed: boolean;
  error: string | null;
  playTrack: (track: Track) => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  skip: (delta: number) => void;
  close: () => void;
  /** Where this recording will pick up again, in seconds; 0 from the start. */
  resumeAt: (track: Track) => number;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);
/** The clock moves four times a second, so it is kept apart: only what shows it renders with it. */
const PlayerTimeContext = createContext(0);

/** The system's own play controls. Whatever a browser does not support is skipped. */
function withMediaSession(use: (session: MediaSession) => void): void {
  try {
    if ('mediaSession' in navigator) use(navigator.mediaSession);
  } catch {
    // An unsupported action or artwork type.
  }
}

function showOnSystem(track: Track | null): void {
  withMediaSession((session) => {
    session.metadata = track
      ? new MediaMetadata({
          title: track.title,
          artist: track.narrator,
          album: 'Yawn',
          artwork: [512, 192].map((n) => ({ src: `/icons/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
        })
      : null;
    if (!track) session.playbackState = 'none';
  });
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { logSession } = useProgress();

  const [track, setTrack] = useState<Track>();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const trackRef = useRef<Track | undefined>(undefined);
  const timeRef = useRef(0);
  const positions = useRef(readStore<Record<string, number>>(POS_KEY, {}));
  const savedTime = useRef(0);
  const pendingSeek = useRef(0);

  // On Android, mirror playback into a foreground service so audio survives backgrounding.
  useEffect(() => syncNativePlayback(isPlaying, track), [isPlaying, track]);

  const showTime = useCallback((seconds: number) => {
    timeRef.current = seconds;
    setCurrentTime(seconds);
  }, []);

  const savePosition = useCallback((seconds: number) => {
    const id = trackRef.current?.id;
    if (!id) return;
    savedTime.current = seconds;
    if (seconds > 0) positions.current[id] = seconds;
    else delete positions.current[id];
    writeStore(POS_KEY, positions.current);
  }, []);

  const resumeAt = useCallback((t: Track) => {
    const saved = positions.current[t.id] ?? 0;
    return saved > 8 && saved < t.duration - 8 ? saved : 0;
  }, []);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !trackRef.current) return;
    setError(null);
    setIsLoading(true);
    if (audio.ended) {
      audio.currentTime = 0;
      savedTime.current = 0;
      showTime(0);
      setCompleted(false);
    }
    if (audio.error) {
      // A failed element stays failed until it loads again.
      pendingSeek.current = timeRef.current;
      audio.load();
    }
    try {
      await audio.play();
      setIsLoading(false);
    } catch (err) {
      if ((err as Error | null)?.name === 'AbortError') return;
      setIsLoading(false);
      setIsPlaying(false);
      setError('Audio could not start. Tap play to try again.');
    }
  }, [showTime]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused || audio.ended || audio.error) void play();
    else audio.pause();
  }, [play]);

  const seek = useCallback(
    (seconds: number) => {
      const audio = audioRef.current;
      const total = trackRef.current?.duration;
      if (!audio || !total) return;
      const next = clamp(seconds, 0, total - 0.15);
      audio.currentTime = next;
      showTime(next);
      savePosition(next);
      if (next < total - 1) setCompleted(false);
    },
    [savePosition, showTime],
  );
  const skip = useCallback((delta: number) => seek(timeRef.current + delta), [seek]);

  // Create the single shared audio element and wire its events once.
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const wiring = new AbortController();
    const { signal } = wiring;
    const on = (event: keyof HTMLMediaElementEventMap, handler: () => void) => audio.addEventListener(event, handler, { signal });
    const save = () => {
      if (audio.currentTime >= 1 && !audio.ended) savePosition(audio.currentTime);
    };

    on('timeupdate', () => {
      showTime(audio.currentTime);
      if (Math.abs(audio.currentTime - savedTime.current) >= 3) save();
    });
    on('loadedmetadata', () => {
      if (pendingSeek.current) audio.currentTime = pendingSeek.current;
      pendingSeek.current = 0;
    });
    on('play', () => {
      setIsPlaying(true);
      setIsLoading(false);
      setError(null);
      withMediaSession((session) => (session.playbackState = 'playing'));
    });
    on('pause', () => {
      setIsPlaying(false);
      setIsLoading(false);
      save();
      withMediaSession((session) => (session.playbackState = 'paused'));
    });
    on('playing', () => setIsLoading(false));
    on('waiting', () => setIsLoading(!audio.paused));
    on('ended', () => {
      const ended = trackRef.current;
      setIsPlaying(false);
      setIsLoading(false);
      setCompleted(true);
      savePosition(0);
      withMediaSession((session) => (session.playbackState = 'none'));
      if (ended) logSession({ trackId: ended.id, title: ended.title, pillar: ended.pillar, durationSec: Math.round(ended.duration), kind: 'guided' });
    });
    on('error', () => {
      if (!trackRef.current) return;
      setIsPlaying(false);
      setIsLoading(false);
      setError('This recording could not be loaded. Check your connection and try again.');
    });
    window.addEventListener('pagehide', save, { signal });

    const actions: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => void play()],
      ['pause', () => audio.pause()],
      ['seekbackward', ({ seekOffset }) => skip(-(seekOffset ?? 15))],
      ['seekforward', ({ seekOffset }) => skip(seekOffset ?? 15)],
      ['seekto', ({ seekTime }) => seekTime !== undefined && seek(seekTime)],
    ];
    for (const [action, handler] of actions) withMediaSession((session) => session.setActionHandler(action, handler));

    return () => {
      save();
      wiring.abort();
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audioRef.current = null;
      showOnSystem(null);
    };
  }, [logSession, play, savePosition, seek, showTime, skip]);

  const playTrack = useCallback(
    (next: Track) => {
      const audio = audioRef.current;
      if (!audio) return;
      if (trackRef.current !== next) {
        audio.pause();
        audio.src = next.audio;
        audio.load();
        trackRef.current = next;
        const from = resumeAt(next);
        pendingSeek.current = from;
        savedTime.current = from;
        showTime(from);
        setTrack(next);
        setCompleted(false);
        showOnSystem(next);
      }
      void play();
    },
    [play, resumeAt, showTime],
  );

  const close = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      if (audio.currentTime > 1 && !audio.ended) savePosition(audio.currentTime);
      trackRef.current = undefined;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setTrack(undefined);
    setIsPlaying(false);
    setIsLoading(false);
    setCompleted(false);
    setError(null);
    showTime(0);
    showOnSystem(null);
  }, [savePosition, showTime]);

  const value = useMemo<PlayerContextValue>(
    () => ({ track, isPlaying, isLoading, completed, error, playTrack, togglePlay, seek, skip, close, resumeAt }),
    [track, isPlaying, isLoading, completed, error, playTrack, togglePlay, seek, skip, close, resumeAt],
  );

  return (
    <PlayerContext.Provider value={value}>
      <PlayerTimeContext.Provider value={currentTime}>{children}</PlayerTimeContext.Provider>
    </PlayerContext.Provider>
  );
}

export const usePlayerTime = (): number => useContext(PlayerTimeContext);

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}
