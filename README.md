# Yawn — Deep rest, on demand

Live at **[useyawn.com](https://useyawn.com/)**. Open-source code (MIT) on [Forgejo](https://git.borodutch.com/backmeupplz/yawn) and mirrored to [GitHub](https://github.com/backmeupplz/yawn).

A quiet web app (installable PWA) for three kinds of downshift:

1. **NSDR** — non-sleep deep rest for lying down.
2. **Meditation** — guided human-voiced practices plus an unguided timer.
3. **Hypnosis** — Spiegel-inspired self-hypnosis for focus, stress, and sleep.

## Quick start

```bash
npm install
npm run dev       # http://127.0.0.1:5173
npm run build     # typecheck + production build into dist/
npm run preview   # serve dist/ at http://127.0.0.1:4173
npm test          # unit tests
```

No accounts, analytics, or third-party runtime requests. Theme, practice history, audio positions, and timer state live in localStorage (or app-local storage) only.

## Design: deliberately not AI slop

The visual language is a flat, quiet utility: warm paper, near-black ink, one serif for titles (Instrument Serif, roman only), DM Sans for everything else, hairline rules, and three solid accent colours. Cover art is flat two-tone vector work. There are no gradients, glows, glass cards, decorative motion, pills, uppercase eyebrows, or coloured italic words in headlines.

This follows a checklist assembled from [Paralect's "Signs of AI slop in design"](https://www.paralect.com/blog/signs-of-ai-slop-in-design) (21 patterns) and [daily.dev's slop bench](https://daily.dev/blog/how-to-make-website-not-look-ai-generated/), and deliberately avoids these common ticks:

- coloured stripe on rounded cards, borders around every block, boxes inside boxes;
- coloured italic serif accent words and two fonts mixed inside a headline;
- all-caps eyebrow labels above headings and pill badges or dots that mean nothing;
- purple/blue gradients, gradient text, glow, neon, dark-mode grid lines, glassmorphism;
- the same corner radius and soft shadow on everything; rounded cards for every item;
- a row of big decorative stats, filler marketing copy, fake proof, emoji icons;
- decorative animation, heavy scroll/appear animations, pulsing orbs.

UI copy uses digits (3 min, 10-Minute Reset), short plain titles, and no secondary labels where the layout can explain itself. Motion is limited to functional hover/focus feedback and the loading spinner; `prefers-reduced-motion` is respected. Every page shows right away.

## What is in the web app

- **Today** — date, a time-of-day pick, a plain list of the three practices, weekly minutes / streak line, the **Send feedback…** button, and an open-source / licensing note.
- **NSDR** — 10-Minute Reset (featured), 20-Minute Deep Rest, and Amy Carr Hilton's 33-minute Yoga Nidra. Each row shows title, hook, duration, narrator, and label.
- **Meditate** — underline tabs for Guided and Timer:
  - 7 guided recordings, from 3-Minute Reset to Mindfulness of the Breath;
  - unguided timer with presets 5–45 min, stepper 1–120 min, silence / rain / ocean / brown noise, interval bell (5–30 min), closing double bell, pause/resume, +5 min, end early;
  - timestamp-based countdown, survives tab navigation and reloads as paused at the right time; a compact timer pill keeps it reachable elsewhere;
  - starting one pauses the other.
- **Hypnosis** — Clear Focus (featured), 2-Minute Reset, Softening Stress, Nightfall, and the public-domain classic Hypnosis for Stress. Plain-language disclosure of AI voices.
- **Full player** — flat cover, scrubber, ±15 s, chapter jumps for Yawn originals, resume position, completed state, Media Session metadata, Escape/focus trap, sleep note.
- **You** — compact practice totals, flat weekly chart, recent sessions, light/dark theme, feedback button, credits link, local history reset.
- **Credits & licenses** — 9 open recordings with creator/source/license/edits, 6 original Yawn voiceovers, sound/type/code credits, open-source links, health disclaimer, privacy & support links.
- **Feedback** — prominent **Send feedback…** button on Today and in You settings (plus the sidebar), matching the other Borodutch apps: opens a pre-filled email to `support@borodutch.com` with subject `Yawn feedback (<platform> <version>)` and App / System / Device / Language details. If no mail app opens, the same text is copied to the clipboard with a toast.
- **PWA** — manifest, icons, service worker precaching the hashed build (offline reload works after first visit), absolute canonical + OG/Twitter tags, 1200×630 flat OG image, `robots.txt`, `sitemap.xml`, `/privacy`, `/support`.
- **Static help pages** — `public/privacy.html`, `public/support.html` (served at `/privacy` and `/support` by Caddy).

## Voiceovers and recordings

All original Yawn voiceovers are made with the ElevenLabs Creator plan (commercial use permitted) using calm, contrasting voices instead of the earlier deep male "trailer" voice: **Serena** (gentle female — NSDR and 2-Minute Reset), **Lily** (velvety British female — Softening Stress), **George** (warm British male — Clear Focus and Nightfall). Every AI-voiced track is labelled in the UI.

### Original Yawn voiceovers (6, CC BY 4.0)

| Session | Pillar | Length | Voice | Script |
| --- | --- | --- | --- | --- |
| 10-Minute Reset | NSDR | 10 min | Serena · AI voice | original |
| 20-Minute Deep Rest | NSDR | 20 min | Serena · AI voice | original |
| Clear Focus | Hypnosis | 8 min | George · AI voice | original, Spiegel-inspired |
| 2-Minute Reset | Hypnosis | 2 min | Serena · AI voice | original, Spiegel-inspired |
| Softening Stress | Hypnosis | 10 min | Lily · AI voice | original, Spiegel-inspired |
| Nightfall | Hypnosis | 15 min | George · AI voice | original, sleep, no count-up |

Scripts live in `scripts/audio/scripts.mjs`. The hypnosis sessions follow the eye-roll induction / floating / divided-screen / 3-2-1 return structure popularized by Dr. David Spiegel; no text is copied from Spiegel, Reveri, or Huberman Lab, and no recording by them is used. Every Yawn original is labelled as an AI voice in the UI.

### Human-voiced open recordings (9, CC0 1.0 or public domain)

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

Commercial-use audit:

- Every open recording is CC0 1.0 or a public-domain dedication — free for commercial use. No fair-use-only, non-commercial, or no-derivatives material is included.
- **Removed for commercial safety:** Gordon Rosenberg's *Learn to Relax, Part 2* (marked CC0 on Internet Archive) credits accompanying music by **Larry Reitz**; no separate commercial clearance from the music rights-holder could be verified, so it is not shipped.
- **Hello Doggo:** its Garden page and download README dedicate all six guided meditations (script, voice, recording, music) to CC0 1.0; its component-rights file excludes only Poetry Mountain's soundtrack. “Barter” (Sara Teasdale, *Love Songs*, 1917) is public domain in the US and life+70 countries.
- **Ven. Lozang Yonten:** uploaded by Kunsang Yeshe Retreat Centre with CC0 1.0.
- **Amy Carr Hilton:** creator-uploaded CC0 1.0 recording.
- **Rachael Towne:** creator-uploaded under the CC Public Domain Dedication; classic eye-fixation induction, not the Spiegel eye-roll method.
- **Yawn originals:** original scripts and ElevenLabs Creator-plan narration; no third-party samples, music, or copied text.

Synthesized beds, rain, ocean, brown noise, and singing-bowl chimes are generated locally by `scripts/audio/synth.mjs` (no sample libraries). Cover art is original flat SVG.

## Licenses

- **Code:** MIT — see [LICENSE](LICENSE).
- **Original Yawn scripts, voiceovers, and synthesized sounds:** CC BY 4.0 — see [AUDIO-LICENSE.md](AUDIO-LICENSE.md).
- **Open recordings:** their own CC0 1.0 / public-domain terms (see Credits in the app).
- **Fonts / icons:** SIL OFL 1.1 (Instrument Serif, DM Sans) and ISC (Lucide).

## Deployment

- **Domain:** [useyawn.com](https://useyawn.com/) (registered at Cloudflare Registrar, auto-renew, WHOIS redaction; `www` 301s to apex). Cloudflare DNS is proxied to hetzner-main (`148.251.0.158`), SSL strict, Always Use HTTPS, TLS 1.2+.
- **Host:** Tugport project `yawn`, service `web` — Node 24 build stage → pinned Caddy 2 Alpine serving `dist/`, auto-deploying on every push to `main`.
- **Repos:** Forgejo `backmeupplz/yawn` (origin, public, Forgejo Actions CI) with a push mirror to public GitHub `backmeupplz/yawn`. `renovate` has write access.
- **CSP:** strict Content-Security-Policy set in `Caddyfile` (hashed inline theme script; self-only scripts/styles/media/fonts). It also stops Cloudflare's automatic Web Analytics beacon from being injected: the live site makes zero third-party requests.
- **Caddy:** `try_files` maps `/privacy` → `/privacy.html`, `/support` → `/support.html`; hashed `/assets/*` are immutable, `/audio/*` cached 7 days, HTML and `sw.js` `no-cache`.

## Architecture

```
src/
  App.tsx                 providers + hash routing (Today / NSDR / Meditate / Hypnosis / You / Credits)
  pages/                  Today, NSDR, Meditation, Hypnosis, You, Credits
  components/             Art (flat SVG covers), Shell, TrackCards (feature + rows), TimerPanel,
                          PlayerOverlay, BottomDock, FeedbackButton, PillarBits, Logo
  state/                  ProgressContext, PlayerContext (single Audio element), TimerContext (endAt timestamp)
  data/                   catalog.ts, pillars.ts, tracks.json (Yawn originals), open-tracks.json (open recordings)
  hooks/                  useHashRoute, useStoredState, useTheme
  lib/                    format.ts, progress.ts, feedback.ts (+ vitest tests)
  styles.css              flat design tokens, light/dark themes, responsive rules
scripts/
  audio/                  scripts.mjs, synth.mjs, build.mjs (ElevenLabs TTS), build-open.mjs, open-sources.mjs
  cf-domains.py           Cloudflare Registrar availability checker (token via vault-exec)
  e2e*.mjs, layout-check, pwa-check, live-check   headless Chrome QA (dev-only)
  og.html, make-og.mjs    OG image generator
public/
  audio/{guided,open,ambient,bells}
  icons/, favicon.svg, manifest.webmanifest, sw.js, og.png, robots.txt, sitemap.xml, privacy.html, support.html
Dockerfile, Caddyfile, .dockerignore, .forgejo/workflows/ci.yml
```

## Audio pipeline

```bash
npm run audio:synth   # beds, ambience, bells
npm run audio:open    # download/normalize/encode the 9 open recordings
npm run audio:build   # ElevenLabs TTS for the 6 Yawn originals
```

`audio:build` needs `ELEVENLABS_API_KEY`, injected on this Mac with:

```bash
node ~/code/ops/bin/vault-exec.mjs --item 'ElevenLabs API key' --field password \
  --env ELEVENLABS_API_KEY -- node scripts/audio/build.mjs --skip-synth
```

Output: 44.1 kHz stereo MP3 (112–128 kbps), around −18 to −19 LUFS, true peaks about −1.1 to −1.6 dBFS. TTS segments are cached by content hash.

## QA

```bash
npm run typecheck && npm test
node scripts/e2e.mjs           # player, completion logging, timer, mobile, dark theme
node scripts/e2e-timer.mjs     # fake-clock timer completion + mobile dock geometry
node scripts/e2e-extra.mjs     # open recording playback, resume, skip, theme persistence, back
node scripts/e2e-feedback.mjs  # feedback mailto + clipboard fallback (with stubbed opener/clipboard)
node scripts/layout-check.mjs  # 5 viewports × 6 pages, overflow + console errors
node scripts/pwa-check.mjs     # production build: SW offline reload, assets, audio, OG tags
node scripts/live-check.mjs    # https://useyawn.com through Cloudflare end-to-end
```

Never run the feedback test without its anchor-click stub: the scripts never fire real `mailto:` handlers.

## Known gaps

- The 4 Spiegel-inspired sessions are AI-voiced originals, not recordings by Dr. Spiegel. They can be re-recorded with a human voice later without changing the app.
- Web history and settings are per-browser; there is no account or sync between web and mobile.
- Self-hypnosis is a wellness practice, not medical care. See the in-app "Please read" section and `/support`.
