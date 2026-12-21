import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';

export function readStore<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStore<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private mode or when full; the app still works.
  }
}

export function useStoredState<T>(
  key: string,
  initial: T | (() => T),
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    const fallback = typeof initial === 'function' ? (initial as () => T)() : initial;
    return readStore<T>(key, fallback);
  });

  useEffect(() => {
    writeStore(key, value);
  }, [key, value]);

  return [value, setValue];
}

export function useStoredFlag(key: string, initial: boolean): [boolean, () => void, Dispatch<SetStateAction<boolean>>] {
  const [value, setValue] = useStoredState<boolean>(key, initial);
  const toggle = useCallback(() => setValue((v) => !v), [setValue]);
  return [value, toggle, setValue];
}
