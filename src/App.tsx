import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Stage } from './bed/Stage';
import { Edges } from './components/Edges';
import { Mini } from './components/Mini';
import { Player } from './components/Player';
import { Top } from './components/Top';
import { BY_LENGTH, getTrack, pickDailyTrack } from './data/catalog';
import { useHashRoute } from './hooks/useHashRoute';
import { useTheme } from './hooks/useTheme';
import { MARKS, markOf, minutesAt } from './lib/ruler';
import { CreditsPage } from './pages/CreditsPage';
import { RestPage } from './pages/RestPage';
import { YouPage } from './pages/YouPage';
import { PlayerProvider, usePlayer } from './state/PlayerContext';
import { ProgressProvider } from './state/ProgressContext';
import { TimerProvider, useTimer, useTimerTime } from './state/TimerContext';
import type { Page, Track } from './types';

const PAGES: Record<string, Page> = { timer: 'timer', you: 'you', credits: 'credits' };
const TITLES: Record<Page, string> = { rest: 'Yawn: rest, as long as you like', timer: 'Timer · Yawn', you: 'Your week · Yawn', credits: 'Credits & licenses · Yawn' };

function AppInner() {
  const route = useHashRoute();
  const [theme, toggleTheme] = useTheme();
  const { track, completed, playTrack, close } = usePlayer();
  const timer = useTimer();
  const left = useTimerTime();
  const page = PAGES[route.name] ?? 'rest';
  const timing = page === 'timer';

  const [recording, setRecording] = useState(() => BY_LENGTH.indexOf(getTrack(route.name) ?? pickDailyTrack()));
  const [hand, setHand] = useState<number | null>(null); // where the sheet is while you hold it
  const [hover, setHover] = useState<number | null>(null);
  const [lying, setLying] = useState(false);
  const grip = useRef<HTMLDivElement>(null);
  const pos = hand ?? (timing ? markOf(left / 60) : recording);

  const setMinutes = (minutes: number) => (timer.isActive ? timer.setLeft(minutes * 60) : timer.updateSettings({ minutes }));
  const choose = (next: number, settled = true) => {
    setHand(settled ? null : next);
    if (timing) setMinutes(minutesAt(next));
    else if (settled) {
      setRecording(Math.round(next));
      window.history.replaceState(null, '', `#/${BY_LENGTH[Math.round(next)].id}`);
    }
  };
  const begin = (chosen?: Track) => {
    if (timing) {
      if (timer.status === 'paused') timer.resume();
      else if (timer.status !== 'running') timer.start();
    } else {
      if (chosen) choose(BY_LENGTH.indexOf(chosen));
      playTrack(chosen ?? BY_LENGTH[recording]);
    }
    setLying(true);
  };
  const getUp = useCallback(() => setLying(false), []);

  // Turning a page: go where the address says and tell a screen reader about it.
  const arrived = useRef(false);
  useLayoutEffect(() => {
    const chosen = getTrack(route.name);
    if (chosen) setRecording(BY_LENGTH.indexOf(chosen));
    setHover(null);
    setHand(null);
    setLying(false);
    document.title = chosen ? `${chosen.shortTitle} · Yawn` : TITLES[page];
    const method = document.querySelector<HTMLElement>(`article#${CSS.escape(route.name)}`);
    if (method) {
      method.scrollIntoView({ behavior: 'instant' });
      method.focus({ preventScroll: true });
    } else if (arrived.current) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.querySelector<HTMLElement>('main h2, main h1:not(.sr)')?.focus({ preventScroll: true });
    }
    arrived.current = true;
  }, [route, page]);

  // What has ended stays on screen until you get up, and is put away then.
  const { status, reset } = timer;
  useEffect(() => {
    if (lying) return;
    if (track && completed) close();
    if (status === 'finished') reset();
  }, [lying, track, completed, close, status, reset]);

  const mini = lying ? undefined : track ? !completed && 'voice' : timer.isActive && 'timer';

  return (
    <div className="app" data-page={page} data-mini={mini || undefined}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Stage page={page} pos={hover ?? pos} steps={(timing ? MARKS : BY_LENGTH).length - 1} lying={lying} theme={theme} grip={grip} />
      <Top page={page} theme={theme} toggleTheme={toggleTheme} />
      <main id="main" tabIndex={-1}>
        {page === 'you' && <YouPage />}
        {page === 'credits' && <CreditsPage />}
        {(page === 'rest' || timing) && <RestPage timing={timing} pos={pos} choose={choose} setHover={setHover} setMinutes={setMinutes} begin={begin} grip={grip} />}
      </main>
      {mini && <Mini onOpen={() => setLying(true)} />}
      <Edges />
      <Player open={lying} onClose={getUp} />
    </div>
  );
}

export default function App() {
  return (
    <ProgressProvider>
      <PlayerProvider>
        <TimerProvider>
          <AppInner />
        </TimerProvider>
      </PlayerProvider>
    </ProgressProvider>
  );
}
