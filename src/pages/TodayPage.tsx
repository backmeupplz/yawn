import { ArrowRight, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { PillarArt } from '../components/Art';
import { FeaturedTrack } from '../components/TrackCards';
import { OPEN_TRACK_COUNT, pickDailyTrack } from '../data/catalog';
import { PILLARS, PILLAR_ORDER } from '../data/pillars';
import { formatMinutes } from '../lib/format';
import { computeStreak, minutesThisWeek } from '../lib/progress';
import { useProgress } from '../state/ProgressContext';
import type { View } from '../types';

const PILLAR_COUNTS: Record<string, string> = {
  nsdr: '2 recordings',
  meditation: '7 guided · timer',
  hypnosis: '5 sessions',
};

export function TodayPage({ navigate }: { navigate: (view: View) => void }) {
  const { history } = useProgress();
  const now = new Date();
  const daily = pickDailyTrack(now);
  const dateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(now);
  const weekMinutes = minutesThisWeek(history, now);
  const streak = computeStreak(history, now);

  return (
    <div className="page page--today">
      <header className="today-head">
        <div className="today-head-copy">
          <p className="eyebrow">{dateLabel}</p>
          <h1 className="display">
            How would you like to <em>rest</em>?
          </h1>
          <p className="lede">
            Three ways to downshift — non-sleep deep rest, meditation, and self-hypnosis. No account
            needed. Pick what fits the moment.
          </p>
        </div>
        <div className="today-stats" aria-label="Your practice this week">
          <div className="today-stat">
            <span className="today-stat-value">{formatMinutes(weekMinutes)}</span>
            <span className="today-stat-label">this week</span>
          </div>
          <span className="today-stat-rule" aria-hidden="true" />
          <div className="today-stat">
            <span className="today-stat-value">
              {streak} <small>{streak === 1 ? 'day' : 'days'}</small>
            </span>
            <span className="today-stat-label">current streak</span>
          </div>
        </div>
      </header>

      <FeaturedTrack track={daily.track} eyebrow={`Today’s pick · ${daily.reason}`} />

      <section className="today-pillars" aria-labelledby="pillars-heading">
        <div className="section-head">
          <div>
            <p className="eyebrow">Choose your doorway</p>
            <h2 id="pillars-heading" className="display-2">
              Three ways to <em>downshift</em>.
            </h2>
          </div>
          <p className="section-aside">
            Lying down, sitting still, or turning inward on a cue. Each has its own pace.
          </p>
        </div>

        <div className="pillar-grid">
          {PILLAR_ORDER.map((id, i) => {
            const p = PILLARS[id];
            return (
              <button
                key={id}
                type="button"
                className={`pillar-card pillar-${id}`}
                onClick={() => navigate(id)}
                aria-label={`Explore ${p.name}`}
              >
                <div className="pillar-card-art">
                  <PillarArt pillar={id} variant={[0, 2, 3][i]} />
                  <span className="pillar-card-count">{PILLAR_COUNTS[id]}</span>
                </div>
                <div className="pillar-card-body">
                  <span className="eyebrow">{p.kicker}</span>
                  <h3 className="pillar-card-title">{p.name}</h3>
                  <p className="pillar-card-text">{p.short}</p>
                  <span className="pillar-card-cta">
                    Explore {p.name} <ArrowRight size={16} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="open-note" aria-label="About our recordings">
        <span className="open-note-icon" aria-hidden="true">
          <ShieldCheck size={20} strokeWidth={1.9} />
        </span>
        <div className="open-note-copy">
          <h3>Human voices, openly licensed.</h3>
          <p>
            {OPEN_TRACK_COUNT} recordings in the library are real human readings released under CC0 or
            into the public domain, credited to their creators. The Spiegel-inspired hypnosis originals
            are narrated by an AI voice and labelled clearly.
          </p>
        </div>
        <button type="button" className="text-link open-note-link" onClick={() => navigate('credits')}>
          Credits &amp; licenses <ArrowUpRight size={15} />
        </button>
      </section>
    </div>
  );
}
