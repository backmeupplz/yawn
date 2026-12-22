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
- **NSDR** — 10-Minute Reset (featured), 4-Minute Body Scan, 9-Minute Reset, 20-Minute Deep Rest, 25-Minute Deep Rest, 30-Minute Deep Rest, and Amy Carr Hilton's 33-minute Yoga Nidra. Each row shows title, hook, duration, narrator, and label.
- **Meditate** — underline tabs for Guided and Timer:
  - 12 guided recordings: five Yawn originals (1-Minute Pause, 3-Minute Breathing Space, 5-Minute Grounding, 7-Minute Unwind, 12-Minute Open Awareness) and seven human-voiced CC0 recordings;
  - unguided timer with presets 5–45 min, stepper 1–120 min, silence / rain / ocean / brown noise, interval bell (5–30 min), closing double bell, pause/resume, +5 min, end early;
  - timestamp-based countdown, survives tab navigation and reloads as paused at the right time; a compact timer pill keeps it reachable elsewhere;
  - starting one pauses the other.
- **Hypnosis** — Clear Focus (featured), 2-Minute Reset, 6-Minute Reset, Softening Stress, Nightfall, and the public-domain classic Hypnosis for Stress. Plain-language disclosure of AI voices.
- **Full player** — flat cover, scrubber, ±15 s, chapter jumps for Yawn originals, resume position, completed state, Media Session metadata, Escape/focus trap, sleep note.
- **You** — compact practice totals, flat weekly chart, recent sessions, light/dark theme, feedback button, credits link, local history reset.
- **Credits & licenses** — 9 open recordings with creator/source/license/edits, 16 original Yawn voiceovers, sound/type/code credits, open-source links, health disclaimer, privacy & support links. Every length from 1 to 10 minutes, plus 12, 15, 20, 25, and 30 minutes, is represented across the three practices.
- **Feedback** — prominent **Send feedback…** button on Today and in You settings (plus the sidebar), matching the other Borodutch apps: opens a pre-filled email to `support@borodutch.com` with subject `Yawn feedback (<platform> <version>)` and App / System / Device / Language details. If no mail app opens, the same text is copied to the clipboard with a toast.
- **PWA** — manifest, icons, service worker precaching the hashed build (offline reload works after first visit), absolute canonical + OG/Twitter tags, 1200×630 flat OG image, `robots.txt`, `sitemap.xml`, `/privacy`, `/support`.
- **Static help pages** — `public/privacy.html`, `public/support.html` (served at `/privacy` and `/support` by Caddy).

## Native apps (iOS and Android)

The same web app ships as universal native apps through Capacitor 9. Every recording, sound, font, and page is bundled inside the app, so both apps work fully offline. App ID: `com.borodutch.yawn`; 1.1.0 (build 2, Android versionCode 2) is live on Google Play and waiting for review on the App Store (released automatically once approved).

