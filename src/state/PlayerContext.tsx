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
import { getTrack } from '../data/catalog';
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
  duration: number;
  completed: boolean;
  error: string | null;
  playTrack: (track: Track) => void;
  togglePlay: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  skip: (delta: number) => void;
  close: () => void;
  /** Where this recording will pick up again, in seconds; 0 from the start. */
  resumeAt: (track: Track) => number;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);
/** The clock moves four times a second, so it is kept apart: only what shows it renders with it. */
const PlayerTimeContext = createContext(0);

function setMediaMetadata(track: Track | null): void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = track
      ? new MediaMetadata({
          title: track.title,
          artist: track.narrator,
          album: 'Yawn',
          artwork: [
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          ],
        })
      : null;
  } catch {
    // Media Session is a progressive enhancement.
  }
}

function setPlaybackState(state: MediaSessionPlaybackState): void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.playbackState = state;
  } catch {
    // Ignore unsupported browsers.
  }
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { logSession } = useProgress();

  const [trackId, setTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const trackIdRef = useRef<string | null>(null);
  const currentTimeRef = useRef(0);
  const logSessionRef = useRef(logSession);
  logSessionRef.current = logSession;
  const positionsRef = useRef<Record<string, number>>(readStore<Record<string, number>>(POS_KEY, {}));
  const lastSavedRef = useRef(0);
  const pendingSeekRef = useRef<number | null>(null);
  const actionsRef = useRef<{ play: () => void; skip: (d: number) => void; seek: (t: number) => void } | null>(null);

  const track = getTrack(trackId);

  // On Android, mirror playback into a foreground service so audio survives backgrounding.
  useEffect(() => {
    syncNativePlayback(isPlaying, track ? { title: track.title, narrator: track.narrator, duration: track.duration } : null);
  }, [isPlaying, track]);

  const storePosition = useCallback((id: string, sec: number) => {
    if (sec > 0) positionsRef.current[id] = sec;
    else delete positionsRef.current[id];
    writeStore(POS_KEY, positionsRef.current);
  }, []);

  // Create the single shared audio element and wire its events once.
  useEffect(() => {
    if (typeof Audio === 'undefined') return;
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const saveProgress = (force: boolean) => {
      const id = trackIdRef.current;
      if (!id) return;
      const t = audio.currentTime;
      if (!Number.isFinite(t) || t < 1) return;
      if (force || Math.abs(t - lastSavedRef.current) >= 3) {
        lastSavedRef.current = t;
        positionsRef.current[id] = t;
        writeStore(POS_KEY, positionsRef.current);
      }
    };

    const onTimeUpdate = () => {
      currentTimeRef.current = audio.currentTime;
      setCurrentTime(audio.currentTime);
      saveProgress(false);
    };

    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
      if (pendingSeekRef.current != null) {
        const target = pendingSeekRef.current;
        pendingSeekRef.current = null;
        if (target > 0.5) {
          try {
            audio.currentTime = target;
          } catch {
            // Ignore seek failures on unusual streams.
          }
        }
      }
    };

    const onDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
    };

    const onPlay = () => {
      setIsPlaying(true);
      setIsLoading(false);
      setError(null);
      setPlaybackState('playing');
    };

    const onPause = () => {
      setIsPlaying(false);
      setIsLoading(false);
      saveProgress(true);
      setPlaybackState('paused');
    };

    const onPlaying = () => {
      setIsLoading(false);
    };

    const onWaiting = () => {
      if (!audio.paused) setIsLoading(true);
    };

    const onEnded = () => {
      const id = trackIdRef.current;
      const t = getTrack(id);
      setIsPlaying(false);
      setIsLoading(false);
      setCompleted(true);
      if (id) storePosition(id, 0);
      if (t) {
        logSessionRef.current({
          trackId: t.id,
          title: t.title,
          pillar: t.pillar,
          durationSec: Math.round(t.duration),
          kind: 'guided',
        });
      }
      setPlaybackState('none');
    };

    const onError = () => {
      if (!trackIdRef.current) return;
      setIsLoading(false);
      setIsPlaying(false);
      setError('This recording could not be loaded. Check your connection and try again.');
    };

    const onBeforeUnload = () => saveProgress(true);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    window.addEventListener('beforeunload', onBeforeUnload);

    const ms = 'mediaSession' in navigator ? navigator.mediaSession : null;
    const safeHandler = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms?.setActionHandler(action, handler);
      } catch {
        // Action not supported.
      }
    };
    safeHandler('play', () => actionsRef.current?.play());
    safeHandler('pause', () => audio.pause());
    safeHandler('seekbackward', (details) => actionsRef.current?.skip(-(details.seekOffset ?? 15)));
    safeHandler('seekforward', (details) => actionsRef.current?.skip(details.seekOffset ?? 15));
    safeHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') actionsRef.current?.seek(details.seekTime);
    });

    return () => {
      saveProgress(true);
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      window.removeEventListener('beforeunload', onBeforeUnload);
      audio.removeAttribute('src');
      audio.load();
      audioRef.current = null;
      setMediaMetadata(null);
    };
  }, [storePosition]);

  const startPlayback = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setError(null);
    setIsLoading(true);
    if (audio.error) {
      // A failed element stays failed until it loads again.
      pendingSeekRef.current = currentTimeRef.current;
      audio.load();
    }
    try {
      await audio.play();
    } catch (err) {
      const name = (err as { name?: string } | null)?.name;
      if (name !== 'AbortError') {
        setIsLoading(false);
        setIsPlaying(false);
        setError('Audio could not start. Tap play to try again.');
      }
    }
  }, []);

  const resumeAt = useCallback((t: Track) => {
    const saved = positionsRef.current[t.id] ?? 0;
    return saved > 8 && saved < t.duration - 8 ? saved : 0;
  }, []);

  const playTrack = useCallback(
    (nextTrack: Track) => {
      const audio = audioRef.current;
      if (!audio) return;

      if (trackIdRef.current === nextTrack.id) {
        if (audio.ended) {
          audio.currentTime = 0;
          currentTimeRef.current = 0;
          lastSavedRef.current = 0;
          pendingSeekRef.current = null;
          setCurrentTime(0);
          setCompleted(false);
        }
        void startPlayback();
        return;
      }

      audio.pause();
      audio.src = nextTrack.audio;
      audio.load();
      trackIdRef.current = nextTrack.id;
      setTrackId(nextTrack.id);
      setCompleted(false);
      setError(null);
      setMediaMetadata(nextTrack);
      setDuration(nextTrack.duration);

      const from = resumeAt(nextTrack);
      pendingSeekRef.current = from > 0 ? from : null;
      currentTimeRef.current = from;
      lastSavedRef.current = from;
      setCurrentTime(from);
      void startPlayback();
    },
    [resumeAt, startPlayback],
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !trackIdRef.current) return;
    if (audio.paused || audio.ended || audio.error) {
      if (audio.ended) {
        audio.currentTime = 0;
        currentTimeRef.current = 0;
        lastSavedRef.current = 0;
        setCurrentTime(0);
        setCompleted(false);
      }
      void startPlayback();
    } else {
      audio.pause();
    }
  }, [startPlayback]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const seek = useCallback(
    (seconds: number) => {
      const audio = audioRef.current;
      const id = trackIdRef.current;
      if (!audio || !id) return;
      const total =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : (getTrack(id)?.duration ?? 0);
      const next = clamp(seconds, 0, Math.max(0, total - 0.15));
      try {
        audio.currentTime = next;
      } catch {
        // Ignore seek errors before metadata is ready.
      }
      currentTimeRef.current = next;
      lastSavedRef.current = next;
      setCurrentTime(next);
      if (next < total - 1) setCompleted(false);
      positionsRef.current[id] = next;
      writeStore(POS_KEY, positionsRef.current);
    },
    [],
  );

  const skip = useCallback(
    (delta: number) => {
      seek(currentTimeRef.current + delta);
    },
    [seek],
  );

  actionsRef.current = {
    play: () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (audio.ended) {
        audio.currentTime = 0;
        setCurrentTime(0);
        setCompleted(false);
      }
      void startPlayback();
    },
    skip,
    seek,
  };

  const close = useCallback(() => {
    const audio = audioRef.current;
    const id = trackIdRef.current;
    if (audio) {
      if (id && audio.currentTime > 1 && !audio.ended) {
        positionsRef.current[id] = audio.currentTime;
        writeStore(POS_KEY, positionsRef.current);
      }
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    trackIdRef.current = null;
    setTrackId(null);
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
    currentTimeRef.current = 0;
    setDuration(0);
    setCompleted(false);
    setError(null);
    setMediaMetadata(null);
    setPlaybackState('none');
  }, []);

  const value = useMemo<PlayerContextValue>(
    () => ({
      track,
      isPlaying,
      isLoading,
      duration: duration || track?.duration || 0,
      completed,
      error,
      playTrack,
      togglePlay,
      pause,
      seek,
      skip,
      close,
      resumeAt,
    }),
    [track, isPlaying, isLoading, duration, completed, error, playTrack, togglePlay, pause, seek, skip, close, resumeAt],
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
