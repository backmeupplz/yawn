import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Stage } from './bed/Stage';
import { Edges } from './components/Edges';
import { Mini } from './components/Mini';
import { Player } from './components/Player';
import { Top } from './components/Top';
import { getTrack, nearest } from './data/catalog';
import { PILLARS } from './data/pillars';
import { useHashRoute } from './hooks/useHashRoute';
import { useStoredState } from './hooks/useStoredState';
import { useTheme } from './hooks/useTheme';
import { LONGEST_RECORDING, MARKS, markOf, minutesAt } from './lib/ruler';
import { minutesOf } from './lib/tracks';
import { CreditsPage } from './pages/CreditsPage';
import { RestPage } from './pages/RestPage';
import { YouPage } from './pages/YouPage';
import { PlayerProvider, usePlayer } from './state/PlayerContext';
import { ProgressProvider } from './state/ProgressContext';
import { TimerProvider, useTimer, useTimerTime } from './state/TimerContext';
import type { Page, Pillar, Track } from './types';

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

  // What you want: a kind of rest, how long, and one of the recordings closest to that. The length is the timer's too.
  const [pillar, setPillar] = useStoredState<Pillar>('yawn.v1.pillar', 'nsdr');
  const [picked, setPicked] = useState<Track>();
  const minutes = Math.min(timer.settings.minutes, LONGEST_RECORDING);
  const near = nearest(pillar, minutes);

  const [hand, setHand] = useState<number | null>(null); // where the sheet is while you hold it
  const [hover, setHover] = useState<number | null>(null);
  const [lying, setLying] = useState(false);
  const grip = useRef<HTMLDivElement>(null);
  const pos = hand ?? markOf(timing ? left / 60 : minutes);
  const steps = timing ? MARKS.length - 1 : MARKS.indexOf(LONGEST_RECORDING);

  const setMinutes = (next: number) => {
    if (timing && timer.isActive) timer.setLeft(next * 60);
    else timer.updateSettings({ minutes: next });
    if (!timing) setPicked(undefined);
  };
  const choose = (next: number, settled = true) => {
    setHand(settled ? null : next);
    setMinutes(minutesAt(next));
  };
  const pick = (next: Track) => {
    setPillar(next.pillar);
    setPicked(next);
    if (!nearest(next.pillar, minutes).includes(next)) timer.updateSettings({ minutes: minutesOf(next.duration) });
  };
  const begin = (next?: Track) => {
    if (next) {
      pick(next);
      playTrack(next);
    } else if (timer.status === 'paused') timer.resume();
    else if (timer.status !== 'running') timer.start();
    setLying(true);
  };

  // What has ended stays on screen until you get up, and is put away then.
  const done = track ? completed : timer.status === 'finished';
  const getUp = () => {
    setLying(false);
    if (!done) return;
    if (track) close();
    else timer.reset();
  };
  // It also comes back from the mini player, to ask how it felt.
  useEffect(() => {
    if (done) setLying(true);
  }, [done]);

  // Turning a page: go where the address says and tell a screen reader about it.
  const arrived = useRef(false);
  useLayoutEffect(() => {
    const chosen = getTrack(route.name);
    if (chosen) pick(chosen);
    else if (route.name in PILLARS) {
      setPillar(route.name as Pillar);
      setPicked(undefined);
    }
    setHover(null);
    setHand(null);
    getUp();
    if (arrived.current) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
    }
    arrived.current = true;
  }, [route, page]);

  // The address follows what is picked, so it can be shared.
  useEffect(() => {
    document.title = page === 'rest' && picked ? `${picked.shortTitle} · Yawn` : TITLES[page];
    if (page === 'rest') window.history.replaceState(null, '', `#/${picked?.id ?? pillar}`);
  }, [route, page, picked, pillar]);

  const mini = lying ? undefined : track ? !completed && 'voice' : timer.isActive && 'timer';

  return (
    <div className="app" data-page={page} data-mini={mini || undefined}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Stage page={page} pos={hover ?? pos} steps={steps} lying={lying} theme={theme} grip={grip} />
      <Top page={page} pillar={pillar} theme={theme} toggleTheme={toggleTheme} />
      <main id="main" tabIndex={-1}>
        {page === 'you' && <YouPage />}
        {page === 'credits' && <CreditsPage />}
        {(page === 'rest' || timing) && (
          <RestPage
            timing={timing}
            pos={pos}
            steps={steps}
            minutes={timing ? Math.max(1, Math.ceil(left / 60)) : minutes}
            pillar={pillar}
            near={near}
            track={picked ?? near[0]}
            pick={pick}
            choose={choose}
            setHover={setHover}
            setMinutes={setMinutes}
            begin={begin}
            grip={grip}
          />
        )}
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
