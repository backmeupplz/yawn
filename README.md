# Yawn — Deep rest, on demand

Live at **[useyawn.com](https://useyawn.com/)**.

A small, calm web app for three kinds of downshift:

1. **NSDR** — non-sleep deep rest / yoga nidra for lying down.
2. **Meditation** — guided human-voiced practices, plus an unguided timer with interval/closing bells and three loopable soundscapes.
3. **Hypnosis** — self-hypnosis in the tradition of Dr. David Spiegel (the eye-roll induction, floating, the divided screen, and a 3–2–1 return), aimed at focus, stress, and sleep.

The web app is a responsive, installable PWA. Android and iOS are intentionally left for later; the same codebase can be wrapped with Capacitor once the web version is settled.

## Quick start

```bash
npm install
npm run dev       # http://127.0.0.1:5173
npm run build     # typecheck + production build into dist/
npm run preview   # serve dist/ at http://127.0.0.1:4173
npm test          # unit tests (formatting, streaks, weekly totals)
```

No accounts, analytics, or third-party runtime requests. Theme, practice history, audio positions, and timer state live in `localStorage` only.

## What is in the app

- **Today** — time-of-day pick, three pillar doorways, weekly minutes and streak.
- **NSDR** — one full-length, creator-released yoga nidra recording, a "good to know" note, and the simple method.
- **Meditate** — 7 guided recordings plus an unguided timer:
  - presets 5–45 min and a 1–120 min stepper;
  - soundscapes: silence, synthesized rain, ocean, brown noise;
  - optional interval bell (5/10/15/20/30 min) and closing double bell;
  - pause/resume, +5 min, end early; timestamp-based so throttled tabs don't drift;
  - timer pill stays visible across the app when you navigate away;
  - starting a timer pauses guided audio, and starting guided audio pauses a running timer.
- **Hypnosis** — 4 original Spiegel-inspired sessions and 1 classic public-domain session, with clear labelling of AI narration.
- **Full player** — breathing orb, scrubber, ±15 s, chapter jumps (Yawn originals), resume position, completed state, media-session metadata, keyboard Escape/focus trap, sleep note.
- **You** — all-time minutes, current streak, sessions, weekly bar chart, recent sessions, light/dusk theme, reset flow, credits link.
- **Credits & licenses** — every recording with creator, source, license, and edits; fonts, icons, audio-synthesis notes, and health disclaimers.
- **PWA** — manifest, icons, maskable icon, Apple touch icon, offline app-shell service worker (precaches the hashed build assets), OG/Twitter metadata and a 1200×630 OG image, `robots.txt`, `sitemap.xml`.

## Recording sources and commercial-use audit

**All recordings in the app are CC0 1.0, public-domain dedications, or original Yawn recordings.** No fair-use exception, non-commercial license, or no-derivatives license is relied on. Human-voiced recordings are re-encoded to MP3, loudness-normalized to about −19 LUFS, and — for archive.org sources — stripped of leading/trailing dead air. Words and performances are unchanged. Machine-readable license/provenance data (including SHA-256 of each downloaded source) lives in `src/data/open-tracks.json` and is generated from `scripts/audio/open-sources.mjs`.

### Human-voiced, openly licensed (9 recordings)

| Pillar | Title | Narrator | License | Source |
| --- | --- | --- | --- | --- |
| NSDR | Yoga Nidra: Walk Through the Chakras (33 min) | Amy Carr Hilton | CC0 1.0 | [Internet Archive](https://archive.org/details/YogaNidra-WalkThruTheChakras) |
| Meditation | 3-Minute Reset (3 min) | Hello Doggo | CC0 1.0 | [Hello Doggo · The Garden](https://hellodoggo.ai/garden/) |
| Meditation | Mindfulness of the Breath (12 min) | Ven. Lozang Yonten | CC0 1.0 | [Internet Archive](https://archive.org/details/5MinuteMindfulnessMeditation-WithShortIntroAndConclusion) |
| Meditation | Loving Kindness (5 min) | Hello Doggo | CC0 1.0 | [Hello Doggo · The Garden](https://hellodoggo.ai/garden/) |
| Meditation | Sleep Meditation (5 min) | Hello Doggo | CC0 1.0 | [Hello Doggo · The Garden](https://hellodoggo.ai/garden/) |
| Meditation | Walking Meditation (4 min) | Hello Doggo | CC0 1.0 | [Hello Doggo · The Garden](https://hellodoggo.ai/garden/) |
| Meditation | Golden Light Qigong (7 min) | Hello Doggo | CC0 1.0 | [Hello Doggo · The Garden](https://hellodoggo.ai/garden/) |
| Meditation | Poem Meditation: Barter (7 min) | Hello Doggo (poem: Sara Teasdale, public domain) | CC0 1.0 | [Hello Doggo · The Garden](https://hellodoggo.ai/garden/) |
| Hypnosis | Hypnosis for Stress (18 min, 2009) | Rachael Towne | Public Domain Dedication | [Internet Archive](https://archive.org/details/HypnosisForStress18MinutesLong) |

Commercial-use checks:

- **Hello Doggo** — the Garden page and download README dedicate all six guided meditations (script, voice, recording, music) to CC0 1.0. Its component-rights file lists only Poetry Mountain's soundtrack as excluded; the meditation collection is not excluded. “Barter” by Sara Teasdale (Love Songs, 1917) is public domain in the US and life+70 countries (Teasdale died in 1933).
- **Ven. Lozang Yonten** — uploaded by Kunsang Yeshe Retreat Centre with CC0 1.0; no background music or third-party components.
- **Amy Carr Hilton** — creator-uploaded CC0 1.0 recording (uploader address on her own domain).
- **Rachael Towne** — creator-uploaded under the CC Public Domain Dedication; classic eye-fixation induction, not the Spiegel eye-roll method. Included as an openly licensed human-voiced hypnosis session, clearly distinguished in the UI from the Spiegel-inspired originals.
- **Removed for commercial safety:** Gordon Rosenberg's *Learn to Relax, Part 2* (Internet Archive, marked CC0) credits accompanying music by **Larry Reitz**, and no separate commercial license from the music rights-holder could be verified. It was left out of the app even though the item is labelled CC0. The app's earlier selection of CC BY-NC-SA / no-derivatives recordings (e.g. Free Mindfulness Project) and proprietary catalogs (Medito, Reveri, Huberman Lab) was likewise excluded.

### Yawn originals — Spiegel-inspired self-hypnosis (4 sessions, AI-narrated)

| Session | Length | Pillar tag | Voice |
| --- | --- | --- | --- |
| Clear Focus | 8 min | Focus | Brian · AI voice |
| The Two-Minute Reset | 2 min | Refresher | Brian · AI voice |
| Softening Stress | 10 min | Stress | Brian · AI voice |
| Nightfall | 15 min (sleep; no count-up) | Sleep | Brian · AI voice |

Every word was written for Yawn as an original script; structure and technique follow the public-domain self-hypnosis method Dr. David Spiegel described on the Huberman Lab podcast (eye-roll induction → float → split screen → cue → 3-2-1 return). **No openly licensed recording of Dr. Spiegel's own sessions or the Reveri app was found** — those are proprietary, and the Huberman Lab episode is copyrighted — so these sessions are original recordings in that tradition, not Spiegel or Reveri recordings, and are labelled "AI voice" everywhere they appear. Narration is generated with ElevenLabs under its Creator plan, whose terms permit commercial use. No text is copied from the podcast or from Spiegel's recordings; names are used only for factual reference and credit, with no implied endorsement.

Reference: [Dr. David Spiegel: Using Hypnosis to Enhance Mental & Physical Health & Performance](https://www.hubermanlab.com/episode/dr-david-spiegel-using-hypnosis-to-enhance-mental-and-physical-health-and-performance)

### Synthesized for Yawn

- Three looping ambient beds (D major add9, E major add9, C minor add9) under the guided hypnosis tracks.
- Timer ambiences: rain, ocean, brown noise.
- Singing-bowl single and double chimes.
- All cover art is original inline SVG.

No third-party samples, images, or music are used. Fonts (Instrument Serif, DM Sans) are SIL OFL 1.1; Lucide icons are ISC; app dependencies are MIT/ISC/BSD-style.

## Audio pipeline

```bash
npm run audio:synth   # beds, timer ambiences, bells -> scripts/audio/.cache/synth + public/audio
npm run audio:open    # fetch/normalize/encode the 9 open recordings -> public/audio/open + src/data/open-tracks.json
npm run audio:build   # ElevenLabs TTS for the 4 Yawn originals -> public/audio/guided + src/data/tracks.json
```

`audio:build` needs `ELEVENLABS_API_KEY`. On this Mac it is run through Plaintext's vault:

```bash
node ~/code/ops/bin/vault-exec.mjs --item 'ElevenLabs API key' --field password \
  --env ELEVENLABS_API_KEY -- node scripts/audio/build.mjs --skip-synth
```

- Scripts and metadata: `scripts/audio/scripts.mjs`; each TTS segment is cached by content hash, so editing one line only re-voices that line.
- Open sources: `scripts/audio/open-sources.mjs`; downloads are cached under `scripts/audio/.cache/open`.
- Synth engine: `scripts/audio/synth.mjs` (no dependencies; writes WAV, encodes with ffmpeg).
- Caches (`scripts/audio/.cache`, `scripts/audio/research`) are gitignored and safe to delete; `public/audio/` already contains the finished files (~115 MB).
- Source audio is 44.1 kHz stereo MP3 at 112–128 kbps. Guided tracks are mixed to roughly −18 to −19 LUFS; open recordings are two-pass loudnorm to −19 LUFS / −1.5 dBTP.

## Deployment

- **Domain:** [useyawn.com](https://useyawn.com/) (and `www` redirect), registered and DNS-managed at Cloudflare, proxied to hetzner-main (`148.251.0.158`).
- **Host:** Tugport project `yawn`, service `web` — built from this repo's `Dockerfile` (Node 24 build stage → pinned Caddy 2 Alpine serving `dist/`), auto-deploying on pushes to `main`.
- **Repos:** Forgejo `backmeupplz/yawn` (origin, CI in `.forgejo/workflows/ci.yml`) with a push mirror to public GitHub `backmeupplz/yawn`.
- **CI:** typecheck, unit tests, and production build on every push and PR.

## Architecture

```
src/
  App.tsx                 providers + hash routing between Today / NSDR / Meditate / Hypnosis / You / Credits
  pages/                  TodayPage, NsdrPage, MeditationPage, HypnosisPage, YouPage, CreditsPage
  components/             Art (generative SVG), Shell (sidebar/topbar/bottom nav), TrackCards,
                          PlayerOverlay, BottomDock (mini player + timer pill), TimerPanel, PillarBits, Logo
  state/                  ProgressContext (history), PlayerContext (audio element), TimerContext (timestamp timer)
  data/                   catalog.ts, pillars.ts, tracks.json (Yawn TTS), open-tracks.json (open recordings)
  hooks/                  useHashRoute, useStoredState, useTheme
  lib/                    format.ts, progress.ts (+ vitest tests)
  styles.css              design tokens, light/dark themes, layout, animations, reduced-motion rules
scripts/
  audio/                  scripts, synth, open + TTS build pipelines
  cf-domains.py           Cloudflare Registrar availability checker (token injected via vault-exec)
  e2e*.mjs, layout-check  headless Chrome QA scripts (dev only; macOS Chrome path)
  og.html, make-og.mjs    OG image generator
public/
  audio/                  guided (Yawn), open (CC0/PD), ambient, bells
  icons/, favicon.svg, manifest.webmanifest, sw.js, og.png, robots.txt, sitemap.xml
Dockerfile, Caddyfile     production image (Node build → Caddy static server)
.forgejo/workflows/ci.yml CI
```

- **Single audio element** created in `PlayerContext`, with a single shared `PlayerProvider`. Progress positions are stored per track and cleared when completed.
- **Timestamp-driven timer** (`endAt` epoch) so background tab throttling can't slow it; it survives tab navigation and reloads as paused at the correct remaining time.
- **Hash routing** (`#/nsdr`, `#/meditation`, …) works as a static site with no server rewrites.
- **PWA service worker** precaches the hashed JS/CSS/fonts from `index.html` at install time (ignoring `Vary: Origin` when matching), so an offline reload works after the first visit; `/audio/` is left to the browser HTTP cache (large range-request files).
- **Design system**: Instrument Serif + DM Sans (self-hosted via Fontsource), warm paper background, and three accents — clay for NSDR, moss for Meditation, iris for Hypnosis. Light and dusk themes.

## QA

```bash
npm run typecheck
npm test
node scripts/e2e.mjs           # guided player, completion logging, timer, mobile, dark theme (dev/preview server running)
node scripts/e2e-timer.mjs     # fake-clock timer completion + mobile dock geometry
node scripts/e2e-extra.mjs     # open recordings, resume, skip, theme persistence, back button
node scripts/layout-check.mjs  # 5 viewports × 6 pages, overflow + console errors
node scripts/pwa-check.mjs     # production build: SW, offline reload, assets, audio
node scripts/live-check.mjs    # https://useyawn.com through Cloudflare: pages, playback, SW/offline, www redirect, origins
```

The e2e scripts drive the locally installed headless Chrome via `playwright-core` with a throwaway profile and close it in `finally`.

## Known gaps / next steps

- No open Spiegel-style human recording exists; the four Yawn originals are AI-narrated placeholders until/unless a human voice (or a partner) records them. Scripts are in `scripts/audio/scripts.mjs`.
- The open NSDR library has one full-length traditional yoga nidra (33 min). Adding another CC0/PD NSDR-style recording with clear creator + music provenance would strengthen it; candidates without verifiable music clearance were left out.
- No native wrappers, accounts, sync, or push notifications yet.
- Self-hypnosis is a wellness practice, not medical care. See the in-app "Please read" section.

## License

App code and original Yawn scripts/audio are © Yawn. Open recordings remain under their respective CC0 / public-domain terms (credit given in-app). Fonts are SIL OFL 1.1; Lucide icons are ISC.
