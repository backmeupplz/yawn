import { ArrowRight } from 'lucide-react';
import { FeedbackButton } from '../components/FeedbackButton';
import { FeaturedTrack } from '../components/TrackCards';
import { OPEN_TRACK_COUNT, TRACKS, pickDailyTrack } from '../data/catalog';
import { PILLARS, PILLAR_ORDER } from '../data/pillars';
import { formatMinutes } from '../lib/format';
import { computeStreak, minutesThisWeek } from '../lib/progress';
import { useProgress } from '../state/ProgressContext';
import type { View } from '../types';

const PILLAR_COUNTS: Record<string, string> = {
  nsdr: '3 recordings',
  meditation: '7 guided · timer',
  hypnosis: '5 sessions',
};

export function TodayPage({ navigate }: { navigate: (view: View) => void }) {
  const { history } = useProgress();
  const now = new Date();
  const daily = pickDailyTrack(now);
  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now);
  const weekMinutes = minutesThisWeek(history, now);
  const streak = computeStreak(history, now);
  const yawnOriginals = TRACKS.length - OPEN_TRACK_COUNT;

  return (
    <div className="page page--today">
      <header className="today-head">
        <div className="today-head-copy">
          <p className="today-date">{dateLabel}</p>
          <h1 className="display">Today</h1>
          <p className="lede">
            Guided rest, meditation, and self-hypnosis. Pick a practice and press play. No account, and
            everything is stored on this device.
          </p>
        </div>
        <div className="today-tools">
          <FeedbackButton />
          <p className="today-stats-line">
            {weekMinutes > 0 ? `${formatMinutes(weekMinutes)} this week` : 'No sessions yet'}
            {streak > 0 ? ` · ${streak}-day streak` : ''} ·{' '}
            <button type="button" className="inline-link" onClick={() => navigate('you')}>
              Your practice
            </button>
          </p>
        </div>
      </header>

      <FeaturedTrack track={daily.track} eyebrow={`Today’s pick: ${daily.reason.toLowerCase()}`} />

      <section className="pillars-section" aria-labelledby="practices-heading">
        <div className="section-head">
          <h2 id="practices-heading" className="section-title">
            Practices
          </h2>
        </div>
        <div className="pillar-list">
          {PILLAR_ORDER.map((id) => {
            const p = PILLARS[id];
            return (
              <button
                key={id}
                type="button"
                className={`pillar-row pillar-${id}`}
                onClick={() => navigate(id)}
                aria-label={`Open ${p.name}`}
              >
                <span className="pillar-swatch" aria-hidden="true" />
                <span className="pillar-row-name">{p.name}</span>
                <span className="pillar-row-desc">{p.short}</span>
                <span className="pillar-row-count">{PILLAR_COUNTS[id]}</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>

      <p className="page-note">
        {OPEN_TRACK_COUNT} human-voiced recordings are CC0 or public domain. {yawnOriginals} original Yawn
        voiceovers are voiced by AI and labelled. The app is open source (MIT):{' '}
        <a className="inline-link" href="https://github.com/backmeupplz/yawn" target="_blank" rel="noreferrer">
          code on GitHub
        </a>
        {' · '}
        <button type="button" className="inline-link" onClick={() => navigate('credits')}>
          Credits &amp; licenses
        </button>
      </p>
    </div>
  );
}
