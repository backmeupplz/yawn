import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Theme } from '../hooks/useTheme';
import { rtl } from '../lib/i18n';
import { weekBuckets } from '../lib/progress';
import { lightAt, markOf, TIMER_MARKS } from '../lib/ruler';
import { usePlayer, usePlayerTime } from '../state/PlayerContext';
import { useProgress } from '../state/ProgressContext';
import { useTimer, useTimerTime } from '../state/TimerContext';
import type { Page } from '../types';
import { createBed, LIGHTS, SHAPES, type Bed, type Lie, type View } from './bed';
import { Drawn } from './Drawn';
import { layoutFor, SIDE, type Layout } from './layout';
import { letters } from './letters';

interface Props {
  page: Page;
  /** Where the hand holds the sheet on a ruler of `steps` steps. */
  pos: number;
  steps: number;
  /** Lying down: the player is open. */
  lying: boolean;
  theme: Theme;
  /** The part of the hem you can hold; it moves with the sheet. */
  grip: RefObject<HTMLDivElement | null>;
}

const NO_DAYS = [0, 0, 0, 0, 0, 0, 0];

function useHour() {
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const id = setInterval(() => setHour(new Date().getHours()), 60000);
    return () => clearInterval(id);
  }, []);
  return hour;
}

/** The bed behind everything. Until the canvas is ready there is the word alone, then the sheet is pulled up over it. */
export function Stage({ page, pos, steps, lying, theme, grip }: Props) {
  const { track, completed } = usePlayer();
  const played = usePlayerTime();
  const { status, open } = useTimer();
  const left = useTimerTime();
  const { history } = useProgress();
  const hour = useHour();
  const stage = useRef<HTMLDivElement>(null);
  const insets = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bed = useRef<Bed | null>(null);
  const laid = useRef<Layout | null>(null);
  const room = useRef({ screen: '', px: 0 });
  const [at, setAt] = useState<Layout | null>(null);
  const [view, setView] = useState<View | null>(null);

  const lie = (g: Layout): Lie => {
    const done = track ? completed : status === 'finished';
    const up = lying && done && !track?.sleep;
    const next: Lie = {
      light: lying && !up ? 'night' : lightAt(hour, theme),
      shape: g.shape,
      word: g.word,
      edge: g.phone ? 118 : 150,
      calm: 0.45,
      dim: 1,
      days: NO_DAYS,
      week: [0, 1, 0],
      pace: 1,
      scrolls: !lying,
    };
    const height = (n: number, of: number) => g.lo - ((g.lo - g.hi) * n) / of;
    if (up) next.edge = g.foot + g.roll;
    else if (lying && track) {
      // Awake at the end: the sheet slowly comes down. Asleep at the end: it stays, and the lamp goes out.
      const p = played / track.duration;
      next.edge = track.sleep ? g.H * -0.2 : g.H * -0.12 + (g.lo + g.H * 0.12) * p;
      next.dim = track.sleep ? 0.95 - 0.8 * Math.min(p * 1.6, 1) : 0.9;
      next.calm = 0.1;
      if (p < 0.01) next.pace = 0.55;
    } else if (lying) {
      next.edge = height(open ? TIMER_MARKS.length - 1 : markOf(left / 60, TIMER_MARKS), TIMER_MARKS.length - 1);
      next.dim = 0.85;
      next.calm = 0.1;
    } else if (page === 'rest' || page === 'timer') next.edge = height(pos, steps);
    else {
      next.shape = 'plain';
      if (page === 'you') {
        const side = g.phone ? 8 : g.pad, column = (g.W - 2 * side) / 7;
        const minutes = weekBuckets(history).map((day) => day.minutes);
        const most = Math.max(...minutes, 15), height = Math.min(g.H * 0.24, column * 2.2, g.week - 200);
        next.edge = g.week;
        next.week = [side + column / 2, column, 1];
        next.days = minutes.map((m) => (m ? 18 + (m / most) * height : 0));
        if (rtl) next.days.reverse();
      }
      next.word = [0, 0, Math.max(g.W * 0.65, g.H * 0.9), 0];
    }
    return next;
  };
  const next = at && lie(at);
  const light = next?.light;

  useLayoutEffect(() => {
    if (!light) return;
    document.documentElement.dataset.light = light;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', `#${LIGHTS[light].top}`);
  }, [light]);

  const measure = useCallback(() => {
    if (!stage.current) return;
    const heights = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].map((el) => el.offsetHeight);
    const [top = 0] = heights('.top'), W = stage.current.clientWidth, H = stage.current.clientHeight, { style } = document.documentElement;
    // How much room there has to be under the word: for two columns, or for one that is stretched to the bottom of the screen.
    // A smaller word makes the column beside it wider, so on one page and screen it only ever gets smaller, or it would go back and forth.
    const screen = `${document.querySelector<HTMLElement>('.app')?.dataset.page} ${W} ${H}`;
    if (screen !== room.current.screen) room.current = { screen, px: 0 };
    if (style.getPropertyValue('--col')) // before that nothing is where it will be
      room.current.px = Math.max(room.current.px, matchMedia(SIDE).matches ? (heights('.band')[0] ?? 0) + 64 : heights('.band > *').reduce((sum, height) => sum + height + 14, 28));
    const g = layoutFor(W, H, top, room.current.px);
    for (const [name, px] of Object.entries({ top, pad: g.pad, hi: g.hi, lo: g.lo, foot: g.foot, week: g.week, roll: g.roll, col: g.col, grip: g.grip }))
      style.setProperty(`--${name}`, `${px}px`);
    setAt((old) => (JSON.stringify(old) === JSON.stringify(g) ? old : g));
  }, []);
  useLayoutEffect(() => {
    measure();
    const watch = new ResizeObserver(measure);
    for (const el of document.querySelectorAll('.band > *')) watch.observe(el);
    return () => watch.disconnect();
  }, [measure, page]);

  useLayoutEffect(() => {
    const header = document.querySelector('.top');
    const watch = new ResizeObserver(measure);
    if (stage.current) watch.observe(stage.current);
    if (header) watch.observe(header); // its links may need a second line
    // iOS may report its safe areas after the first layout, with the stage's size unchanged.
    if (insets.current) watch.observe(insets.current);

    let hem = NaN;
    const follow = (y: number, covered: boolean) => {
      document.documentElement.toggleAttribute('data-covered', covered);
      if (Math.abs(y - hem) < 0.05) return;
      hem = y;
      if (grip.current) grip.current.style.transform = `translateY(${y}px)`;
    };
    const show = (now: View) => {
      if (now === 'drawn') {
        hem = NaN;
        grip.current?.style.removeProperty('transform');
      }
      setView(now);
    };
    const made = canvas.current && createBed(canvas.current, follow, show);
    if (!made) setView('drawn');
    bed.current = made;
    laid.current = null;
    return () => {
      watch.disconnect();
      made?.destroy();
    };
  }, [grip, measure]);

  useLayoutEffect(() => {
    if (!at || !next) return;
    if (laid.current?.W !== at.W || laid.current.H !== at.H) {
      bed.current?.resize();
      // The first time, the sheet is pulled up as you arrive.
      bed.current?.lie(laid.current ? next : { ...next, edge: at.H * 1.04 }, true);
      laid.current = at;
    }
    bed.current?.lie(next);
    document.documentElement.style.setProperty('--edge', `${next.edge}px`); // without the canvas the grip follows this
  });

  const word = at && next && next.shape !== 'plain' && (
    <svg className="word" viewBox={`0 0 31.5 ${SHAPES[next.shape].tall}`} style={{ left: at.word[0], top: at.word[1], width: at.word[2], height: at.word[3] }}>
      <path d={letters(SHAPES[next.shape].tall)} />
    </svg>
  );

  return (
    <div ref={stage} className={`stage ${view === 'canvas' ? 'live' : ''}`} aria-hidden="true">
      <i ref={insets} className="insets" />
      {at && next && view === 'drawn' ? <Drawn at={at} lie={next}>{word}</Drawn> : view !== 'canvas' && word}
      <canvas ref={canvas} />
    </div>
  );
}
