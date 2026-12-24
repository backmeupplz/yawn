import { formatClock } from '../lib/format';
import { t } from '../lib/i18n';
import { usePlayer, usePlayerTime } from '../state/PlayerContext';
import { useTimer, useTimerTime } from '../state/TimerContext';
import { Icon } from './Icon';

/** What is playing, or the timer, while you are elsewhere in the app. */
export function Mini({ onOpen }: { onOpen: () => void }) {
  const { track, isPlaying, isLoading, togglePlay, close } = usePlayer();
  const played = usePlayerTime();
  const timer = useTimer();
  const left = useTimerTime();
  const running = track ? isPlaying || isLoading : timer.status === 'running';

  return (
    <div className="mini-player" role="region" aria-label={t(track ? 'player.label' : 'timer.label')}>
      <button type="button" className="mini-play" onClick={track ? togglePlay : running ? timer.pause : timer.resume} aria-label={t(running ? 'player.pause' : 'player.play')}>
        <Icon name={running ? 'pause' : 'play'} />
      </button>
      <button type="button" className="mini-main" onClick={onOpen} aria-label={t('player.open', { title: track ? track.title : t('nav.timer') })}>
        <b>{track ? track.short : t('nav.timer')}</b>
        <span className="clock">{track ? formatClock(Math.round(track.duration) - Math.floor(played)) : formatClock(left)}</span>
      </button>
      <button type="button" className="mini-icon" onClick={track ? close : timer.end} aria-label={t(track ? 'player.close' : 'timer.end')}>
        <Icon name="close" />
      </button>
    </div>
  );
}
