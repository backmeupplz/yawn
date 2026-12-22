import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useStoredState } from '../hooks/useStoredState';
import type { Feeling, HistoryEntry } from '../types';

const KEY = 'yawn.v1.history';

interface ProgressContextValue {
  history: HistoryEntry[];
  logSession: (entry: Omit<HistoryEntry, 'id' | 'completedAt'>) => void;
  rateSession: (id: string, feeling: Feeling | undefined) => void;
  resetHistory: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useStoredState<HistoryEntry[]>(KEY, []);

  const logSession = useCallback(
    (entry: Omit<HistoryEntry, 'id' | 'completedAt'>) => {
      const full: HistoryEntry = { ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, completedAt: new Date().toISOString() };
      setHistory((prev) => [full, ...prev].slice(0, 300));
    },
    [setHistory],
  );

  const rateSession = useCallback(
    (id: string, feeling: Feeling | undefined) => setHistory((prev) => prev.map((entry) => (entry.id === id ? { ...entry, feeling } : entry))),
    [setHistory],
  );

  const resetHistory = useCallback(() => setHistory([]), [setHistory]);

  const value = useMemo<ProgressContextValue>(
    () => ({ history, logSession, rateSession, resetHistory }),
    [history, logSession, rateSession, resetHistory],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}
