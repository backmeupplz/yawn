import { ArrowLeft, ArrowUpRight, AudioLines, ShieldCheck } from 'lucide-react';
import { TRACKS } from '../data/catalog';
import { PILLARS } from '../data/pillars';
import { formatDurationLabel } from '../lib/format';
import type { View } from '../types';

const YawnTracks = TRACKS.filter((t) => t.source === 'yawn');
const OpenTracks = TRACKS.filter((t) => t.source === 'open');

export function CreditsPage({ navigate }: { navigate: (view: View) => void }) {
  return (
    <div className="page page--credits">
      <button type="button" className="back-link" onClick={() => navigate('you')}>
        <ArrowLeft size={16} /> Back to You
      </button>

      <header className="pillar-head">
        <p className="eyebrow">Credits &amp; licenses</p>
        <h1 className="display">
          Open voices, <em>honest credits</em>.
        </h1>
        <p className="lede">
          Yawn is built on recordings that are either openly licensed or original to this app. Here is
          exactly what you are listening to, who made it, and how it may be reused.
        </p>
      </header>

      <section className="credits-block" aria-labelledby="credits-open">
        <div className="credits-block-head">
          <span className="credits-icon" aria-hidden="true"><ShieldCheck size={20} /></span>
          <div>
            <h2 id="credits-open" className="display-2">
              Openly licensed recordings
            </h2>
            <p>
              {OpenTracks.length} human-voiced recordings, released under CC0 1.0 or into the public
              domain by their creators. Every one is free for commercial use — none uses a
              non-commercial, no-derivatives, or fair-use-only license. No attribution is legally
              required for CC0; we credit every creator anyway. Each file here was loudness-normalized,
              lightly trimmed of leading and trailing silence, and re-encoded as MP3 — the words and
              performances are unchanged.
            </p>
          </div>
        </div>

        <div className="credit-cards">
          {OpenTracks.map((track) => (
            <article key={track.id} className={`credit-card pillar-${track.pillar}`}>
              <div className="credit-card-top">
                <span className="tag-pill">{PILLARS[track.pillar].name}</span>
                <span className={`license-badge license-badge--${track.license?.short === 'PD' ? 'pd' : 'cc0'}`}>
                  {track.license?.name}
                </span>
              </div>
              <h3>{track.title}</h3>
              <p className="credit-card-by">
                {track.narrator} · {formatDurationLabel(track.duration)}
              </p>
              <p className="credit-card-desc">{track.hook}</p>
              <dl className="credit-facts">
                <div>
                  <dt>Author</dt>
                  <dd>{track.license?.author}</dd>
                </div>
                <div>
                  <dt>Source</dt>
                  <dd>
                    {track.license?.sourceName} —{' '}
                    <a href={track.license?.sourceUrl} target="_blank" rel="noreferrer">
                      original page <ArrowUpRight size={12} />
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>License</dt>
                  <dd>
                    <a href={track.license?.url} target="_blank" rel="noreferrer">
                      {track.license?.name} <ArrowUpRight size={12} />
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>Changes</dt>
                  <dd>{track.license?.modifications}</dd>
                </div>
              </dl>
              {track.note && <p className="credit-card-note">{track.note}</p>}
            </article>
          ))}
        </div>
      </section>

      <section className="credits-block" aria-labelledby="credits-yawn">
        <div className="credits-block-head">
          <span className="credits-icon credits-icon--iris" aria-hidden="true"><AudioLines size={20} /></span>
          <div>
            <h2 id="credits-yawn" className="display-2">
              Yawn originals — self-hypnosis
            </h2>
            <p>
              These {YawnTracks.length} sessions are original scripts written for Yawn in the
              self-hypnosis tradition popularized by Dr. David Spiegel at Stanford: the eye-roll
              induction, floating in a safe place, the divided screen, and a 3–2–1 return. They are
              narrated by an AI voice (ElevenLabs, voice “Brian”) under a Creator plan whose terms
              permit commercial use. No recording by Dr. Spiegel, Reveri, or Huberman Lab is used or
              implied.
            </p>
          </div>
        </div>

        <div className="credit-table" role="table" aria-label="Yawn original sessions">
          <div className="credit-table-row credit-table-head" role="row">
            <span role="columnheader">Session</span>
            <span role="columnheader">Length</span>
            <span role="columnheader">Voice</span>
            <span role="columnheader">Rights</span>
          </div>
          {YawnTracks.map((track) => (
            <div key={track.id} className="credit-table-row" role="row">
              <span role="cell" className="credit-table-title">
                {track.title}
              </span>
              <span role="cell">{formatDurationLabel(track.duration)}</span>
              <span role="cell">{track.narrator}</span>
              <span role="cell">Original script · Yawn</span>
            </div>
          ))}
        </div>
        <p className="credits-small">
          Reference:{' '}
          <a
            href="https://www.hubermanlab.com/episode/dr-david-spiegel-using-hypnosis-to-enhance-mental-and-physical-health-and-performance"
            target="_blank"
            rel="noreferrer"
          >
            Dr. David Spiegel: Using Hypnosis to Enhance Health &amp; Performance <ArrowUpRight size={12} />
          </a>
        </p>
      </section>

      <section className="credits-block" aria-labelledby="credits-craft">
        <div className="credits-block-head">
          <span className="credits-icon" aria-hidden="true"><ShieldCheck size={20} /></span>
          <div>
            <h2 id="credits-craft" className="display-2">
              Sound, type, and code
            </h2>
            <p>Everything that is not a recording is made from scratch or used under a permissive license.</p>
          </div>
        </div>
        <dl className="craft-list">
          <div>
            <dt>Ambient beds &amp; cover art</dt>
            <dd>Synthesized locally for Yawn and drawn as original SVG. No third-party samples or images.</dd>
          </div>
          <div>
            <dt>Timer ambiences &amp; bells</dt>
            <dd>Rain, ocean, brown noise, and singing-bowl chimes are synthesized locally for Yawn.</dd>
          </div>
          <div>
            <dt>Typography</dt>
            <dd>
              Instrument Serif and DM Sans, self-hosted via Fontsource under the{' '}
              <a href="https://openfontlicense.org" target="_blank" rel="noreferrer">
                SIL Open Font License 1.1 <ArrowUpRight size={12} />
              </a>
              .
            </dd>
          </div>
          <div>
            <dt>Icons</dt>
            <dd>
              Lucide, under the{' '}
              <a href="https://lucide.dev/license" target="_blank" rel="noreferrer">
                ISC License <ArrowUpRight size={12} />
              </a>
              .
            </dd>
          </div>
          <div>
            <dt>Your data</dt>
            <dd>Stored only in this browser’s local storage. No analytics, no accounts, no third-party requests at runtime.</dd>
          </div>
        </dl>
      </section>

      <section className="credits-disclaimer" aria-label="Important note">
        <h2>Please read</h2>
        <p>
          Yawn is a general wellbeing tool, not a medical device or a substitute for professional care.
          Do not listen to any recording while driving or operating machinery. Self-hypnosis is not
          recommended for people with psychosis or dissociative disorders without guidance from a
          qualified clinician. If you are struggling with your mental health, reach out to a licensed
          professional.
        </p>
        <p>
          Yawn is independent and not affiliated with, endorsed by, or sponsored by Dr. David Spiegel,
          Stanford University, Reveri Health, Huberman Lab, Hello Doggo, or any of the creators credited
          above. Names are used only for identification and credit.
        </p>
      </section>
    </div>
  );
}
