import { useEffect, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';

/** Addresses were `/#/nsdr` until December 2026. Links to those still work. */
function moveOldAddress() {
  const old = window.location.hash.match(/^#\/+([\w-]*)/)?.[1];
  if (old !== undefined) window.history.replaceState(null, '', old === 'today' ? '/' : `/${old}`);
}

const read = () => ({ name: window.location.pathname.split('/')[1] });

/** For links within the app: turns the page without loading it again. */
export function follow(e: MouseEvent<HTMLAnchorElement>) {
  if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab or window
  e.preventDefault();
  const { pathname } = e.currentTarget;
  window.history[pathname === window.location.pathname ? 'replaceState' : 'pushState'](null, '', pathname);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

/** The first part of the path, '' at home. A new object on every navigation, also to the same place. */
export function useRoute(): { name: string } {
  const [route, setRoute] = useState(() => {
    moveOldAddress();
    return read();
  });

  useEffect(() => {
    const onMove = () => {
      moveOldAddress();
      if (window.location.hash) return; // a plain link within the page
      const turn = () => flushSync(() => setRoute(read()));
      // From far down the page the text would fly past, so it just changes.
      if (document.startViewTransition && window.scrollY < 100 && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(turn).ready.catch(() => {}); // skipped when the window changes meanwhile
      else turn();
    };
    window.addEventListener('popstate', onMove);
    return () => window.removeEventListener('popstate', onMove);
  }, []);

  return route;
}
