import { useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import { FeedbackButton } from '../components/FeedbackButton';
import { Icon } from '../components/Icon';
import { Heart, Save } from '../components/Keep';
import { Sessions } from '../components/Sessions';
import { Stores } from '../components/Stores';
import { BY_LENGTH } from '../data/catalog';
import { useOnline } from '../hooks/useOnline';
import { follow } from '../hooks/useRoute';
import { clamp, formatClock, formatMinutes, spoken } from '../lib/format';
import { canDownload, download, useDownloads } from '../lib/downloads';
import { lang, rich, t, to } from '../lib/i18n';
import type { Marks } from '../lib/ruler';
import { LONGEST } from '../lib/timer';
import { factsOf, minutesOf, rulerName, voiceOf } from '../lib/tracks';
import { usePlayer } from '../state/PlayerContext';
import { useTimer, useTimerTime } from '../state/TimerContext';
import type { AmbientKey, Pillar, Track } from '../types';

const BELLS = [5, 10, 15, 20, 30, 45, 60];

interface Props {
  timing: boolean;
  /** Where the sheet is on the ruler. In the hand it moves freely; let go and it settles on a whole length. */
  pos: number;
  marks: Marks;
  /** Undefined for a timer without an end. */
  minutes?: number;
  pillar: Pillar;
  /** The recordings closest to that length, and the one that Start plays. */
  near: Track[];
  track?: Track;
  pick: (track: Track) => void;
  choose: (pos: number, settled?: boolean) => void;
  setHover: (pos: number | null) => void;
  setMinutes: (minutes: number) => void;
  begin: (track?: Track) => void;
  grip: RefObject<HTMLDivElement | null>;
}

export function RestPage({ timing, pos, marks, minutes, pillar, near, track, pick, choose, setHover, setMinutes, begin, grip }: Props) {
  const steps = marks.length - 1, online = useOnline(), downloads = useDownloads();
  const own = BY_LENGTH.filter((s) => s.pillar === pillar);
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
        <h1 className="sr" tabIndex={-1}>{t(timing ? 'nav.timer' : `pillar.${pillar}.name`)}</h1>

        <input
          type="range"
          className="length sr"
          aria-label={t('rest.how_long')}
          aria-orientation="vertical"
          aria-valuetext={minutes ? spoken(minutes) : t('timer.open')}
          min={1}
          max={marks[steps]}
          value={minutes ?? marks[steps]}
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
          <b>{minutes ? formatMinutes(minutes) : t('timer.open')}</b>
          <span className="hint">{t('rest.pull')}</span>
        </div>

        <ol
          className="ruler"
          onPointerOver={(e) => {
            const row = (e.target as HTMLElement).closest('li');
            if (e.pointerType === 'mouse' && row) setHover(Number(row.dataset.at));
          }}
          onPointerLeave={() => setHover(null)}
        >
          {marks
            .map((mark, i) => (
              <li key={mark} data-at={i} className={i < pos ? 'under' : undefined} style={{ '--i': i / steps } as CSSProperties}>
                <button type="button" onClick={() => choose(i)} aria-label={spoken(mark)} aria-current={minutes && Math.abs(i - pos) < 0.01 ? 'true' : undefined}>
                  <span>{mark}</span>
                  <b>{t(`length.${mark}`)}</b>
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
                <h2>{t('rest.closest', { length: spoken(minutes!) })}</h2>
                <ul>
                  {near.map((session, i) => (
                    <li key={session.id} style={{ '--i': i } as CSSProperties}>
                      <button type="button" className={online || downloads[session.id]?.file ? undefined : 'away'} onClick={() => pick(session)} aria-pressed={session === track}>
                        <span>{minutesOf(session.duration)}</span>
                        <b>{rulerName(session)}</b>
                        <small>{voiceOf(session)}</small>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              {track && <TrackBand track={track} begin={() => begin(track)} />}
            </>
          )}
        </div>
        <Stores />
      </section>

      {!timing && (
        <>
          {track && <About track={track} />}
          <article id={pillar} className="method pair" aria-labelledby="method-title">
            <div>
              <h2 id="method-title">{t(`pillar.${pillar}.name`)}</h2>
              <p className="lead">{t(`pillar.${pillar}.summary`)}</p>
              <p>
                {t(`pillar.${pillar}.how`)} {pillar === 'meditation' && <a href={to('/timer')} onClick={follow}>{t('rest.timer')}</a>}
              </p>
              <p className="small">{t(`pillar.${pillar}.footnote`)}</p>
            </div>
            <div>
              {!online && <p>{t('offline.now')}</p>}
              <Sessions tracks={own} play={begin} />
              {canDownload && online && own.some((s) => !downloads[s.id]) && (
                <button type="button" className="quiet all" onClick={() => own.filter((s) => !downloads[s.id]?.file).forEach(download)}>
                  {t('download.all')}
                </button>
              )}
            </div>
          </article>
        </>
      )}

      <footer className="foot">
        <p>{t('foot.about')}</p>
        <Stores />
        <p className="links">
          <a href="https://github.com/backmeupplz/yawn" target="_blank" rel="noreferrer">
            {t('foot.code')}
          </a>
          <a href={to('/credits')} onClick={follow}>{t('you.credits')}</a>
          <FeedbackButton />
        </p>
        {/* Plaintext counts visits by referring host, so this link keeps its referrer. */}
        <p className="sister">
          {rich('foot.sister', { plaintext: <a href={`https://getplaintext.org/${lang === 'en' ? '' : `${lang === 'es-MX' ? 'es' : lang.toLowerCase()}/`}`}>Plaintext</a> })}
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
          {track.short}
        </h2>
        <p>
          {track.hook}{' '}
          <small>{factsOf(track)}</small>
        </p>
      </div>
      <div className="go">
        <button type="button" className="start" onClick={begin} aria-label={t('session.play', { title: track.title })}>
          <Icon name="play" />
          {t(on && player.isPlaying ? 'rest.open' : player.resumeAt(track) ? 'rest.resume' : 'rest.start')}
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
          {t('rest.about')}
        </button>
        <FeedbackButton />
      </div>
    </>
  );
}

function TimerBand({ begin }: { begin: () => void }) {
  const { settings, status, isActive, open, updateSettings } = useTimer();
  const time = useTimerTime();
  const [typing, setTyping] = useState(false);
  const about = open ? 'timer.about_open' : settings.endBell ? 'timer.about_both' : 'timer.about_start';

  return (
    <>
      <div className="what">
        <h2 id="rest-title" tabIndex={-1} className={isActive ? 'clock' : undefined}>
          {isActive ? (open ? formatClock(time) : t('player.left', { time: formatClock(time) })) : open ? t('timer.open') : spoken(settings.minutes)}
        </h2>
        <p>{t(about)}</p>
        {!isActive &&
          (typing ? (
            <form
              className="lengths"
              onSubmit={(e) => {
                e.preventDefault();
                const asked = new FormData(e.currentTarget), minutes = Number(asked.get('h')) * 60 + Number(asked.get('m'));
                if (minutes) updateSettings({ minutes: clamp(minutes, 1, LONGEST), open: false });
                setTyping(false);
              }}
            >
              <label>
                <input name="h" type="number" inputMode="numeric" min={0} max={99} defaultValue={Math.floor(settings.minutes / 60)} onFocus={(e) => e.target.select()} /> {t('timer.hours')}
              </label>
              <label>
                <input name="m" type="number" inputMode="numeric" min={0} max={59} defaultValue={settings.minutes % 60} onFocus={(e) => e.target.select()} autoFocus /> {t('timer.minutes')}
              </label>
              <button className="quiet">{t('timer.set')}</button>
            </form>
          ) : (
            <div className="lengths">
              <button type="button" className="quiet" onClick={() => setTyping(true)}>
                {t('timer.custom')}
              </button>
              <button type="button" className="quiet" aria-pressed={open} onClick={() => updateSettings({ open: !open })}>
                {t('timer.open')}
              </button>
            </div>
          ))}
      </div>
      <div className="options">
        <h2>{t('timer.options')}</h2>
        <label>
          {t('timer.sound')}{' '}
          <select value={settings.ambient} onChange={(e) => updateSettings({ ambient: e.target.value as AmbientKey })}>
            {(['none', 'rain', 'ocean', 'hum'] as const).map((key) => (
              <option key={key} value={key}>
                {t(`timer.sound.${key}`)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('timer.bell_every')}{' '}
          <select
            value={settings.intervalBell ? settings.intervalMinutes : 0}
            onChange={(e) => {
              const every = Number(e.target.value);
              updateSettings(every ? { intervalBell: true, intervalMinutes: every } : { intervalBell: false });
            }}
          >
            <option value={0}>{t('timer.never')}</option>
            {BELLS.map((m) => (
              <option key={m} value={m}>
                {spoken(m)}
              </option>
            ))}
          </select>
        </label>
        {!open && (
          <label>
            {t('timer.closing_bell')}{' '}
            <select value={settings.endBell ? 1 : 0} onChange={(e) => updateSettings({ endBell: e.target.value === '1' })}>
              <option value={1}>{t('timer.on')}</option>
              <option value={0}>{t('timer.off')}</option>
            </select>
          </label>
        )}
      </div>
      <div className="go">
        <button type="button" className="start timer-start" onClick={() => begin()}>
          <Icon name="play" />
          {t(status === 'running' ? 'rest.open' : isActive ? 'rest.resume' : 'rest.start')}
        </button>
        <FeedbackButton />
      </div>
    </>
  );
}

function About({ track }: { track: Track }) {
  const { license } = track;
  const out = (href: string, name: string) => (
    <a href={href} target="_blank" rel="noreferrer">
      {name}
    </a>
  );
  return (
    <section id="about" className="about pair" aria-labelledby="about-title" tabIndex={-1}>
      <div>
        <h2 id="about-title">{t('session.about', { title: track.short })}</h2>
        <p className="lead">{track.description}</p>
        <p>{track.when}</p>
        <p className="links">
          <Heart track={track} words />
          <Save track={track} words />
        </p>
      </div>
      <div>
        {track.chapters.length > 0 && (
          <>
            <h3>{t('session.chapters')}</h3>
            <ol>
              {track.chapters.map((c) => (
                <li key={c.t}>
                  <span className="clock">{formatClock(c.t)}</span>
                  {c.label}
                </li>
              ))}
            </ol>
          </>
        )}
        {license ? (
          <>
            <h3>{t('session.recording')}</h3>
            <p>{rich('session.licensed', { name: track.voice, license: out(license.url, license.name), source: out(license.sourceUrl, license.sourceName) })}</p>
            {track.note && <p>{track.note}</p>}
          </>
        ) : (
          <p className="small">{t(track.pillar === 'hypnosis' ? 'session.written_hypnosis' : 'session.written_for_yawn', { name: track.voice })}</p>
        )}
        <p className="small">{t('session.not_medical')}</p>
      </div>
    </section>
  );
}
