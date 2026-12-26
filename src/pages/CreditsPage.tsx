import type { ReactNode } from 'react';
import { BY_LENGTH } from '../data/catalog';
import { PILLARS } from '../data/pillars';
import { formatMinutes } from '../lib/format';
import { t } from '../lib/i18n';
import { minutesOf, voiceOf } from '../lib/tracks';

const ordered = PILLARS.flatMap((id) => BY_LENGTH.filter((s) => s.pillar === id));
const open = ordered.filter((s) => s.source === 'open');
const originals = ordered.filter((s) => s.source === 'yawn');

function Out({ href, children }: { href?: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export function CreditsPage() {
  return (
    <article className="credits">
      <header>
        <h1 tabIndex={-1}>{t('you.credits')}</h1>
        {/* Names, licenses and legal words: in English in every language. */}
        <p className="lead" lang="en" dir="ltr">
          Every recording here is either openly licensed, in the public domain, or original to Yawn. Below is who made it, how it may be reused, and what
          changed.
        </p>
      </header>

      <section lang="en" dir="ltr">
        <h2>{open.length} open recordings</h2>
        <div>
          <p>
            Human-voiced recordings released under CC0 1.0 or into the public domain by their creators. Every one is free for commercial use. None uses a
            non-commercial, no-derivatives, or fair-use-only license. No attribution is legally required for CC0; we credit every creator anyway. Words and
            performances are unchanged.
          </p>
          <ul>
            {open.map((track) => (
              <li key={track.id} className="credit-entry">
                <b>{track.title}</b>
                <span>
                  {track.license?.author}, {formatMinutes(minutesOf(track.duration))}. <Out href={track.license?.url}>{track.license?.name}</Out>, from{' '}
                  <Out href={track.license?.sourceUrl}>{track.license?.sourceName}</Out>. {track.license?.modifications} {track.note}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section lang="en" dir="ltr">
        <h2>{originals.length} original Yawn voiceovers</h2>
        <div>
          <p>
            Every word of these {originals.length} recordings was written for Yawn. The NSDR sessions are guided body-scan practices, and the meditations are
            simple breath, grounding, and awareness practices. The self-hypnosis sessions use the eye-roll induction, floating in a safe place, the divided
            screen, and a 3–2–1 return, following the self-hypnosis approach popularized by Dr. David Spiegel at Stanford. They are voiced by AI through ElevenLabs under a Creator plan whose terms permit commercial use:
            Renee, Rainbird and Charlotte (female), Theo and Rowan (male). No recording by Dr. Spiegel, Reveri, or Huberman Lab is used, and no text is copied from their
            materials.
          </p>
          <ul>
            {originals.map((track) => (
              <li key={track.id} className="credit-entry credit-entry--yawn">
                <b>{track.title}</b>
                <span>
                  {formatMinutes(minutesOf(track.duration))}. {t(`pillar.${track.pillar}.name`)}. {voiceOf(track)}.
                </span>
              </li>
            ))}
          </ul>
          <p>
            Reference:{' '}
            <Out href="https://www.hubermanlab.com/episode/dr-david-spiegel-using-hypnosis-to-enhance-mental-and-physical-health-and-performance">
              Dr. David Spiegel: Using Hypnosis to Enhance Health &amp; Performance
            </Out>
          </p>
        </div>
      </section>

      <section lang="en" dir="ltr">
        <h2>Sound, type, and picture</h2>
        <div>
          <p>
            <b>Ambient beds and timer sound.</b> Rain, ocean, brown noise, and singing-bowl chimes are synthesized locally for Yawn.
          </p>
          <p>
            <b>The bed.</b> The letters are drawn for Yawn. The sheet is a cloth simulation made for Yawn.
          </p>
          <p>
            <b>Typeface.</b> Yawn Sans, cut down from Mona Sans by GitHub. Self-hosted under the <Out href="https://openfontlicense.org">SIL Open Font License 1.1</Out>.
          </p>
          <p>
            <b>Your data.</b> Stored only in this browser or app. No accounts, no analytics. The recordings come from our own server, through Cloudflare.
          </p>
        </div>
      </section>

      <section lang="en" dir="ltr">
        <h2>Open source</h2>
        <div>
          <p>
            Yawn’s code is open source under the MIT License. The primary repository lives on <Out href="https://git.borodutch.com/backmeupplz/yawn">Forgejo</Out> and is
            mirrored to <Out href="https://github.com/backmeupplz/yawn">GitHub</Out>. The original Yawn scripts and voiceovers are released under CC BY 4.0, while the
            open recordings keep their CC0 or public-domain terms. Issues and pull requests are welcome.
          </p>
        </div>
      </section>

      <section lang="en" dir="ltr">
        <h2>Please read</h2>
        <div>
          <p>
            Yawn is a general wellbeing tool, not a medical device or a substitute for professional care. Do not listen to any recording while driving or
            operating machinery. Self-hypnosis is not recommended for people with psychosis or dissociative disorders without guidance from a qualified
            clinician. If you are struggling with your mental health, reach out to a licensed professional.
          </p>
          <p>
            Yawn is independent and not affiliated with, endorsed by, or sponsored by Dr. David Spiegel, Stanford University, Reveri Health, Huberman Lab, Hello
            Doggo, or any creator credited above. Names are used only for identification and credit.
          </p>
          <p className="links">
            <a href="/privacy.html">Privacy policy</a>
            <a href="/support.html">Support</a>
            <a href="mailto:support@borodutch.com">support@borodutch.com</a>
          </p>
        </div>
      </section>
    </article>
  );
}
