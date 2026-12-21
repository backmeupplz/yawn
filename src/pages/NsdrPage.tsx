import { PillarFootnote, PillarHeader } from '../components/PillarBits';
import { FeaturedTrack, TrackCard } from '../components/TrackCards';
import { tracksByPillar } from '../data/catalog';

export function NsdrPage() {
  const tracks = tracksByPillar('nsdr');
  const [featured, ...rest] = tracks;

  return (
    <div className="page page--pillar pillar-nsdr">
      <PillarHeader pillar="nsdr" />

      {featured && <FeaturedTrack track={featured} eyebrow="Start here" />}

      <section className="library-section" aria-labelledby="nsdr-library">
        <div className="section-head">
          <h2 id="nsdr-library" className="section-title">
            All NSDR sessions
          </h2>
          <span className="section-count">{tracks.length} sessions</span>
        </div>
        <div className="track-list">
          {rest.map((track, i) => (
            <TrackCard key={track.id} track={track} index={i + 2} />
          ))}
        </div>
      </section>

      <aside className="note">
        <h2>You may fall asleep. That’s okay.</h2>
        <p>
          NSDR sits between waking and sleeping. Drifting happens, especially in a 20- or 30-minute practice.
          When you notice, come back to the voice or to the feeling of the body resting.
        </p>
        <p>
          Lie down, cover up if you can, and give yourself the whole recording. There is nothing to get right.
        </p>
      </aside>

      <PillarFootnote pillar="nsdr" />
    </div>
  );
}
