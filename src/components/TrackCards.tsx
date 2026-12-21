import { Play } from 'lucide-react';
import { formatDurationLabel } from '../lib/format';
import { usePlayer } from '../state/PlayerContext';
import type { Track } from '../types';
import { PillarArt, artVariant } from './Art';

export function FeaturedTrack({
  track,
  variant,
  eyebrow = 'Featured',
}: {
  track: Track;
  variant?: number;
  eyebrow?: string;
}) {
  const { playTrack, track: activeTrack, isPlaying, completed } = usePlayer();
  const active = activeTrack?.id === track.id;
  const playing = active && isPlaying;
  const artV = variant ?? artVariant(track);
  const label = playing ? 'Open player' : active && completed ? 'Play again' : active ? 'Resume' : 'Play';

  return (
    <section className={`featured pillar-${track.pillar} ${active ? 'is-active' : ''}`}>
      <div className="featured-art">
        <PillarArt pillar={track.pillar} variant={artV} />
      </div>
      <div className="featured-body">
        <p className="featured-kicker">{eyebrow}</p>
        <h2 className="featured-title">{track.title}</h2>
        <p className="featured-hook">{track.hook}</p>
        <p className="featured-desc">{track.description}</p>
        <div className="featured-actions">
          <button
            type="button"
            className="btn btn--accent btn--lg"
            onClick={() => playTrack(track)}
            aria-label={`Play ${track.title}`}
          >
            <Play size={15} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            {label} · {formatDurationLabel(track.duration)}
          </button>
          <span className="featured-meta">
            {track.narrator}
            {track.note ? ` · ${track.note}` : ''}
          </span>
        </div>
      </div>
    </section>
  );
}

export function TrackCard({
  track,
  index,
}: {
  track: Track;
  index?: number;
  /** Kept for callers from the old grid cards; rows no longer show a badge. */
  showBadge?: boolean;
}) {
  const { playTrack, track: activeTrack, isPlaying } = usePlayer();
  const isActive = activeTrack?.id === track.id;

  return (
    <button
      type="button"
      className={`track-card pillar-${track.pillar} ${isActive ? 'is-active' : ''}`}
      onClick={() => playTrack(track)}
      aria-label={`Play ${track.title}, ${formatDurationLabel(track.duration)}, ${track.narrator}`}
    >
      <span className="track-card-index" aria-hidden="true">
        {typeof index === 'number' ? String(index).padStart(2, '0') : ''}
      </span>
      <span className="track-card-main">
        <span className="track-card-title">
          {track.title}
          {isActive && isPlaying ? <span className="track-card-playing"> · playing</span> : null}
        </span>
        <span className="track-card-hook">{track.hook}</span>
        <span className="track-card-meta">
          {formatDurationLabel(track.duration)} · {track.narrator} · {track.tag}
        </span>
      </span>
      <span className="track-card-play" aria-hidden="true">
        <Play size={15} fill="currentColor" strokeWidth={0} />
      </span>
    </button>
  );
}
