# Yawn: rest, as long as you like

Live at **[useyawn.com](https://useyawn.com/)**. Open-source code (MIT) on [Forgejo](https://git.borodutch.com/backmeupplz/yawn) and mirrored to [GitHub](https://github.com/backmeupplz/yawn).

A quiet web app (installable PWA) with one control: pull the sheet up to rest longer. It has three kinds of rest:

1. **NSDR** — non-sleep deep rest for lying down.
2. **Meditation** — guided human-voiced practices plus an unguided timer.
3. **Hypnosis** — Spiegel-inspired self-hypnosis for focus, stress, and sleep.

## Quick start

```bash
npm install
npm run dev       # http://127.0.0.1:5173
npm run build     # production build into dist/
npm run preview   # serve dist/ at http://127.0.0.1:4173
npm test          # unit tests
```

No accounts, analytics, or third-party runtime requests. Theme, practice history, audio positions, and timer state live in localStorage (or app-local storage) only.

## Design: one bed

The word *yawn* lies in bed and a white sheet covers it. How far you pull the sheet up is how long you rest. The app has this one picture and tells everything with it:

- in every section and on the timer, the sheet picks the length;
- in the player the lights go out. A recording starts all covered and the sheet comes down as it plays, the timer's sheet sinks with the time that is left, and a sleep session keeps you covered while the lamp dims;
- on You, the sheet is the week: higher over the days you rested longer.

The light in the room follows the clock: morning, day, evening, and night in the dark theme and whenever you lie down.

There is one typeface (Yawn Sans), and what is not the sheet is text written on it. It follows a checklist assembled from [Paralect's "Signs of AI slop in design"](https://www.paralect.com/blog/signs-of-ai-slop-in-design) (21 patterns) and [daily.dev's slop bench](https://daily.dev/blog/how-to-make-website-not-look-ai-generated/): no cards or boxes inside boxes, no coloured stripes, no accent words inside headlines, no all-caps eyebrows, no badges or dots that mean nothing, no gradient text, glow, or glass, no row of big numbers, no emoji icons.

How the bed is made (`src/bed/`):

- The cloth is a real simulation, baked to three small grey pictures: over a wide word, over a tall one for phones, and with nobody under it. Each holds the light at the end of a breath out and a breath in.
- `sheet.frag` colours the cloth, cuts it at the hem, draws the letters above it, and breathes between the two pictures. `bed.ts` moves the sheet like a heavy spring. It draws every frame only while something moves and about 15 times a second otherwise, stops in a hidden tab, and lowers its resolution if a device cannot keep up.
- `layout.ts` decides where the word, the hem, and the columns are for a window of any size. The canvas and the styles read the same numbers.
- Without WebGL (LibreWolf, Tor) `Drawn.tsx` lays out the same cloth, light and hem with CSS and an SVG filter; it only does not breathe. With `prefers-reduced-motion` nothing moves on its own.

## What is in the web app

- **NSDR, Meditation, Hypnosis** (`/nsdr`, `/meditation`, `/hypnosis`) — pick a section, pull the sheet to a length from 1 to 30 minutes, and choose from the four sessions closest to it. The section and the length (shared with the timer) are remembered. Below are the chapters or the license of the chosen recording and the section's full list. Every recording has its own address and names its narrator or its AI voice. 25 recordings, 1 to 33 minutes.
- **Timer** — the same ruler from 1 to 120 min, silence / rain / ocean / brown noise, interval bell (5–30 min), closing double bell, pause/resume, +5 min, end early. The countdown is timestamp-based and survives reloads as paused at the right time. Starting a recording pauses the timer, and the other way round.
- **Player** — scrubber, ±15 s, chapter jumps for Yawn originals, resume position, completed state, Media Session metadata, Escape/focus trap, sleep note. After a few seconds the controls leave you alone with the sheet; a tap, a key, or the mouse brings them back.
- **How it felt** — when a recording or the timer ends, also in the mini player, the app asks: bad, OK, or great. The answer is kept with the session on this device, can be changed in the recent list, and is charted on You.
- **Mini player** — keeps the recording or the timer reachable on every page.
- **You** — the week, practice totals, how the latest 20 rated sessions felt, recent sessions, feedback button, links, local history reset.
- **Credits & licenses** — 9 open recordings with creator/source/license/edits, 16 original Yawn voiceovers, sound/type/picture credits, open-source links, health disclaimer, privacy & support links.
- **Feedback** — a **Send feedback…** button in the header (under the start button on phones), in the footer, and in You settings, matching the other Borodutch apps: opens a pre-filled email to `support@borodutch.com` with subject `Yawn feedback (<platform> <version>)` and App / System / Device / Language details. If no mail app opens, the same text is copied to the clipboard with a toast.
- **Store links** (`Stores.tsx`) — in the header, or after the first screen where that has no room, and in the footer; never inside the apps.
- **PWA** — manifest, icons, service worker precaching the hashed build with its font and cloth (offline reload works after first visit), absolute canonical + OG/Twitter tags, 1200×630 OG image, `robots.txt`, `sitemap.xml`, `/privacy`, `/support`.
- **Static help pages** — `public/privacy.html`, `public/support.html` (served at `/privacy` and `/support` by Caddy).

## Native apps (iOS and Android)

The same web app ships as universal native apps through Capacitor 9. Every recording, sound, font, and page is bundled inside the app, so both apps work fully offline. App ID: `com.borodutch.yawn`; 1.2.0 (versionCode 3) is on the Forgejo release and Plain APK and was sent to Google Play on 2026-12-23; the App Store is still reviewing 1.1.0 (build 2, released automatically once approved).

- **iOS** (`ios/App`, SwiftUI + WKWebView, iOS 16+): `TARGETED_DEVICE_FAMILY = "1,2"` (iPhone + iPad), all orientations, iPhone Duo compatible (short 466×678 viewport); `UIBackgroundModes: audio` plus `AVAudioSession(.playback)` set at launch so tracks play with the screen off; `PrivacyInfo.xcprivacy` declares no tracking and no collection; `ITSAppUsesNonExemptEncryption = false`.
- **Android** (`android/`, Capacitor BridgeActivity, minSdk 26 / targetSdk 37): phone, 7" and 10" tablets, and foldables (inner and cover displays); no orientation lock; `configChanges` keeps state across rotation and folding. `PlaybackService` is a `mediaPlayback` foreground service with a quiet ongoing notification and partial wake lock, started/stopped from the player so audio keeps playing with the screen off; `POST_NOTIFICATIONS` is requested on first playback (playback starts even if declined). `allowBackup="false"` and `data_extraction_rules.xml` keep localStorage on the device only. Checked on `rc-phone` (1080×2160), `rc-7in` (1200×1920), `rc-tablet` (2560×1600, rotated 1600×2560), and `rc-fold` (2208×1840 inner display).
- **Shared native glue** (`src/lib/native.ts`, `src/lib/playback.ts`): fills `window.__YAWN_NATIVE__` from `@capacitor/device` + `@capacitor/app` so feedback emails carry `Yawn iPhone/iPad/Android <version> (<build>)`, OS version, model, and language; `Send feedback…` opens the installed mail app through `mailto:` and falls back to Capacitor's native clipboard + toast when no mail app handles it. The web service worker is skipped in the native WebView. Safe-area CSS (`--safe-*` in `styles.css`) keeps everything clear of notches, the Duo status pill, and gesture bars, and the clock and battery turn light when the room goes dark.
- **Icons and splash**: `node scripts/make-icons.mjs` (needs ffmpeg) renders them with the app's own bed. An icon only has room for the "y", so it has its own cloth, `scripts/icon-cloth.png`, simulated by `scripts/icon-cloth.mjs`. The script writes the web icons and `favicon.ico`, the iOS icon (light, dark, tinted), the Android adaptive icon, the link preview, and the Play graphics. After new splash screens in `assets/`, also run `npx @capacitor/assets generate --ios --android --assetPath assets`.

Build and run:

```bash
npm run build && npx cap sync
# iOS simulator (debug)
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -destination 'platform=iOS Simulator,name=Yawn iPhone 17 Pro' build
# iOS release IPA (cloud-signed with the ASC API key; add nothing after --no-upload to upload once the app record exists)
bash ios/release.sh 1.2.0 3 --no-upload      # -> ios/build/export/App.ipa
# Android debug + signed release bundle (upload key in android/keystore.properties, vault "Yawn: Android upload keystore")
cd android && ./gradlew assembleDebug bundleRelease
```

### Releasing

`.forgejo/workflows/release.yml` (the same pipeline as Raincity and the other apps) ships everything from one release:

1. Bump `versionName`/`versionCode` in `android/app/build.gradle` and write `fastlane/metadata/android/en-US/changelogs/<versionCode>.txt` (both stores show it). The iOS version and build number come from there.
2. Merge, then `tea release create --repo backmeupplz/yawn --tag vX.Y.Z --target main --title vX.Y.Z`.
3. The signed `yawn-X.Y.Z.apk` and `yawn.apk` land on the release, where [Plain APK](https://plainapk.com) installs and updates from; the bundle goes to Google Play and the iOS build to App Review. A version still in review is replaced.

Repo variables `STORE_APPSTORE_PAUSED` / `STORE_PLAY_PAUSED` = `true` hold a store back: the release still publishes the APK. Remove the variable and run the workflow by hand on the same tag (`appstore-only`, `play-only`) to send it later. Mode `dry-run` builds everything and publishes nothing. `listings.yml` sends the store texts and screenshots. Without a `GH_MIRROR_TOKEN` secret the APK is only on the Forgejo release.

The APK is signed with the upload key and Google Play's copy with Play's own, so neither updates the other: switching means uninstalling first.

Store assets live in the repo in the shared Borodutch layout (`~/code/absplus/.github/scripts/listings.py` reads them):

- `appstore/listing.md`, `appstore/screenshots/en-US/*.png` (6.9" iPhone 1320×2868), `appstore/screenshots/en-US/ipad-13/*.png` (13" iPad 2064×2752)
- `fastlane/metadata/android/en-US/{title,short_description,full_description}.txt`, `changelogs/1.txt`, and `images/{featureGraphic.png (1024×500), icon.png (512), phoneScreenshots (1080×2160), sevenInchScreenshots (1200×1920), tenInchScreenshots (1600×2560)}`

**Store status:** App Store app ID `6850418415`, bundle ID `com.borodutch.yawn`; Google Play package `com.borodutch.yawn` (app id `4972029984072383783`), live at https://play.google.com/store/apps/details?id=com.borodutch.yawn. The Play publisher service account `github-play@absplus-510417` now has Admin access to the app. App Store submission 1.1.0 (build 2) is waiting for review (1.0.0 was replaced before review; released automatically once approved); China mainland is excluded from App Store availability because the China-specific security-assessment and AIGC-service declarations are not needed for a free, non-AIGC-service wellness app distributed there. Google Play 1.1.0 (versionCode 2) is live with the 10 new sessions and updated listing; 1.0.0 (versionCode 1) was the first release.

## Voiceovers and recordings

Every Yawn original is written for Yawn and read by an AI voice, and says so in the apps. The list is `catalogue/sessions.json` (length, voice, model, file), the words around it are `i18n/sessions/en.json`, and what is said is `scripts/audio/scripts.mjs`.

### The 24 sessions of 2026-12-23 (CC BY 4.0)

One per section and length, read by ElevenLabs' `eleven_v4` (Creator plan, commercial use permitted). Five library voices, all slow, low and soft. Every session has its own idea, its own opening and its own text:

| Minutes | NSDR | Meditation | Hypnosis |
| --- | --- | --- | --- |
| 2 | Warm Stone · Charlotte | While You Wait · Renee | Eyes Up · Theo |
| 5 | Last One Up · Theo | Something in Your Hand · Rainbird | The Floating Hand · Charlotte |
| 7 | Roll Call · Renee | Empty Pockets · Theo | Before You Go In · Rowan |
| 10 | Low Tide · Rainbird | Begin Again · Charlotte | Turn It Down · Renee |
| 15 | Heavy and Light · Rowan | Open Window · Rowan | Ten Blankets 🌙 · Charlotte |
| 20 | The Slow Train · Renee | A Place at the Table · Renee | One Lit Window · Theo |
| 25 | Rain on the Glasshouse 🌙 · Charlotte | A Slower Walk · Rainbird | The Walled Garden · Rainbird |
| 30 | Blue Hour · Theo | The Harbor · Theo | The Night Library 🌙 · Rowan |

🌙 is for falling asleep: the voice comes less and less often and does not bring you back. Every other hypnosis session counts back 3-2-1 to fully awake.

| Voice | On ElevenLabs | |
| --- | --- | --- |
| Theo | Theo Silk | British man, very low |
| Rowan | Rowan | British man, breathy |
| Renee | Renee | American woman, low and level |
| Rainbird | Rainbird | British woman, velvety |
| Charlotte | Charlotte | Australian woman, soft and dark |

NSDR is a body rotation, long exhales and a rest between waking and sleep. Hypnosis follows the public outline of self-hypnosis: eyes rolled up, floating, a scene or a divided screen, a cue to keep. No text of Dr. Spiegel, Reveri or the Huberman Lab is used, and nothing medical is promised.

The seven originals still from 2026-12-21 (1, 3, 4, 6, 8, 9 and 12 minutes) use `eleven_multilingual_v2`; their scripts are in `scripts/audio/scripts.mjs` at commit `ed53d44`.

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

Synthesized beds, rain, ocean, brown noise, and singing-bowl chimes are generated locally by `scripts/audio/synth.mjs` (no sample libraries). The bed is drawn by the app itself; its cloth was simulated for Yawn.

## Licenses

- **Code:** MIT — see [LICENSE](LICENSE).
- **Original Yawn scripts, voiceovers, and synthesized sounds:** CC BY 4.0 — see [AUDIO-LICENSE.md](AUDIO-LICENSE.md).
- **Open recordings:** their own CC0 1.0 / public-domain terms (see Credits in the app).
- **Font:** Yawn Sans, cut down from GitHub's Mona Sans, under SIL OFL 1.1 — see [public/fonts/OFL.txt](public/fonts/OFL.txt).

## Deployment

- **Domain:** [useyawn.com](https://useyawn.com/) (registered at Cloudflare Registrar, auto-renew, WHOIS redaction; `www` 301s to apex). Cloudflare DNS is proxied to hetzner-main (`148.251.0.158`), SSL strict, Always Use HTTPS, TLS 1.2+.
- **Host:** Tugport project `yawn`, service `web` — Node 24 build stage → pinned Caddy 2 Alpine serving `dist/`, deploying every push to `main` that changes the site (watch paths on the service). The recordings are an image layer of their own.
- **Repos:** Forgejo `backmeupplz/yawn` (origin, public, Forgejo Actions CI) with a push mirror to public GitHub `backmeupplz/yawn`. `renovate` has write access.
- **CSP:** strict Content-Security-Policy set in `Caddyfile` (hashed inline theme script; self-only scripts/styles/media/fonts). It also stops Cloudflare's automatic Web Analytics beacon from being injected: the live site makes zero third-party requests.
- **Security headers:** CSP, HSTS, COOP, `nosniff`, no framing. `npm audit` is clean; `overrides` in `package.json` lifts `plist` past its advisory until Capacitor's CLI does.
- **Caddy:** `try_files` maps `/privacy` → `/privacy.html`, `/support` → `/support.html`; hashed `/assets/*` are immutable, `/audio/*` and `/fonts/*` cached 7 days, HTML and `sw.js` `no-cache`.

## Architecture

```
src/
  App.tsx                 providers, hash routing, and where the sheet is
  bed/                    Stage (what the bed shows now), bed.ts (WebGL and motion), sheet.frag, layout.ts, letters.ts,
                          wide/tall/plain.webp (the baked cloth)
  pages/                  Rest (recordings and timer), You, Credits
  components/             Top, Player, Mini, Feelings (the question), Felt (the chart), FeedbackButton, Stores (store links), Edges (colours for Safari's bars), Icon
  state/                  ProgressContext, PlayerContext (single Audio element), TimerContext (endAt timestamp)
  data/                   catalog.ts, pillars.ts, tracks.json (Yawn originals), open-tracks.json (open recordings)
  hooks/                  useRoute, useStoredState, useTheme
  lib/                    ruler.ts, tracks.ts, format.ts, progress.ts, feedback.ts, native.ts (+ vitest tests)
  styles.css              the four lights, type, layout
scripts/
  lib/                    what the checks share: browser.mjs (headless Chrome), android.mjs (adb + DevTools)
  audio/                  scripts.mjs (what is said), build.mjs (ElevenLabs), check.py (Whisper), synth.mjs, build-open.mjs, open-sources.mjs, lib.mjs (shared)
  cf-domains.py           Cloudflare Registrar availability checker (token via vault-exec)
  e2e*.mjs, layout-check, pwa-check, live-check   headless Chrome QA (dev-only)
  make-icons.mjs, art.html, icon-cloth.*   icons, splash screens, OG image, and Play graphics, all rendered from the bed
  android_check.mjs       Android emulator QA via CDP + adb (foreground service, notification, background audio, feedback, clipboard)
  android-store-shots.mjs Android Play screenshots at native emulator sizes
  ios-store-shots.sh      App Store screenshots via XCUITest on 6.9" iPhone + 13" iPad
public/
  audio/{guided,open,ambient,bells}
  fonts/, icons/, favicon.svg, favicon.ico, manifest.webmanifest, sw.js, og.jpg, robots.txt, sitemap.xml, privacy.html, support.html
ios/
  App/                    Capacitor iOS project (SwiftUI, AppDelegate audio session, PrivacyInfo.xcprivacy, generated assets)
  UITests/                XcodeGen project.yml + XCUITest (navigation/timer, background playback, StoreShots)
  release.sh, ExportOptions.plist
android/
  app/src/main/java/com/borodutch/yawn/   MainActivity, PlaybackPlugin, PlaybackService
  app/src/main/res/       generated icons, splash screens, notification icon, colors/data rules
  app/build.gradle        release signing via keystore.properties; versionName 1.2.1, versionCode 4
appstore/, fastlane/      store listings + screenshots
assets/                   splash screens for capacitor-assets
capacitor.config.ts, Dockerfile, Caddyfile, .dockerignore, .forgejo/workflows/{ci,release,listings}.yml
.github/scripts/          release scripts shared with the sister apps
```

## Audio pipeline

```bash
npm run audio:synth   # beds, ambience, bells
npm run audio:open    # download, RNNoise-denoise noisy human tracks, normalize, encode the 9 open recordings

# The Yawn originals: scripts.mjs -> ElevenLabs -> media/<id>.<hash>.m4a and catalogue/sessions.json (on a Mac)
node scripts/audio/build.mjs --dry                      # what is not recorded yet, in characters (0.44 credits each in December 2026)
node ~/code/ops/bin/vault-exec.mjs --item 'ElevenLabs API key' --field password \
  --env ELEVENLABS_API_KEY -- node scripts/audio/build.mjs --only=nsdr-2-warm-stone
uv run scripts/audio/check.py nsdr-2-warm-stone         # Whisper listens: words, pace, pitch, level of every line
scripts/media-push.sh                                   # uploads media/
```

- **A session** is a `text` in `scripts.mjs`: `# Chapter`, one thought per line, `~12` for about twelve seconds of silence. Its title, description and chapter names go into `i18n/sessions/en.json`, in the same order.
- **A chapter is one request**, with the last thought before it and the first one after it as context, so that the voice carries on instead of starting again with every sentence. The answer is cut in the pauses at the empty lines, found by matching its timestamps with the silences in it.
- **Pace:** v4 has no speed setting and no `<break>`, and tags like `[slow, sleepy]` made it whisper and lose quality. So every thought is slowed down to the same number of letters a second (`atempo`, never below 0.76) and its own pauses are made longer: about 100 to 115 words a minute inside a thought. The silences are then stretched alike until the length is exact.
- **Another take:** `# Chapter @2` records that chapter again with another seed. Answers are cached in `scripts/audio/.cache/tts` (git-ignored) by content, and nothing is paid for twice.
- **Voices:** a library voice costs its `rate` (`GET /v1/shared-voices`) times as many credits; all of ours are ×1. Eryn is ×3, Jerry ×2.
- **Output:** AAC-LC, 44.1 kHz stereo, 96 kb/s, `+faststart`; the voice at -20 LUFS, the bed 17 dB below it, true peak under -2 dB. Open Window and A Slower Walk have no bed, because the world outside is what you listen to.

The seven older originals and the open recordings are MP3.

## QA

```bash
npm run typecheck && npm test
node scripts/e2e.mjs           # section → length → session, player, how it felt, timer, mobile, dark theme
node scripts/e2e-timer.mjs     # fake-clock timer completion + phone geometry
node scripts/e2e-extra.mjs     # open recording playback, resume, skip, theme persistence, back
node scripts/e2e-feedback.mjs  # feedback mailto + clipboard fallback (with stubbed opener/clipboard)
node scripts/layout-check.mjs  # 11 viewports × 6 pages, overflow, start button in view, nothing over the list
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

`android_check.mjs` verifies 41 checks per emulator: navigation, bundled privacy page, native info injection, timer, foreground `PlaybackService` + ongoing notification title, real background audio across HOME, pause/resume service lifecycle, a Serena track and a George track, `mailto:` opening Gmail when present, and the clipboard + toast fallback when no mail app is available.

Store screenshots:

```bash
bash scripts/ios-store-shots.sh                 # iPhone 17 Pro Max 1320×2868 + iPad Pro 13 2064×2752, clean installs, 9:41 status bar
node scripts/android-store-shots.mjs emulator-5554 phone fastlane/metadata/android/en-US/images/phoneScreenshots
# 7" -> sevenInchScreenshots on rc-7in (1200×1920); rotate rc-tablet with `adb emu rotate` -> tenInchScreenshots (1600×2560)
```

## Known gaps

- Both store listings still show the old design: they need new screenshots from the two capture scripts and new texts, sent with `listings.yml`. iOS 1.2.0 is held by `STORE_APPSTORE_PAUSED` until Apple approves 1.1.0; then remove the variable and run the Release workflow on `v1.2.0` with `appstore-only`.
- On an emulator with the 2023 WebView 113 (the android-34 image) the bed is black: the canvas made at startup never gets a working buffer. WebView 145 (android-37.0) draws it, so check visuals there.
- Web history and settings are per-browser; there is no account or sync between web and mobile.
- Android keeps audio alive with a foreground service and ongoing notification; lock-screen transport controls come from the system media session of the WebView/Chromium build and may vary by OEM.
- Self-hypnosis is a wellness practice, not medical care. See the in-app "Please read" section and `/support`.
