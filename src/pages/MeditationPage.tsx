import { ArrowRight, Headphones, Timer as TimerIcon } from 'lucide-react';
import { PillarHeader, StepsRow } from '../components/PillarBits';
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

      <div className="segmented" role="tablist" aria-label="Meditation mode">
        <button
          type="button"
          role="tab"
          id="med-tab-guided"
          aria-selected={tab === 'guided'}
          aria-controls="med-panel-guided"
          className={`segmented-btn ${tab === 'guided' ? 'is-active' : ''}`}
          onClick={() => onTabChange('guided')}
        >
          <Headphones size={17} />
          Guided
          <span className="segmented-count">{tracks.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="med-tab-timer"
          aria-selected={tab === 'timer'}
          aria-controls="med-panel-timer"
          className={`segmented-btn ${tab === 'timer' ? 'is-active' : ''}`}
          onClick={() => onTabChange('timer')}
        >
          <TimerIcon size={17} />
          Timer
          <span className="segmented-hint">unguided</span>
        </button>
      </div>

      {tab === 'guided' ? (
        <div
          className="med-panel"
          id="med-panel-guided"
          role="tabpanel"
          aria-labelledby="med-tab-guided"
        >
          {featured && <FeaturedTrack track={featured} eyebrow="Start here · Three minutes" />}

          <section className="library-section" aria-labelledby="med-library">
            <div className="section-head">
              <div>
                <p className="eyebrow">The library</p>
                <h2 id="med-library" className="display-2">
                  A practice for <em>this moment</em>.
                </h2>
              </div>
              <p className="section-aside">
                Every guided meditation here is a human voice, openly licensed. No subscription, no
                upsell.
              </p>
            </div>
            <div className="track-grid track-grid--three">
              {rest.map((track) => (
                <TrackCard key={track.id} track={track} />
              ))}
              <aside className="info-tile info-tile--timer pillar-meditation">
                <span className="eyebrow">No voice?</span>
                <h3 className="display-2">
                  Sit with a <em>timer</em>.
                </h3>
                <p>
                  Choose a length, add rain, ocean, or brown noise if you like, and let soft bells mark
                  the start, the intervals, and the end.
                </p>
                <button type="button" className="btn btn--accent" onClick={() => onTabChange('timer')}>
                  Open the timer <ArrowRight size={16} />
                </button>
              </aside>
            </div>
          </section>

          <StepsRow pillar="meditation" heading="Three ways to practice" />
        </div>
      ) : (
        <div
          className="med-panel"
          id="med-panel-timer"
          role="tabpanel"
          aria-labelledby="med-tab-timer"
        >
          <TimerPanel />
        </div>
      )}
    </div>
  );
}
