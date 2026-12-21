import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { TRACKS } from '../data/catalog';
import { PILLARS, PILLAR_ORDER } from '../data/pillars';
import { formatDurationLabel } from '../lib/format';
import type { View } from '../types';

const byPillarThenOrder = (a: (typeof TRACKS)[number], b: (typeof TRACKS)[number]) =>
  PILLAR_ORDER.indexOf(a.pillar) - PILLAR_ORDER.indexOf(b.pillar) || a.order - b.order;

const YawnTracks = TRACKS.filter((t) => t.source === 'yawn').sort(byPillarThenOrder);
const OpenTracks = TRACKS.filter((t) => t.source === 'open').sort(byPillarThenOrder);

export function CreditsPage({ navigate }: { navigate: (view: View) => void }) {
  return (
    <div className="page page--credits">
      <button type="button" className="back-link" onClick={() => navigate('you')}>
        <ArrowLeft size={15} /> Back to You
      </button>

      <header className="page-head">
        <h1 className="display">Credits &amp; licenses</h1>
        <p className="lede">
          Every recording here is either openly licensed, in the public domain, or original to Yawn. Below is
          who made it, how it may be reused, and what changed.
        </p>
      </header>

      <section className="credits-block" aria-labelledby="credits-open">
        <div className="block-head">
          <h2 id="credits-open" className="section-title">
            Open recordings
          </h2>
          <span className="section-count">{OpenTracks.length} recordings</span>
        </div>
        <p className="credits-intro">
          Human-voiced recordings released under CC0 1.0 or into the public domain by their creators. Every
          one is free for commercial use. None uses a non-commercial, no-derivatives, or fair-use-only license.
          No attribution is legally required for CC0; we credit every creator anyway. Each file was
          loudness-normalized, trimmed of leading and trailing silence, and re-encoded as MP3. Words and
          performances are unchanged.
        </p>

        <div className="credit-list">
          {OpenTracks.map((track) => (
            <article key={track.id} className={`credit-entry pillar-${track.pillar}`}>
              <div className="credit-entry-head">
                <h3>{track.title}</h3>
                <span className="credit-license">{track.license?.name}</span>
              </div>
              <p className="credit-by">
                {track.narrator} · {formatDurationLabel(track.duration)} · {PILLARS[track.pillar].name} ·{' '}
                {track.license?.author}
              </p>
              <p className="credit-desc">{track.hook}</p>
              <p className="credit-facts">
                <a href={track.license?.sourceUrl} target="_blank" rel="noreferrer">
                  {track.license?.sourceName} <ArrowUpRight size={12} />
                </a>
                {' · '}
                <a href={track.license?.url} target="_blank" rel="noreferrer">
                  {track.license?.name} <ArrowUpRight size={12} />
                </a>
                {' · '}
                {track.license?.modifications}
              </p>
              {track.note && <p className="credit-entry-note">{track.note}</p>}
            </article>
          ))}
        </div>
      </section>

      <section className="credits-block" aria-labelledby="credits-yawn">
        <div className="block-head">
          <h2 id="credits-yawn" className="section-title">
            Original Yawn voiceovers
          </h2>
          <span className="section-count">{YawnTracks.length} recordings</span>
        </div>
        <p className="credits-intro">
          Every word of these {YawnTracks.length} recordings was written for Yawn. The 2 NSDR sessions are
          guided body-scan practices; the 4 self-hypnosis sessions use the eye-roll induction, floating in a
          safe place, the divided screen, and a 3–2–1 return, following the self-hypnosis approach
          popularized by Dr. David Spiegel at Stanford. They are voiced by AI through ElevenLabs under a
          Creator plan whose terms permit commercial use: Serena and Lily (female) and George (male). No
          recording by Dr. Spiegel, Reveri, or Huberman Lab is used, and no text is copied from their
          materials.
        </p>

        <div className="credit-table" role="table" aria-label="Original Yawn recordings">
          <div className="credit-table-row credit-table-head" role="row">
            <span role="columnheader">Session</span>
            <span role="columnheader">Length</span>
            <span role="columnheader">Category</span>
            <span role="columnheader">Voice</span>
          </div>
          {YawnTracks.map((track) => (
            <div key={track.id} className="credit-table-row" role="row">
              <span role="cell" className="credit-table-title">{track.title}</span>
              <span role="cell">{formatDurationLabel(track.duration)}</span>
              <span role="cell">{PILLARS[track.pillar].name}</span>
              <span role="cell">{track.narrator}</span>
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
        <div className="block-head">
          <h2 id="credits-craft" className="section-title">
            Sound, type, and code
          </h2>
        </div>
        <dl className="craft-list">
          <div>
            <dt>Cover art</dt>
            <dd>Original flat vector drawings made for Yawn. No third-party images or samples.</dd>
          </div>
          <div>
            <dt>Ambient beds &amp; timer sound</dt>
            <dd>Beds, rain, ocean, brown noise, and singing-bowl chimes are synthesized locally for Yawn.</dd>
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
            <dd>Stored only in this browser or app’s local storage. No accounts, no analytics, no third-party requests.</dd>
          </div>
        </dl>
      </section>

      <section className="credits-block" aria-labelledby="credits-source">
        <div className="block-head">
          <h2 id="credits-source" className="section-title">
            Open source
          </h2>
          <span className="section-count">MIT</span>
        </div>
        <p className="credits-intro">
          Yawn’s code is open source under the MIT License. The primary repository lives on{' '}
          <a href="https://git.borodutch.com/backmeupplz/yawn" target="_blank" rel="noreferrer">
            Forgejo <ArrowUpRight size={12} />
          </a>{' '}
          and is mirrored to{' '}
          <a href="https://github.com/backmeupplz/yawn" target="_blank" rel="noreferrer">
            GitHub <ArrowUpRight size={12} />
          </a>
          . The original Yawn scripts and voiceovers are released under CC BY 4.0, while the open recordings
          keep their CC0 or public-domain terms. Issues and pull requests are welcome.
        </p>
      </section>

      <section className="credits-disclaimer" aria-label="Important note">
        <h2>Please read</h2>
        <p>
          Yawn is a general wellbeing tool, not a medical device or a substitute for professional care. Do not
          listen to any recording while driving or operating machinery. Self-hypnosis is not recommended for
          people with psychosis or dissociative disorders without guidance from a qualified clinician. If you
          are struggling with your mental health, reach out to a licensed professional.
        </p>
        <p>
          Yawn is independent and not affiliated with, endorsed by, or sponsored by Dr. David Spiegel, Stanford
          University, Reveri Health, Huberman Lab, Hello Doggo, or any creator credited above. Names are used
          only for identification and credit.
        </p>
      </section>

      <p className="credits-small">
        <a href="/privacy.html">Privacy policy</a> · <a href="/support.html">Support</a> ·{' '}
        <a href="mailto:support@borodutch.com">support@borodutch.com</a>
      </p>
    </div>
  );
}
