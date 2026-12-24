import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { formatClock, spoken } from '../lib/format';
import { t } from '../lib/i18n';
import { minutesOf } from '../lib/tracks';
import { usePlayer, usePlayerTime } from '../state/PlayerContext';
import { useProgress } from '../state/ProgressContext';
import { useTimer, useTimerTime } from '../state/TimerContext';
import { Edges } from './Edges';
import { Feelings } from './Feelings';
import { Icon } from './Icon';
import { Heart, Save } from './Keep';

/** Lying down: a recording or the timer, with everything else out of the way. */
export function Player({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { track, isPlaying, isLoading, completed, error, togglePlay, seek, skip } = usePlayer();
  const time = usePlayerTime();
  const timer = useTimer();
  const left = useTimerTime();
  const [latest] = useProgress().history;
  const dialog = useRef<HTMLDialogElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const [idle, setIdle] = useState(false);

  const running = track ? isPlaying || isLoading : timer.status === 'running';
  const done = track ? completed : timer.status === 'finished';
  const toggle = track ? togglePlay : running ? timer.pause : timer.resume;
  const total = Math.round(track ? track.duration : timer.durationSec);
  const chapters = track?.chapters ?? [];
  const chapter = chapters.filter((c) => c.t <= time + 0.5).at(-1);

  useEffect(() => {
    const el = dialog.current;
    if (!open || !el) return;
    document.body.classList.add('lying');
    el.showModal();
    play.current?.focus({ preventScroll: true });
    return () => {
      document.body.classList.remove('lying');
      el.close();
    };
  }, [open]);

  // Hands off for a few seconds and the controls leave you alone with the sheet, also when you fell asleep to it.
  // A finger wakes them with its click, so the first tap on the empty sheet presses nothing.
  const resting = open && (done ? !!track?.sleep : running && !isLoading);
  const nap = useRef(0);
  const wake = useCallback(() => {
    clearTimeout(nap.current);
    setIdle(false);
    if (resting) nap.current = window.setTimeout(() => setIdle(true), 4500);
  }, [resting]);
  useEffect(() => {
    wake();
    window.addEventListener('keydown', wake);
    return () => {
      window.removeEventListener('keydown', wake);
      clearTimeout(nap.current);
    };
  }, [wake]);

  // On the window, because Safari gives a clicked button no focus.
  useEffect(() => {
    if (!open || done) return;
    const onKey = (e: KeyboardEvent) => {
      const at = e.target as HTMLElement;
      if (at.matches('input')) return;
      if (e.key === ' ' && !at.matches('button')) {
        e.preventDefault();
        toggle();
      } else if (track && e.key === 'ArrowLeft') skip(-15);
      else if (track && e.key === 'ArrowRight') skip(15);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, done, toggle, track, skip]);

  let title = track ? track.short : formatClock(left);
  let line = '';
  if (done) {
    title = t('done.title', { length: spoken(minutesOf(total)) });
    line = t(track?.sleep ? 'done.good_night' : latest?.feeling ? 'done.noted' : 'feel.ask');
  } else if (error) line = error;
  else if (isLoading) line = t('player.loading');
  else if (!track) line = t(running ? 'timer.running' : 'timer.paused');
  else if (track.sleep && time < 20) line = t('player.sleep_note');
  else line = chapter?.label ?? t('player.with', { name: track.voice });

  return (
    <dialog
      ref={dialog}
      className={`player ${idle ? 'idle' : ''}`}
      aria-labelledby="player-title"
      onClose={onClose}
      onClick={wake}
      onFocus={wake}
      onPointerMove={(e) => e.pointerType !== 'touch' && wake()}
    >
      <div className="corner">
        {track && !done && (
          <>
            <Heart track={track} />
            <Save track={track} />
          </>
        )}
        <button type="button" className="player-close" onClick={onClose} aria-label={t('player.close')}>
          <Icon name="down" />
        </button>
      </div>

      {!done && chapters.length > 0 && (
        <ol className="chapters" aria-label={t('session.chapters')}>
          {chapters.map((c) => (
            <li key={c.t}>
              <button type="button" className="chapter-btn" onClick={() => seek(c.t)} aria-current={c === chapter ? 'true' : undefined}>
                <span className="clock">{formatClock(c.t)}</span>
                {c.label}
              </button>
            </li>
          ))}
        </ol>
      )}

      <div className="deck">
        <div className="what">
          <h2 id="player-title" className={track || done ? 'player-title' : 'player-title timer-time clock'}>
            {title}
          </h2>
          <p role="status">{line}</p>
          {done && latest && <Feelings entry={latest} />}
        </div>

        {done ? (
          <div className="after">
            <button type="button" className="start" onClick={onClose}>
              {t('done.done')}
            </button>
            <button type="button" className="quiet" onClick={track ? togglePlay : timer.start}>
              {t('done.again')}
            </button>
          </div>
        ) : (
          <div className="keys" dir={track && 'ltr'}>
            {track ? (
              <button type="button" className="player-skip" onClick={() => skip(-15)} aria-label={t('player.back', { n: 15 })}>
                <Icon name="back" />
              </button>
            ) : (
              <button type="button" className="quiet" onClick={() => timer.end() || onClose()}>
                {t('timer.end')}
              </button>
            )}
            <button ref={play} type="button" className="player-play" onClick={toggle} aria-label={t(running ? 'player.pause' : 'player.play')}>
              <Icon name={running ? 'pause' : 'play'} />
            </button>
            {track ? (
              <button type="button" className="player-skip" onClick={() => skip(15)} aria-label={t('player.ahead', { n: 15 })}>
                <Icon name="ahead" />
              </button>
            ) : timer.open ? (
              <span className="quiet" />
            ) : (
              <button type="button" className="quiet" onClick={timer.addFive} aria-label={t('timer.add_five_label')}>
                {t('timer.add_five')}
              </button>
            )}
          </div>
        )}

        {track && !done && (
          <div className="player-times" dir="ltr">
            <input
              type="range"
              className="seek"
              min={0}
              max={total}
              step={1}
              value={Math.min(time, total)}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label={t('player.seek')}
              aria-valuetext={t('player.position', { time: formatClock(time), total: formatClock(total) })}
              style={{ '--at': `${(time / total) * 100}%` } as CSSProperties}
            />
            <span className="clock">{formatClock(time)}</span>
            <span className="clock" dir="auto">{t('player.left', { time: formatClock(total - Math.floor(time)) })}</span>
          </div>
        )}
      </div>
      <Edges />
    </dialog>
  );
}
