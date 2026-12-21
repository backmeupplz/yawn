import { useCallback, useEffect, useState } from 'react';
import type { View } from '../types';

const VALID: View[] = ['today', 'nsdr', 'meditation', 'hypnosis', 'you', 'credits'];

function parseHash(): View {
  const raw = window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  return (VALID as string[]).includes(raw) ? (raw as View) : 'today';
}

export function useHashRoute(): [View, (view: View) => void] {
  const [view, setView] = useState<View>(() => parseHash());

  useEffect(() => {
    const onHash = () => setView(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((next: View) => {
    if (parseHash() === next) {
      setView(next);
      return;
    }
    window.location.hash = `/${next}`;
  }, []);

  return [view, navigate];
}
