import { PillarFootnote, PillarHeader, StepsRow } from '../components/PillarBits';
import { FeaturedTrack, TrackCard } from '../components/TrackCards';
import { tracksByPillar } from '../data/catalog';

export function NsdrPage() {
  const tracks = tracksByPillar('nsdr');
  const [featured, ...rest] = tracks;

  return (
    <div className="page page--pillar pillar-nsdr">
      <PillarHeader pillar="nsdr" />

      {featured && <FeaturedTrack track={featured} eyebrow="Start here · Full-length" />}

      {rest.length > 0 ? (
        <section className="library-section" aria-labelledby="nsdr-library">
          <div className="section-head">
            <div>
              <p className="eyebrow">The library</p>
              <h2 id="nsdr-library" className="display-2">
                Longer ways to <em>let go</em>.
              </h2>
            </div>
            <p className="section-aside">
              NSDR is the modern umbrella term; yoga nidra is its older, traditional name.
            </p>
          </div>
          <div className="track-grid track-grid--two">
            {rest.map((track) => (
              <TrackCard key={track.id} track={track} />
            ))}
            <aside className="info-tile pillar-nsdr">
              <span className="eyebrow">Good to know</span>
              <h3 className="display-2">
                You may fall asleep. <em>That’s okay.</em>
              </h3>
              <p>
                NSDR sits between waking and sleeping. Drifting happens, especially in a half-hour
                practice. When you notice, come back to the voice or the feeling of the body resting.
              </p>
              <p>
                Lie down, cover up if you can, and give yourself the whole length of the recording. There
                is nothing to get right.
              </p>
            </aside>
          </div>
        </section>
      ) : (
        <aside className="info-tile info-tile--wide nsdr-info" aria-label="Good to know about NSDR">
          <span className="eyebrow">Good to know</span>
          <h3 className="display-2">
            You may fall asleep. <em>That’s okay.</em>
          </h3>
          <p>
            NSDR sits between waking and sleeping. Drifting happens, especially in a half-hour practice.
            When you notice, come back to the voice or the feeling of the body resting.
          </p>
          <p>
            Lie down, cover up if you can, and give yourself the whole length of the recording. There is
            nothing to get right. We add new recordings slowly, and only when their creators have
            released them for anyone to use — including commercially.
          </p>
        </aside>
      )}

      <StepsRow pillar="nsdr" />
      <PillarFootnote pillar="nsdr" />
    </div>
  );
}
