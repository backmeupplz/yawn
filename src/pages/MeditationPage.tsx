import { ArrowRight } from 'lucide-react';
import { PillarFootnote, PillarHeader } from '../components/PillarBits';
import { TimerPanel } from '../components/TimerPanel';
import { FeaturedTrack, TrackCard } from '../components/TrackCards';
import { tracksByPillar } from '../data/catalog';

export type MeditationTab = 'guided' | 'timer';

export function MeditationPage({
  tab,
  onTabChange,
}: {
  tab: MeditationTab;
  onTabChange: (tab: MeditationTab) => void;
}) {
  const tracks = tracksByPillar('meditation');
  const [featured, ...rest] = tracks;

  return (
    <div className="page page--pillar pillar-meditation">
      <PillarHeader pillar="meditation" />

      <div className="tabs" role="tablist" aria-label="Meditation mode">
        <button
          type="button"
          role="tab"
          id="med-tab-guided"
          aria-selected={tab === 'guided'}
          aria-controls="med-panel-guided"
          className={`tab ${tab === 'guided' ? 'is-active' : ''}`}
          onClick={() => onTabChange('guided')}
        >
          Guided <span className="tab-count">{tracks.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="med-tab-timer"
          aria-selected={tab === 'timer'}
          aria-controls="med-panel-timer"
          className={`tab ${tab === 'timer' ? 'is-active' : ''}`}
          onClick={() => onTabChange('timer')}
        >
          Timer
        </button>
      </div>

      {tab === 'guided' ? (
        <div className="med-panel" id="med-panel-guided" role="tabpanel" aria-labelledby="med-tab-guided">
          {featured && <FeaturedTrack track={featured} eyebrow="Start here" />}

          <section className="library-section" aria-labelledby="med-library">
            <div className="section-head">
              <h2 id="med-library" className="section-title">
                All guided sessions
              </h2>
              <span className="section-count">{tracks.length} sessions</span>
            </div>
            <div className="track-list">
              {rest.map((track, i) => (
                <TrackCard key={track.id} track={track} index={i + 2} />
              ))}
            </div>
            <div className="timer-callout">
              <div>
                <h3>Prefer silence?</h3>
                <p>Choose a length, add rain, ocean, or brown noise, and let soft bells mark the start and end.</p>
              </div>
              <button type="button" className="btn btn--ghost" onClick={() => onTabChange('timer')}>
                Open the timer <ArrowRight size={15} />
              </button>
            </div>
          </section>

          <PillarFootnote pillar="meditation" />
        </div>
      ) : (
        <div className="med-panel" id="med-panel-timer" role="tabpanel" aria-labelledby="med-tab-timer">
          <TimerPanel />
        </div>
      )}
    </div>
  );
}
