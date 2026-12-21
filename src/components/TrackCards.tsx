import { Clock3, Play, Sparkles, Waves } from 'lucide-react';
import { formatDurationLabel } from '../lib/format';
import { usePlayer } from '../state/PlayerContext';
import type { Track } from '../types';
import { PillarArt, artVariant } from './Art';

function VoiceBadge({ track }: { track: Track }) {
  if (track.source === 'yawn') {
    return (
      <span className="voice-badge voice-badge--ai" title="Original Yawn script, narrated by an AI voice">
        <Sparkles size={11} strokeWidth={2.2} />
        AI voice
      </span>
    );
  }
  const short = track.license?.short ?? 'Open';
  return (
    <span className="voice-badge" title={`Open recording · ${track.license?.name ?? ''}`}>
      <Waves size={11} strokeWidth={2.2} />
      {short}
    </span>
  );
}

export function TrackCard({
  track,
  variant,
  showBadge = true,
}: {
  track: Track;
  variant?: number;
  showBadge?: boolean;
}) {
  const { playTrack, track: activeTrack, isPlaying } = usePlayer();
  const isActive = activeTrack?.id === track.id && isPlaying;
  const artV = variant ?? artVariant(track);

  return (
    <article className={`track-card pillar-${track.pillar} ${isActive ? 'is-active' : ''}`}>
      <button
        type="button"
        className="track-card-hit"
        onClick={() => playTrack(track)}
        aria-label={`Play ${track.title}, ${formatDurationLabel(track.duration)}, narrated by ${track.narrator}`}
      >
        <div className="track-card-art">
          <PillarArt pillar={track.pillar} variant={artV} />
          <span className="track-card-tag">{track.tag}</span>
          {showBadge && (
            <span className="track-card-voice">
              <VoiceBadge track={track} />
            </span>
          )}
          <span className="track-card-play" aria-hidden="true">
            <Play size={20} fill="currentColor" strokeWidth={0} />
          </span>
        </div>
        <div className="track-card-body">
          <div className="track-card-meta">
            <Clock3 size={13} strokeWidth={2} />
            <span>{formatDurationLabel(track.duration)}</span>
            <span className="dot-sep" aria-hidden="true">·</span>
            <span className="track-card-narrator">{track.narrator}</span>
          </div>
          <h3 className="track-card-title">{track.title}</h3>
          <p className="track-card-hook">{track.hook}</p>
        </div>
      </button>
    </article>
  );
}

export function FeaturedTrack({
  track,
  variant,
  eyebrow = 'Featured',
}: {
  track: Track;
  variant?: number;
  eyebrow?: string;
}) {
  const { playTrack, track: activeTrack, isPlaying } = usePlayer();
  const active = activeTrack?.id === track.id;
  const playing = active && isPlaying;
  const artV = variant ?? artVariant(track);

  return (
    <section className={`featured pillar-${track.pillar} ${active ? 'is-active' : ''}`}>
      <div className="featured-art">
        <PillarArt pillar={track.pillar} variant={artV} />
        <span className="featured-eyebrow">
          <span className="featured-eyebrow-dot" />
          {eyebrow}
        </span>
        <span className="featured-art-badge">
          <VoiceBadge track={track} />
        </span>
      </div>
      <div className="featured-body">
        <div className="featured-tags">
          <span className="tag-pill">{track.tag}</span>
          <span className="meta-inline">
            <Clock3 size={13} strokeWidth={2} />
            {formatDurationLabel(track.duration)}
          </span>
          <span className="meta-inline">{track.narrator}</span>
        </div>
        <h2 className="featured-title">{track.title}</h2>
        <p className="featured-hook">{track.hook}</p>
        <p className="featured-desc">{track.description}</p>
        {track.when && (
          <p className="featured-when">
            <span>When</span> {track.when}
          </p>
        )}
        <div className="featured-actions">
          <button
            type="button"
            className="btn btn--accent btn--lg"
            onClick={() => playTrack(track)}
            aria-label={`${playing ? 'Open player for' : 'Start'} ${track.title}`}
          >
            {playing ? (
              <span className="eq-bars" aria-hidden="true"><i /><i /><i /></span>
            ) : (
              <Play size={18} fill="currentColor" strokeWidth={0} />
            )}
            {playing ? 'Now playing' : active ? 'Resume session' : 'Start session'}
          </button>
          {track.note && <span className="featured-note">{track.note}</span>}
        </div>
      </div>
    </section>
  );
}
