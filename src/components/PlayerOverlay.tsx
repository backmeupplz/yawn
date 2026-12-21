import { useEffect, useRef } from 'react';
import { Check, LoaderCircle, Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react';
import { PILLARS } from '../data/pillars';
import { formatClock } from '../lib/format';
import { usePlayer } from '../state/PlayerContext';
import { PillarArt, artVariant } from './Art';
import { Wordmark } from './Logo';

export function PlayerOverlay() {
  const {
    track,
    expanded,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    completed,
    error,
    togglePlay,
    skip,
    seek,
    closeOverlay,
  } = usePlayer();
  const closeRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const open = expanded && !!track;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.classList.add('overlay-open');
    closeRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeOverlay();
        return;
      }
      if (event.key !== 'Tab') return;
      const root = overlayRef.current;
      if (!root) return;
      const focusables = Array.from(
        root.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      ).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('overlay-open');
      window.removeEventListener('keydown', onKeyDown);
      previous?.focus?.({ preventScroll: true });
    };
  }, [open, closeOverlay]);

  if (!expanded || !track) return null;

  const pillar = PILLARS[track.pillar];
  const total = duration || track.duration || 1;
  const pct = Math.max(0, Math.min(100, (currentTime / total) * 100));
  const remaining = Math.max(0, total - currentTime);
  const variant = artVariant(track);
  const chapters = track.chapters ?? [];
  let activeChapter = -1;
  chapters.forEach((c, i) => {
    if (currentTime + 0.75 >= c.t) activeChapter = i;
  });

  const onSeek = (value: number) => {
    if (Number.isFinite(value)) seek(value);
  };

  return (
    <div
      ref={overlayRef}
      className={`player-overlay pillar-${track.pillar}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Now playing: ${track.title}`}
    >
      <div className="player-backdrop" aria-hidden="true">
        <div className="player-backdrop-art">
          <PillarArt pillar={track.pillar} variant={variant} />
        </div>
        <div className="player-backdrop-shade" />
      </div>

      <header className="player-top">
        <div className="player-top-left">
          <Wordmark light onClick={closeOverlay} />
        </div>
        <span className="player-top-label">
          {track.pillar === 'hypnosis' ? 'Self-hypnosis' : pillar.kicker} · {formatClock(total)}
        </span>
        <button
          ref={closeRef}
          type="button"
          className="player-close"
          onClick={closeOverlay}
          aria-label="Close player"
        >
          <X size={20} />
        </button>
      </header>

      <div className="player-scroll">
        <div className="player-layout">
          <section className="player-stage" aria-label="Session artwork">
            <div className={`player-orb-wrap ${isPlaying ? 'is-playing' : ''}`}>
              <span className="player-orb-ring player-orb-ring--one" aria-hidden="true" />
              <span className="player-orb-ring player-orb-ring--two" aria-hidden="true" />
              <div className="player-orb">
                <PillarArt pillar={track.pillar} variant={variant} />
                <span className="player-orb-sheen" aria-hidden="true" />
              </div>
            </div>
            <div className="player-stage-caption">
              {completed ? (
                <span className="player-done">
                  <Check size={15} strokeWidth={2.6} /> Session complete
                </span>
              ) : (
                <>
                  <span className="player-state-dot" aria-hidden="true" />
                  {isPlaying ? 'Playing' : isLoading ? 'Loading' : currentTime > 1 ? 'Paused' : 'Ready'}
                  <span className="dot-sep">·</span>
                  {track.tag}
                </>
              )}
            </div>
          </section>

          <section className="player-panel">
            <div className="player-heading">
              <span className="eyebrow eyebrow--light">{pillar.kicker}</span>
              <h2 className="player-title">{track.title}</h2>
              <p className="player-hook">{track.hook}</p>
            </div>

            <div className="player-controls">
              <input
                type="range"
                className="seek"
                min={0}
                max={Math.max(1, total)}
                step={0.1}
                value={Math.min(currentTime, total)}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Seek"
                aria-valuetext={`${formatClock(currentTime)} of ${formatClock(total)}`}
                style={{ ['--seek' as string]: `${pct}%` }}
              />
              <div className="player-times">
                <span>{formatClock(currentTime)}</span>
                <span>-{formatClock(remaining)}</span>
              </div>

              <div className="player-buttons">
                <button
                  type="button"
                  className="player-skip"
                  onClick={() => skip(-15)}
                  aria-label="Back 15 seconds"
                >
                  <RotateCcw size={22} strokeWidth={1.8} />
                  <span>15</span>
                </button>
                <button
                  type="button"
                  className="player-play"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : completed ? 'Play again' : 'Play'}
                >
                  {isLoading ? (
                    <LoaderCircle size={30} className="spin" />
                  ) : isPlaying ? (
                    <Pause size={30} fill="currentColor" strokeWidth={0} />
                  ) : completed ? (
                    <RotateCcw size={27} strokeWidth={2} />
                  ) : (
                    <Play size={30} fill="currentColor" strokeWidth={0} className="play-nudge" />
                  )}
                </button>
                <button
                  type="button"
                  className="player-skip"
                  onClick={() => skip(15)}
                  aria-label="Forward 15 seconds"
                >
                  <RotateCw size={22} strokeWidth={1.8} />
                  <span>15</span>
                </button>
              </div>

              {error && (
                <p className="player-error" role="alert">
                  {error}
                </p>
              )}
              {track.sleep && !completed && (
                <p className="player-sleep-note">For sleep — let the screen dim. There is nothing to do at the end.</p>
              )}
            </div>

            <div className="player-extra">
              {chapters.length > 0 ? (
                <div className="player-chapters">
                  <h3 className="panel-label">In this session</h3>
                  <ol className="chapter-list">
                    {chapters.map((chapter, i) => (
                      <li key={`${chapter.t}-${chapter.label}`}>
                        <button
                          type="button"
                          className={`chapter-btn ${i === activeChapter ? 'is-current' : ''}`}
                          onClick={() => seek(chapter.t)}
                          aria-current={i === activeChapter ? 'true' : undefined}
                        >
                          <span className="chapter-index">{String(i + 1).padStart(2, '0')}</span>
                          <span className="chapter-label">{chapter.label}</span>
                          <span className="chapter-time">{formatClock(chapter.t)}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : (
                <div className="player-about">
                  <h3 className="panel-label">About this recording</h3>
                  <p>{track.description}</p>
                </div>
              )}

              <div className="player-credit">
                {chapters.length > 0 && <p className="player-desc-small">{track.description}</p>}
                {track.source === 'open' ? (
                  <p className="credit-line">
                    Narrated by {track.narrator}. {track.license?.name}.{' '}
                    <a href={track.license?.sourceUrl} target="_blank" rel="noreferrer">
                      Source ↗
                    </a>
                  </p>
                ) : (
                  <p className="credit-line">
                    A Yawn original in the Spiegel-inspired tradition, narrated by an AI voice ({track.voiceName}).
                  </p>
                )}
                {track.pillar === 'hypnosis' && (
                  <p className="credit-warning">
                    A wellness practice, not medical care. Don’t listen while driving or operating machinery.
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