- **iOS** (`ios/App`, SwiftUI + WKWebView, iOS 16+): `TARGETED_DEVICE_FAMILY = "1,2"` (iPhone + iPad), all orientations, iPhone Duo compatible; `UIBackgroundModes: audio` plus `AVAudioSession(.playback)` set at launch so tracks play with the screen off; `PrivacyInfo.xcprivacy` declares no tracking and no collection; `ITSAppUsesNonExemptEncryption = false`. The layout was checked on iPhone 17 Pro, iPhone 17 Pro Max (6.9"), iPhone Duo (short 466×678 viewport), and iPad Pro 13.
- **Android** (`android/`, Capacitor BridgeActivity, minSdk 26 / targetSdk 37): phone, 7" and 10" tablets, and foldables (inner and cover displays); no orientation lock; `configChanges` keeps state across rotation and folding. `PlaybackService` is a `mediaPlayback` foreground service with a quiet ongoing notification and partial wake lock, started/stopped from the player so audio keeps playing with the screen off; `POST_NOTIFICATIONS` is requested on first playback (playback starts even if declined). `allowBackup="false"` and `data_extraction_rules.xml` keep localStorage on the device only. Checked on `rc-phone` (1080×2160), `rc-7in` (1200×1920), `rc-tablet` (2560×1600, rotated 1600×2560), and `rc-fold` (2208×1840 inner display).
- **Shared native glue** (`src/lib/native.ts`, `src/lib/playback.ts`): fills `window.__YAWN_NATIVE__` from `@capacitor/device` + `@capacitor/app` so feedback emails carry `Yawn iPhone/iPad/Android 1.0.0 (1)`, OS version, model, and language; `Send feedback…` opens the installed mail app through `mailto:` and falls back to Capacitor's native clipboard + toast when no mail app handles it. The web service worker is skipped in the native WebView. Safe-area CSS (`env(safe-area-inset-*)`) keeps fixed bars clear of notches, the Duo status pill, and gesture bars.
- **Icons and splash**: generated from original SVG by `node scripts/make-icons.mjs` (`assets/` + `public/icons/`), then `npx capacitor-assets generate --ios --android --assetPath assets`.

Build and run:

```bash
npm run build && npx cap sync
# iOS simulator (debug)
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -destination 'platform=iOS Simulator,name=Yawn iPhone 17 Pro' build
# iOS release IPA (cloud-signed with the ASC API key; add nothing after --no-upload to upload once the app record exists)
bash ios/release.sh 1.1.0 2 --no-upload      # -> ios/build/export/App.ipa
# Android debug + signed release bundle (upload key in android/keystore.properties, vault "Yawn: Android upload keystore")
cd android && ./gradlew assembleDebug bundleRelease
```

Store assets live in the repo in the shared Borodutch layout (`~/code/absplus/.github/scripts/listings.py` reads them):

- `appstore/listing.md`, `appstore/screenshots/en-US/*.png` (6.9" iPhone 1320×2868), `appstore/screenshots/en-US/ipad-13/*.png` (13" iPad 2064×2752)
- `fastlane/metadata/android/en-US/{title,short_description,full_description}.txt`, `changelogs/1.txt`, and `images/{featureGraphic.png (1024×500), icon.png (512), phoneScreenshots (1080×2160), sevenInchScreenshots (1200×1920), tenInchScreenshots (1600×2560)}`

**Store status:** App Store app ID `6850418415`, bundle ID `com.borodutch.yawn`; Google Play package `com.borodutch.yawn` (app id `4972029984072383783`), live at https://play.google.com/store/apps/details?id=com.borodutch.yawn. The Play publisher service account `github-play@absplus-510417` now has Admin access to the app. App Store submission 1.1.0 (build 2) is waiting for review (1.0.0 was replaced before review; released automatically once approved); China mainland is excluded from App Store availability because the China-specific security-assessment and AIGC-service declarations are not needed for a free, non-AIGC-service wellness app distributed there. Google Play 1.1.0 (versionCode 2) is live with the 10 new sessions and updated listing; 1.0.0 (versionCode 1) was the first release.

## Voiceovers and recordings

All original Yawn voiceovers are made with the ElevenLabs Creator plan (commercial use permitted) using calm, contrasting voices instead of the earlier deep male "trailer" voice: **Serena** (gentle female — NSDR, meditation, and resets), **Lily** (velvety British female — grounding, open awareness, and softening stress), **George** (warm British male — pauses, unwinding, focus, sleep, and the 30-minute rest). Every AI-voiced track is labelled in the UI.

### Original Yawn voiceovers (16, CC BY 4.0)

The ladder covers **every integer length from 1 to 10 minutes**, plus **12, 15, 20, 25 and 30 minutes**:

| Session | Pillar | Length | Voice | Script |
| --- | --- | --- | --- | --- |
| 1-Minute Pause | Meditation | 1 min | George · AI voice | original |
| 2-Minute Reset | Hypnosis | 2 min | Serena · AI voice | original, Spiegel-inspired |
| 3-Minute Breathing Space | Meditation | 3 min | Serena · AI voice | original |
| 4-Minute Body Scan | NSDR | 4 min | Serena · AI voice | original |
| 5-Minute Grounding | Meditation | 5 min | Lily · AI voice | original |
| 6-Minute Reset | Hypnosis | 6 min | Serena · AI voice | original, Spiegel-inspired |
| 7-Minute Unwind | Meditation | 7 min | George · AI voice | original |
| Clear Focus | Hypnosis | 8 min | George · AI voice | original, Spiegel-inspired |
| 9-Minute Reset | NSDR | 9 min | Serena · AI voice | original |
| 10-Minute Reset | NSDR | 10 min | Serena · AI voice | original |
| Softening Stress | Hypnosis | 10 min | Lily · AI voice | original, Spiegel-inspired |
| 12-Minute Open Awareness | Meditation | 12 min | Lily · AI voice | original |
| Nightfall | Hypnosis | 15 min | George · AI voice | original, sleep, no count-up |
| 20-Minute Deep Rest | NSDR | 20 min | Serena · AI voice | original |
| 25-Minute Deep Rest | NSDR | 25 min | Serena · AI voice | original |
| 30-Minute Deep Rest | NSDR | 30 min | George · AI voice | original |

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

Background-noise treatment:

- Human recordings with audible room tone/hiss — Amy Carr Hilton, Ven. Lozang Yonten and Rachael Towne — are denoised with RNNoise (`arnndn` with the `somnolent-hogwash` model, mix 1.0) before loudness normalization; their `modifications` field in Credits says so.
- The six Hello Doggo recordings are clean digital studio masters with silent gaps (no noise floor to remove), so they are left untouched; the open-license terms are unchanged.
- RNNoise model: `sh.rnnn` from [GregorR/rnnoise-models](https://github.com/GregorR/rnnoise-models) (BSD-3-Clause), downloaded on demand by `build-open.mjs` and cached under `scripts/audio/.cache/rnnoise/`.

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
  make-icons.mjs          flat web/native icons + splash screens (assets/)
  feature-graphic.html, finish-play-listing.mjs   Play feature graphic + listing icon
  android_check.mjs       Android emulator QA via CDP + adb (foreground service, notification, background audio, feedback, clipboard)
  android-store-shots.mjs Android Play screenshots at native emulator sizes
  ios-store-shots.sh      App Store screenshots via XCUITest on 6.9" iPhone + 13" iPad
public/
  audio/{guided,open,ambient,bells}
  icons/, favicon.svg, manifest.webmanifest, sw.js, og.png, robots.txt, sitemap.xml, privacy.html, support.html
ios/
  App/                    Capacitor iOS project (SwiftUI, AppDelegate audio session, PrivacyInfo.xcprivacy, generated assets)
  UITests/                XcodeGen project.yml + XCUITest (navigation/timer, background playback, StoreShots)
  release.sh, ExportOptions.plist
android/
  app/src/main/java/com/borodutch/yawn/   MainActivity, PlaybackPlugin, PlaybackService
  app/src/main/res/       generated icons, splash screens, notification icon, colors/data rules
  app/build.gradle        release signing via keystore.properties; versionName 1.1.0, versionCode 2
appstore/, fastlane/      store listings + screenshots
assets/                   icon layers + splash screens for capacitor-assets
capacitor.config.ts, Dockerfile, Caddyfile, .dockerignore, .forgejo/workflows/ci.yml
```

## Audio pipeline

```bash
npm run audio:synth   # beds, ambience, bells
npm run audio:open    # download, RNNoise-denoise noisy human tracks, normalize, encode the 9 open recordings
npm run audio:build   # ElevenLabs TTS for the 16 Yawn originals
```

`audio:build` needs `ELEVENLABS_API_KEY`, injected on this Mac with:

```bash
node ~/code/ops/bin/vault-exec.mjs --item 'ElevenLabs API key' --field password \
  --env ELEVENLABS_API_KEY -- node scripts/audio/build.mjs --skip-synth
```

Output: 44.1 kHz stereo MP3 (112–128 kbps); Yawn originals sit around −18.4 to −19.6 LUFS with peaks at −1.1 to −2.7 dBFS, the open tracks around −19.4 LUFS with peaks below −1 dBFS. TTS segments are cached by content hash.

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

Native QA (debug builds — release builds disable WebView inspection):

```bash
# iOS: regenerate the UI test project, then run on any booted Yawn simulator
(cd ios/UITests && xcodegen generate)
xcodebuild test -project ios/UITests/YawnUITests.xcodeproj -scheme YawnUITests \
  -destination 'platform=iOS Simulator,name=Yawn iPhone 17 Pro' -derivedDataPath ios/UITests/build \
  -only-testing:YawnUITests/YawnUITests    # navigation, timer, playback, background audio on iPhone 17 Pro, iPhone 17 Pro Max, iPhone Duo, iPad Pro 13

# Android: install the debug APK on an emulator, then drive the WebView via CDP + adb
node scripts/android_check.mjs emulator-5554 phone     # also: 7in, 10in, fold (labels are just for output/screenshots)
```

`android_check.mjs` verifies 44 checks per emulator: navigation, bundled privacy page, native info injection, timer, foreground `PlaybackService` + ongoing notification title, real background audio across HOME, pause/resume service lifecycle, a Serena track and a George track, `mailto:` opening Gmail when present, and the clipboard + toast fallback when no mail app is available.

Store screenshots:

```bash
bash scripts/ios-store-shots.sh                 # iPhone 17 Pro Max 1320×2868 + iPad Pro 13 2064×2752, clean installs, 9:41 status bar
node scripts/finish-play-listing.mjs            # 1024×500 feature graphic + 512 icon
node scripts/android-store-shots.mjs emulator-5554 phone fastlane/metadata/android/en-US/images/phoneScreenshots
# 7" -> sevenInchScreenshots on rc-7in (1200×1920); rotate rc-tablet with `adb emu rotate` -> tenInchScreenshots (1600×2560)
```

## Known gaps

- **Store records**: Yawn is not yet live on the App Store or Google Play. The app records do not exist, and neither store exposes an API to create them; a person with access must create them in App Store Connect (name "Yawn: NSDR, Meditation, Sleep", bundle ID `com.borodutch.yawn`, SKU `yawn-ios`) and in Google Play Console (app name "Yawn", package `com.borodutch.yawn`, free, no ads). After that, upload the IPA / AAB and submit the listing from `appstore/` and `fastlane/metadata/android/` (or run the shared release scripts). The existing Play publisher service account (`github-play@absplus-510417`) needs access to the new Play app.
- The 4 Spiegel-inspired sessions are AI-voiced originals, not recordings by Dr. Spiegel. They can be re-recorded with a human voice later without changing the app.
- Web history and settings are per-browser; there is no account or sync between web and mobile.
- Android keeps audio alive with a foreground service and ongoing notification; lock-screen transport controls come from the system media session of the WebView/Chromium build and may vary by OEM.
- Self-hypnosis is a wellness practice, not medical care. See the in-app "Please read" section and `/support`.
