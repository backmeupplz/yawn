import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useStoredState } from '../hooks/useStoredState';
import type { Feeling, HistoryEntry } from '../types';

const KEY = 'yawn.v1.history';

type NewEntry = Omit<HistoryEntry, 'id' | 'completedAt'> & { completedAt?: string };

interface ProgressContextValue {
  history: HistoryEntry[];
  logSession: (entry: NewEntry) => void;
  rateSession: (id: string, feeling: Feeling | undefined) => void;
  resetHistory: () => void;
  /** Ids of recordings, the latest favorite first. */
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useStoredState<HistoryEntry[]>(KEY, []);

  const logSession = useCallback(
    (entry: NewEntry) => {
      const full: HistoryEntry = { completedAt: new Date().toISOString(), ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2)}` };
      setHistory((prev) => [full, ...prev].slice(0, 300));
    },
    [setHistory],
  );

  const rateSession = useCallback(
    (id: string, feeling: Feeling | undefined) => setHistory((prev) => prev.map((entry) => (entry.id === id ? { ...entry, feeling } : entry))),
    [setHistory],
  );

  const resetHistory = useCallback(() => setHistory([]), [setHistory]);

  const [favorites, setFavorites] = useStoredState<string[]>('yawn.v1.favorites', []);
  const toggleFavorite = useCallback(
    (id: string) => setFavorites((prev) => (prev.includes(id) ? prev.filter((other) => other !== id) : [id, ...prev])),
    [setFavorites],
  );

  const value = useMemo<ProgressContextValue>(
    () => ({ history, logSession, rateSession, resetHistory, favorites, toggleFavorite }),
    [history, logSession, rateSession, resetHistory, favorites, toggleFavorite],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}
