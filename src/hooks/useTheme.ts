import { useCallback, useEffect } from 'react';
import { useStoredState } from './useStoredState';

export type Theme = 'light' | 'dark';

const KEY = 'yawn.v1.theme';

const systemTheme = (): Theme => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useStoredState<Theme>(KEY, systemTheme());

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [setTheme]);
  return [theme, toggle];
}
