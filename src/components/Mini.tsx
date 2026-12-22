import { formatClock } from '../lib/format';
import { usePlayer, usePlayerTime } from '../state/PlayerContext';
import { useTimer, useTimerTime } from '../state/TimerContext';
import { Icon } from './Icon';

/** What is playing, or the timer, while you are elsewhere in the app. */
export function Mini({ onOpen }: { onOpen: () => void }) {
  const { track, isPlaying, isLoading, duration, togglePlay, close } = usePlayer();
  const played = usePlayerTime();
  const timer = useTimer();
  const left = useTimerTime();
  const running = track ? isPlaying || isLoading : timer.status === 'running';

  return (
    <div className="mini-player" role="region" aria-label={track ? 'Audio player' : 'Meditation timer'}>
      <button type="button" className="mini-play" onClick={track ? togglePlay : running ? timer.pause : timer.resume} aria-label={running ? 'Pause' : 'Play'}>
        <Icon name={running ? 'pause' : 'play'} />
      </button>
      <button type="button" className="mini-main" onClick={onOpen} aria-label={track ? `Open player: ${track.title}` : 'Open timer'}>
        <b>{track ? track.shortTitle : 'Timer'}</b>
        <span className="clock">{track ? formatClock(Math.round(duration) - Math.floor(played)) : formatClock(left)}</span>
      </button>
      <button type="button" className="mini-icon" onClick={track ? close : timer.reset} aria-label={track ? 'Close player' : 'End timer'}>
        <Icon name="close" />
      </button>
    </div>
  );
}
