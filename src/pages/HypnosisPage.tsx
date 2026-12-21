import { Info } from 'lucide-react';
import { PillarFootnote, PillarHeader, StepsRow } from '../components/PillarBits';
import { FeaturedTrack, TrackCard } from '../components/TrackCards';
import { tracksByPillar } from '../data/catalog';

export function HypnosisPage() {
  const tracks = tracksByPillar('hypnosis');
  const [featured, ...rest] = tracks;

  return (
    <div className="page page--pillar pillar-hypnosis">
      <PillarHeader
        pillar="hypnosis"
        extra={
          <p className="pillar-badge-line">
            <span className="tag-pill tag-pill--iris">Spiegel-inspired</span>
            <span>Eye-roll induction · divided screen · a cue to keep</span>
          </p>
        }
      />

      {featured && <FeaturedTrack track={featured} eyebrow="Featured · For focus" />}

      <section className="library-section" aria-labelledby="hypnosis-library">
        <div className="section-head">
          <div>
            <p className="eyebrow">The sessions</p>
            <h2 id="hypnosis-library" className="display-2">
              Pick the <em>state</em> you need.
            </h2>
          </div>
          <p className="section-aside">
            Yawn’s sessions all start with the same door — the eye roll — then go where you need it.
          </p>
        </div>

        <div className="track-grid track-grid--two">
          {rest.map((track) => (
            <TrackCard key={track.id} track={track} />
          ))}
        </div>

        <div className="callout callout--iris">
          <span className="callout-icon" aria-hidden="true">
            <Info size={18} />
          </span>
          <p>
            <strong>About these recordings.</strong> The four Yawn sessions are original scripts in the
            self-hypnosis tradition popularized by Stanford’s Dr. David Spiegel, narrated by an AI voice
            (Brian). <em>Hypnosis for Stress</em> is a classic human-voiced session from 2009, released to
            the public domain by its creator — an eye-fixation induction rather than the eye-roll method.
          </p>
        </div>
      </section>

      <StepsRow pillar="hypnosis" heading="The method, step by step" />
      <PillarFootnote pillar="hypnosis" />
    </div>
  );
}
