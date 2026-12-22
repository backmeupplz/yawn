import { useRef, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import { FeedbackButton } from '../components/FeedbackButton';
import { Icon } from '../components/Icon';
import { BY_LENGTH, OPEN_TRACK_COUNT, TRACKS } from '../data/catalog';
import { PILLARS, PILLAR_ORDER } from '../data/pillars';
import { clamp, formatClock } from '../lib/format';
import { MARKS } from '../lib/ruler';
import { minutesOf, readBy, rulerName, spoken } from '../lib/tracks';
import { usePlayer } from '../state/PlayerContext';
import { useTimer, useTimerTime } from '../state/TimerContext';
import type { AmbientKey, Track } from '../types';

const SPOKEN: Record<number, string> = {
  1: 'One minute', 3: 'Three minutes', 5: 'Five minutes', 10: 'Ten minutes', 15: 'A quarter of an hour', 20: 'Twenty minutes',
  30: 'Half an hour', 45: 'Three quarters', 60: 'An hour', 90: 'An hour and a half', 120: 'Two hours',
};

interface Props {
  timing: boolean;
  /** Where the sheet is on the ruler. In the hand it moves freely; let go and it settles on the nearest length. */
  pos: number;
  choose: (pos: number, settled?: boolean) => void;
  setHover: (pos: number | null) => void;
  setMinutes: (minutes: number) => void;
  begin: (track?: Track) => void;
  grip: RefObject<HTMLDivElement | null>;
}

export function RestPage({ timing, pos, choose, setHover, setMinutes, begin, grip }: Props) {
  const rows = timing ? MARKS.map((m) => ({ key: String(m), minutes: m, name: SPOKEN[m] })) : BY_LENGTH.map((t) => ({ key: t.id, minutes: minutesOf(t.duration), name: rulerName(t) }));
  const steps = rows.length - 1;
  const track = BY_LENGTH[Math.round(clamp(pos, 0, BY_LENGTH.length - 1))];
  const minutes = Math.max(1, Math.ceil(useTimerTime() / 60));
  const held = useRef<{ id: number; y: number; pos: number; step: number; now?: number } | null>(null);

  const drop = (e: PointerEvent) => {
    const from = held.current;
    if (from?.id !== e.pointerId) return;
    held.current = null;
    if (from.now !== undefined) choose(from.now);
  };

  return (
    <>
      <section className="rest" data-mode={timing ? 'timer' : 'voice'} aria-labelledby="rest-title" style={{ '--steps': steps } as CSSProperties}>
        <h1 className="sr">{timing ? 'Timer' : 'Guided rest, meditation, and self-hypnosis'}</h1>

        <input
          type="range"
          className="length sr"
          aria-label="How long to rest"
          aria-orientation="vertical"
          aria-valuetext={timing ? spoken(minutes) : `${spoken(minutesOf(track.duration))}, ${track.title}`}
          min={timing ? 1 : 0}
          max={timing ? 120 : steps}
          value={timing ? minutes : Math.round(pos)}
          onChange={(e) => (timing ? setMinutes(Number(e.target.value)) : choose(Number(e.target.value)))}
        />
        <div
          ref={grip}
          className="grip"
          aria-hidden="true"
          onPointerDown={(e) => {
            if (e.button || held.current) return;
            const css = getComputedStyle(document.documentElement);
            const step = (parseFloat(css.getPropertyValue('--lo')) - parseFloat(css.getPropertyValue('--hi'))) / steps;
            held.current = { id: e.pointerId, y: e.clientY, pos, step };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const from = held.current;
            if (from?.id !== e.pointerId || (from.now === undefined && Math.abs(from.y - e.clientY) < 4)) return; // a tap is not a pull
            from.now = clamp(from.pos + (from.y - e.clientY) / from.step, 0, steps);
            choose(from.now, false);
          }}
          onPointerUp={drop}
          onPointerCancel={drop}
        >
          <i />
          <b>{timing ? minutes : minutesOf(track.duration)} min</b>
        </div>

        <ol
          className="ruler"
          onPointerOver={(e) => {
            const row = (e.target as HTMLElement).closest('li');
            if (e.pointerType === 'mouse' && row) setHover(Number(row.dataset.at));
          }}
          onPointerLeave={() => setHover(null)}
        >
          {rows.map(({ key, minutes, name }, i) => (
            <li key={key} data-at={i} className={i < pos ? 'under' : undefined} style={{ '--i': i / steps } as CSSProperties}>
              <button type="button" onClick={() => choose(i)} aria-current={Math.abs(i - pos) < 0.01 ? 'true' : undefined}>
                <span>{minutes}</span>
                <b>{name}</b>
              </button>
            </li>
          )).reverse()}
        </ol>

        <div className="band">{timing ? <TimerBand begin={begin} /> : <TrackBand track={track} begin={begin} />}</div>
      </section>

      {!timing && (
        <>
          <About track={track} />
          {PILLAR_ORDER.map((id) => (
            <article key={id} id={id} className="method pair" aria-labelledby={`${id}-title`} tabIndex={-1}>
              <div>
                <h2 id={`${id}-title`}>{PILLARS[id].name}</h2>
                <p className="lead">{PILLARS[id].summary}</p>
                <p>
                  {PILLARS[id].how} {id === 'meditation' && <a href="#/timer">Open the timer</a>}
                </p>
                <p className="small">{PILLARS[id].footnote}</p>
              </div>
              <ul className="list">
                {BY_LENGTH.filter((t) => t.pillar === id).map((t) => (
                  <li key={t.id}>
                    <button type="button" onClick={() => begin(t)} aria-label={`Play ${t.title}, ${spoken(minutesOf(t.duration))}, ${readBy(t)}`}>
                      <span>{minutesOf(t.duration)}</span>
                      <b>{rulerName(t)}</b>
                      <small>{readBy(t)}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </>
      )}

      <footer className="foot">
        <p>
          No account. No ads. Everything stays on this device. {OPEN_TRACK_COUNT} human-voiced recordings are CC0 or public domain. {TRACKS.length - OPEN_TRACK_COUNT}{' '}
          original Yawn voiceovers are voiced by AI and labelled. The app is open source (MIT).
        </p>
        <p className="links">
          <a href="https://github.com/backmeupplz/yawn" target="_blank" rel="noreferrer">
            Code on GitHub
          </a>
          <a href="#/credits">Credits &amp; licenses</a>
          <FeedbackButton />
        </p>
      </footer>
    </>
  );
}

function TrackBand({ track, begin }: { track: Track; begin: () => void }) {
  const player = usePlayer();
  const on = player.track === track;

  return (
    <>
      <div className="what">
        <h2 id="rest-title" tabIndex={-1}>
          {track.shortTitle}
        </h2>
        <p>
          {track.hook}{' '}
          <small>
            {spoken(minutesOf(track.duration))}, {readBy(track)}.
          </small>
        </p>
      </div>
      <div className="go">
        <button type="button" className="start" onClick={() => begin()} aria-label={`Play ${track.title}`}>
          <Icon name="play" />
          {on && player.isPlaying ? 'Open' : player.resumeAt(track) ? 'Resume' : 'Start'}
        </button>
        <button
          type="button"
          className="quiet"
          onClick={() => {
            const about = document.getElementById('about');
            about?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
            about?.focus({ preventScroll: true });
          }}
        >
          About this recording
        </button>
        <FeedbackButton />
      </div>
    </>
  );
}

function TimerBand({ begin }: { begin: () => void }) {
  const { settings, status, isActive, setAmbient, setIntervalBell, setIntervalMinutes, setEndBell } = useTimer();
  const left = useTimerTime();

  return (
    <>
      <div className="what">
        <h2 id="rest-title" tabIndex={-1} className={isActive ? 'clock' : undefined}>
          {isActive ? `${formatClock(left)} left` : spoken(settings.minutes)}
        </h2>
        <p>No voice and no script. {settings.endBell ? 'The bells mark the beginning and the end.' : 'A bell marks the beginning.'}</p>
        <div className="options">
          <label>
            Sound{' '}
            <select value={settings.ambient} onChange={(e) => setAmbient(e.target.value as AmbientKey)}>
              <option value="none">None</option>
              <option value="rain">Rain</option>
              <option value="ocean">Ocean</option>
              <option value="hum">Brown noise</option>
            </select>
          </label>
          <label>
            Bell every{' '}
            <select
              value={settings.intervalBell ? settings.intervalMinutes : 0}
              onChange={(e) => {
                const every = Number(e.target.value);
                setIntervalBell(every > 0);
                if (every) setIntervalMinutes(every);
              }}
            >
              <option value={0}>Never</option>
              {[5, 10, 15, 20, 30].map((m) => (
                <option key={m} value={m}>
                  {m} minutes
                </option>
              ))}
            </select>
          </label>
          <label>
            Closing bell{' '}
            <select value={settings.endBell ? 1 : 0} onChange={(e) => setEndBell(e.target.value === '1')}>
              <option value={1}>On</option>
              <option value={0}>Off</option>
            </select>
          </label>
        </div>
      </div>
      <div className="go">
        <button type="button" className="start timer-start" onClick={() => begin()} aria-label={isActive ? 'Open timer' : `Begin ${settings.minutes}-minute sit`}>
          <Icon name="play" />
          {status === 'running' ? 'Open' : isActive ? 'Resume' : 'Start'}
        </button>
        <FeedbackButton />
      </div>
    </>
  );
}

function About({ track }: { track: Track }) {
  const { license } = track;
  return (
    <section id="about" className="about pair" aria-labelledby="about-title" tabIndex={-1}>
      <div>
        <h2 id="about-title">About {track.shortTitle}</h2>
        <p className="lead">{track.description}</p>
        <p>{track.when}</p>
      </div>
      <div>
        {license ? (
          <>
            <h3>The recording</h3>
            <p>
              {track.narrator} made this recording and released it under{' '}
              <a href={license.url} target="_blank" rel="noreferrer">
                {license.name}
              </a>
              . It comes from{' '}
              <a href={license.sourceUrl} target="_blank" rel="noreferrer">
                {license.sourceName}
              </a>
              .
            </p>
            {track.note && <p>{track.note}</p>}
          </>
        ) : (
          <>
            <h3>In this session</h3>
            <ol>
              {track.chapters.map((c) => (
                <li key={c.t}>
                  <span className="clock">{formatClock(c.t)}</span>
                  {c.label}
                </li>
              ))}
            </ol>
            <p className="small">
              {track.pillar === 'hypnosis' ? 'An original Yawn session in the Spiegel-inspired tradition' : 'Written for Yawn'}, voiced by {track.voiceName}, an AI voice.
            </p>
          </>
        )}
        <p className="small">A wellness practice, not medical care. Do not listen while driving or operating machinery.</p>
      </div>
    </section>
  );
}
