import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

const read = () => ({ name: window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] || 'today' });

/** The part of the address after `#/`. A new object on every navigation, also to the same place. */
export function useHashRoute(): { name: string } {
  const [route, setRoute] = useState(read);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash && !window.location.hash.startsWith('#/')) return; // a plain link within the page
      const turn = () => flushSync(() => setRoute(read()));
      // From far down the page the text would fly past, so it just changes.
      if (document.startViewTransition && window.scrollY < 100 && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(turn).ready.catch(() => {}); // skipped when the window changes meanwhile
      else turn();
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return route;
}
