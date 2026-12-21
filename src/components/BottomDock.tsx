import { LoaderCircle, Pause, Play, RotateCcw, RotateCw, Timer as TimerIcon, X } from 'lucide-react';
import { formatClock } from '../lib/format';
import { usePlayer } from '../state/PlayerContext';
import { useTimer } from '../state/TimerContext';
import type { View } from '../types';
import { PillarArt, artVariant } from './Art';

export function BottomDock({
  view,
  medTab,
  onOpenTimer,
}: {
  view: View;
  medTab: 'guided' | 'timer';
  onOpenTimer: () => void;
}) {
  const player = usePlayer();
  const timer = useTimer();

  const showTimerPill = timer.isActive && !(view === 'meditation' && medTab === 'timer');
  const showMini = !!player.track && !player.expanded;

  if (!showTimerPill && !showMini) return null;

  return (
    <div className={`bottom-dock ${player.expanded ? 'is-hidden' : ''}`}>
      {showTimerPill && (
        <div className="timer-pill" role="region" aria-label="Meditation timer">
          <button type="button" className="timer-pill-main" onClick={onOpenTimer}>
            <span className={`timer-pill-icon ${timer.status === 'running' ? 'is-running' : ''}`}>
              <TimerIcon size={16} />
            </span>
            <span className="timer-pill-text">
              <span className="timer-pill-label">{timer.status === 'running' ? 'Meditation timer' : 'Timer paused'}</span>
              <span className="timer-pill-time">{timer.displayTime}</span>
            </span>
          </button>
          <button
            type="button"
            className="timer-pill-btn"
            onClick={() => (timer.status === 'running' ? timer.pause() : timer.resume())}
            aria-label={timer.status === 'running' ? 'Pause timer' : 'Resume timer'}
          >
            {timer.status === 'running' ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
          </button>
        </div>
      )}

      {showMini && player.track && (
        <div className={`mini-player pillar-${player.track.pillar}`} role="region" aria-label="Audio player">
          <div className="mini-progress" aria-hidden="true">
            <span
              style={{
                width: `${Math.max(0, Math.min(100, (player.currentTime / (player.duration || player.track.duration || 1)) * 100))}%`,
              }}
            />
          </div>
          <button
            type="button"
            className="mini-main"
            onClick={player.open}
            aria-label={`Open player: ${player.track.title}`}
          >
            <span className="mini-art">
              <PillarArt pillar={player.track.pillar} variant={artVariant(player.track)} />
            </span>
            <span className="mini-text">
              <span className="mini-title">{player.track.title}</span>
              <span className="mini-sub">
                {player.isPlaying ? 'Playing' : player.completed ? 'Complete' : 'Paused'} · {formatClock(player.currentTime)} / {formatClock(player.duration || player.track.duration)}
              </span>
            </span>
          </button>
          <div className="mini-controls">
            <button
              type="button"
              className="mini-icon mini-skip"
              onClick={() => player.skip(-15)}
              aria-label="Back 15 seconds"
            >
              <RotateCcw size={18} />
            </button>
            <button
              type="button"
              className="mini-play"
              onClick={player.togglePlay}
              aria-label={player.isPlaying ? 'Pause' : player.completed ? 'Play again' : 'Play'}
            >
              {player.isLoading ? (
                <LoaderCircle size={20} className="spin" />
              ) : player.isPlaying ? (
                <Pause size={20} fill="currentColor" strokeWidth={0} />
              ) : (
                <Play size={20} fill="currentColor" strokeWidth={0} />
              )}
            </button>
            <button
              type="button"
              className="mini-icon mini-skip"
              onClick={() => player.skip(15)}
              aria-label="Forward 15 seconds"
            >
              <RotateCw size={18} />
            </button>
            <button type="button" className="mini-icon" onClick={player.close} aria-label="Close player">
              <X size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
