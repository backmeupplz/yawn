import { useRef, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import { FeedbackButton } from '../components/FeedbackButton';
import { Icon } from '../components/Icon';
import { Stores } from '../components/Stores';
import { BY_LENGTH, OPEN_TRACK_COUNT } from '../data/catalog';
import { PILLARS } from '../data/pillars';
import { follow } from '../hooks/useRoute';
import { clamp, formatClock } from '../lib/format';
import { isNativePlatform } from '../lib/native';
import { MARKS } from '../lib/ruler';
import { minutesOf, readBy, rulerName, spoken } from '../lib/tracks';
import { usePlayer } from '../state/PlayerContext';
import { useTimer, useTimerTime } from '../state/TimerContext';
import type { AmbientKey, Pillar, Track } from '../types';

const SPOKEN: Record<number, string> = {
  1: 'One minute', 3: 'Three minutes', 5: 'Five minutes', 10: 'Ten minutes', 15: 'A quarter of an hour', 20: 'Twenty minutes',
  30: 'Half an hour', 45: 'Three quarters', 60: 'An hour', 90: 'An hour and a half', 120: 'Two hours',
};

interface Props {
  timing: boolean;
  /** Where the sheet is on the ruler. In the hand it moves freely; let go and it settles on a whole length. */
  pos: number;
  steps: number;
  minutes: number;
  pillar: Pillar;
  /** The recordings closest to that length, and the one that Start plays. */
  near: Track[];
  track: Track;
  pick: (track: Track) => void;
  choose: (pos: number, settled?: boolean) => void;
  setHover: (pos: number | null) => void;
  setMinutes: (minutes: number) => void;
  begin: (track?: Track) => void;
  grip: RefObject<HTMLDivElement | null>;
}

export function RestPage({ timing, pos, steps, minutes, pillar, near, track, pick, choose, setHover, setMinutes, begin, grip }: Props) {
  const method = PILLARS[pillar];
  const held = useRef<{ id: number; y: number; pos: number; step: number; now?: number } | null>(null);

  const drop = (e: PointerEvent) => {
    const from = held.current;
    if (from?.id !== e.pointerId) return;
    held.current = null;
    if (from.now !== undefined) choose(from.now);
  };

  return (
    <>
      <section className="rest" data-mode={timing ? 'timer' : 'voice'} aria-labelledby="rest-title" style={{ '--steps': steps, '--pos': pos } as CSSProperties}>
        <h1 className="sr" tabIndex={-1}>{timing ? 'Timer' : method.name}</h1>

        <input
          type="range"
          className="length sr"
          aria-label="How long to rest"
          aria-orientation="vertical"
          aria-valuetext={spoken(minutes)}
          min={1}
          max={MARKS[steps]}
          value={minutes}
          onChange={(e) => setMinutes(Number(e.target.value))}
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
          <b>{minutes} min</b>
          <span className="hint">Pull up to rest longer</span>
        </div>

        <ol
          className="ruler"
          onPointerOver={(e) => {
            const row = (e.target as HTMLElement).closest('li');
            if (e.pointerType === 'mouse' && row) setHover(Number(row.dataset.at));
          }}
          onPointerLeave={() => setHover(null)}
        >
          {MARKS.slice(0, steps + 1)
            .map((mark, i) => (
              <li key={mark} data-at={i} className={i < pos ? 'under' : undefined} style={{ '--i': i / steps } as CSSProperties}>
                <button type="button" onClick={() => choose(i)} aria-label={spoken(mark)} aria-current={Math.abs(i - pos) < 0.01 ? 'true' : undefined}>
                  <span>{mark}</span>
                  <b>{SPOKEN[mark]}</b>
                </button>
              </li>
            ))
            .reverse()}
        </ol>

        <div className="band">
          {timing ? (
            <TimerBand begin={begin} />
          ) : (
            <>
              <div className="near">
                <h2>Closest to {spoken(minutes)}</h2>
                <ul>
                  {near.map((t, i) => (
                    <li key={t.id} style={{ '--i': i } as CSSProperties}>
                      <button type="button" onClick={() => pick(t)} aria-pressed={t === track}>
                        <span>{minutesOf(t.duration)}</span>
                        <b>{rulerName(t)}</b>
                        <small>{t.narrator}</small>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <TrackBand track={track} begin={() => begin(track)} />
            </>
          )}
        </div>
        <Stores />
      </section>

      {!timing && (
        <>
          <About track={track} />
          <article id={pillar} className="method pair" aria-labelledby="method-title">
            <div>
              <h2 id="method-title">{method.name}</h2>
              <p className="lead">{method.summary}</p>
              <p>
                {method.how} {pillar === 'meditation' && <a href="/timer" onClick={follow}>Open the timer</a>}
              </p>
              <p className="small">{method.footnote}</p>
            </div>
            <ul className="list">
              {BY_LENGTH.filter((t) => t.pillar === pillar).map((t) => (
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
        </>
      )}

      <footer className="foot">
        <p>
          No account. No ads. Everything stays on this device. {OPEN_TRACK_COUNT} human-voiced recordings are CC0 or public domain. {BY_LENGTH.length - OPEN_TRACK_COUNT}{' '}
          original Yawn voiceovers are voiced by AI and labelled. The app is open source (MIT).
        </p>
        <Stores />
        <p className="links">
          <a href="https://github.com/backmeupplz/yawn" target="_blank" rel="noreferrer">
            Code on GitHub
          </a>
          <a href="/credits" onClick={follow}>Credits &amp; licenses</a>
          <FeedbackButton />
        </p>
        {!isNativePlatform() && (
          <p className="sister">
            Also from Borodutch Labs: <a href="https://getplaintext.org/">Plaintext</a> is our open-source, post-quantum password manager where the server only stores ciphertext,
            free to self-host or $3.49 a year on Plaintext Cloud.
          </p>
        )}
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
        <button type="button" className="start" onClick={begin} aria-label={`Play ${track.title}`}>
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
  const { settings, status, isActive, updateSettings } = useTimer();
  const left = useTimerTime();

  return (
    <>
      <div className="what">
        <h2 id="rest-title" tabIndex={-1} className={isActive ? 'clock' : undefined}>
          {isActive ? `${formatClock(left)} left` : spoken(settings.minutes)}
        </h2>
        <p>No voice and no script. {settings.endBell ? 'The bells mark the beginning and the end.' : 'A bell marks the beginning.'}</p>
      </div>
      <div className="options">
        <h2>Sound and bells</h2>
        <label>
          Sound{' '}
          <select value={settings.ambient} onChange={(e) => updateSettings({ ambient: e.target.value as AmbientKey })}>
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
              updateSettings(every ? { intervalBell: true, intervalMinutes: every } : { intervalBell: false });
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
          <select value={settings.endBell ? 1 : 0} onChange={(e) => updateSettings({ endBell: e.target.value === '1' })}>
            <option value={1}>On</option>
            <option value={0}>Off</option>
          </select>
        </label>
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
