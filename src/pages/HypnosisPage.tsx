import { PillarFootnote, PillarHeader } from '../components/PillarBits';
import { FeaturedTrack, TrackCard } from '../components/TrackCards';
import { tracksByPillar } from '../data/catalog';

export function HypnosisPage() {
  const tracks = tracksByPillar('hypnosis');
  const [featured, ...rest] = tracks;
  const originals = tracks.filter((track) => track.source === 'yawn').length;

  return (
    <div className="page page--pillar pillar-hypnosis">
      <PillarHeader pillar="hypnosis" />

      {featured && <FeaturedTrack track={featured} eyebrow="Featured: for focus" />}

      <section className="library-section" aria-labelledby="hypnosis-library">
        <div className="section-head">
          <h2 id="hypnosis-library" className="section-title">
            All hypnosis sessions
          </h2>
          <span className="section-count">{tracks.length} sessions</span>
        </div>
        <div className="track-list">
          {rest.map((track, i) => (
            <TrackCard key={track.id} track={track} index={i + 2} />
          ))}
        </div>
      </section>

      <p className="note-text">
        <strong>About these recordings.</strong> The {originals} Yawn self-hypnosis sessions are original scripts voiced
        by AI: George, Lily, and Serena. <em>Hypnosis for Stress</em> is a 2009 human recording released to the
        public domain by its creator. It uses a classic eye-fixation induction rather than the eye-roll method.
      </p>

      <PillarFootnote pillar="hypnosis" />
    </div>
  );
}
