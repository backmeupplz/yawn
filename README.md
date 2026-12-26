# Yawn: rest, as long as you like

Live at **[useyawn.com](https://useyawn.com/)**. Open-source code (MIT) on [Forgejo](https://git.borodutch.com/backmeupplz/yawn) and mirrored to [GitHub](https://github.com/backmeupplz/yawn).

A quiet web app (installable PWA) with one control: pull the sheet up to rest longer. It has three kinds of rest:

1. **NSDR** — non-sleep deep rest for lying down.
2. **Meditation** — guided human-voiced practices plus an unguided timer.
3. **Hypnosis** — Spiegel-inspired self-hypnosis for focus, stress, and sleep.

## Quick start

```bash
npm install
npm run dev       # http://127.0.0.1:5173; the recordings come from useyawn.com, or from MEDIA=http://...
npm run build     # production build into dist/
npm run preview   # serve dist/ at http://127.0.0.1:4173
npm test          # unit tests
```

No accounts, analytics, or third-party runtime requests. Theme, language, practice history, favorites, audio positions, and timer state live in localStorage only, downloads in the Cache API. [SPEC.md](SPEC.md) is what the web app and the native apps share.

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

- **NSDR, Meditation, Hypnosis** (`/nsdr`, `/meditation`, `/hypnosis`) — pick a section, pull the sheet to a length from 1 to 30 minutes, and choose from the four sessions closest to it. The section and the length (shared with the timer) are remembered. Below are the chapters or the license of the chosen recording and the section's full list. Every recording has its own address and names its narrator or its AI voice.
- **Catalogue** — the sessions are `catalogue/sessions.json`, their words `i18n/sessions/<lang>.json`. `scripts/catalogue.mjs` joins them; the build puts them into the app and at `/catalogue/v1/<lang>.json` for the native apps. The recordings are on the server at `/media/<id>.<hash>.<ending>` (`scripts/media-push.sh`), neither in git nor in the image. Any number of sessions per length works.
- **Timer** — a ruler from 1 to 240 min, any length up to 99 h 59 min typed, or open-ended, counting up until you end it. Silence / rain / ocean / brown noise, a bell every 5–60 min, closing double bell, pause/resume, +5 min. `src/lib/timer.ts` only compares moments, so it is exact after sleep, in hidden tabs (a worker keeps the time there), and after a reload, which returns it as paused at the right time. Bells that were slept through stay silent. Starting a recording pauses the timer, and the other way round.
- **Player** — scrubber, ±15 s, chapter jumps for Yawn originals, resume position, completed state, Media Session metadata, Escape/focus trap, sleep note. After a few seconds the controls leave you alone with the sheet; a tap, a key, or the mouse brings them back.
- **Favorites and downloads** — a heart and a download arrow on every session: in the list, in About and in the player; two lists on You. `src/lib/downloads.ts` fetches a recording, checks its hash and puts it into the Cache API; `src/sw.js` plays it from there, piece by piece. One that was recorded again plays on until the new one has arrived. Offline, what is not here is dimmed and says why when pressed.
- **Languages** — every text is in `i18n/<lang>.json`; what a language does not have yet it says in English. A page loads one language only: the one picked in Settings, else the one in the address, else the browser's. English has the short addresses, others `/<lang>/...`, each a page of its own for search engines (hreflang, canonical, sitemap, title, description). Arabic is mirrored, but not the word and the time line. Credits and the privacy and support pages are in English. `node scripts/i18n.mjs` checks the translations; a new file in `i18n/` is all a language needs.
- **How it felt** — when a recording or the timer ends, also in the mini player, the app asks: bad, OK, or great. The answer is kept with the session on this device, can be changed in the recent list, and is charted on You.
- **Mini player** — keeps the recording or the timer reachable on every page.
- **You** — the week, practice totals, favorites, downloads, how the latest 20 rated sessions felt, recent sessions, language, feedback button, links, local history reset.
- **Credits & licenses** — the open recordings with creator/source/license/edits, the original Yawn voiceovers, sound/type/picture credits, open-source links, health disclaimer, privacy & support links.
- **Feedback** — a **Send feedback…** button in the header (under the start button on phones), in the footer, and in You settings, matching the other Borodutch apps: opens a pre-filled email to `support@borodutch.com` with subject `Yawn feedback (<platform> <version>)` and App / System / Language details. If no mail app opens, the same text is copied to the clipboard with a toast.
- **Store links** (`Stores.tsx`) — in the header, or after the first screen where that has no room, and in the footer.
- **PWA** — manifest, icons, a service worker that knows exactly what its build is made of (`scripts/site.mjs` writes it in): each build has a cache of its own, with the language in use, and the one before it stays for the pages that are open. The app and the timer with its sounds work offline after the first visit; absolute canonical + OG/Twitter tags, 1200×630 OG image, `robots.txt`, `sitemap.xml`, `/privacy`, `/support`.
- **Static help pages** — `public/privacy.html`, `public/support.html` (served at `/privacy` and `/support` by Caddy).

## Native apps (iOS and Android)

2.0 is native: SwiftUI + Metal in `ios/`, Compose + OpenGL ES in `android/`, following SPEC.md. The 1.x apps were this web app inside Capacitor, with every recording on board. App ID: `com.borodutch.yawn`.

**Icons:** `node scripts/make-icons.mjs` (needs ffmpeg) renders them with the app's own bed. An icon only has room for the "y", so it has its own cloth, `scripts/icon-cloth.png`, simulated by `scripts/icon-cloth.mjs`. The script writes the web icons and `favicon.ico`, the iOS icon (light, dark, tinted), the Android adaptive icon, the link preview, and the Play graphics.

### The iPhone and iPad app

- **iOS** (`ios/`, SwiftUI + Metal, Swift 6, iOS 17+, no third-party packages): native since 2.0; what it does is in `SPEC.md`. Universal, every orientation, multitasking, both displays of an iPhone Duo. `UIBackgroundModes: audio`; the privacy manifest declares no tracking and no collection; `ITSAppUsesNonExemptEncryption = false`.
  - **The bed** (`Bed/`): `Sheet.msl` is `src/bed/sheet.frag` and `Bed.swift` is `bed.ts`, with the same cloth pictures. The shader is compiled on the device, so no Metal toolchain is needed to build. It draws up to 120 times a second while the sheet moves, 15 while it only breathes, and not at all when it is not seen or with reduced motion.
  - **Resources** (`resources.sh`, a build phase): the catalogue snapshot from `scripts/catalogue.mjs`, the cloth from `src/bed`, the bells and ambiences from `public/audio`. The recordings are not in the app: they are streamed into a cache (`Media.swift`) or downloaded (`Downloads.swift`).
  - **Texts**: `Localizable.xcstrings` is written by `scripts/i18n.mjs`, never by hand. `YawnSans.ttf` is made by `font.py` from Mona Sans.
  - **The timer** (`Sit.swift`) keeps an audio engine running for as long as it runs, silent without an ambience, since iOS lets a locked app go on only while it plays; each bell is one exact wake-up on a monotonic clock.
  - **Apple Health** (`Health.swift`, optional): finished sessions as mindful minutes, write only. The entitlement is `Yawn.entitlements`, which `release.sh` signs with; the App ID needs the HealthKit capability. The reason iOS shows (`InfoPlist.xcstrings`) is the `health.note` text, also written by `scripts/i18n.mjs`.
  - **From 1.x** (`Old.swift`): reads the old web view's localStorage once, then removes it.

```bash
# simulator build; Hooks.swift lists launch arguments that open any screen
xcodebuild -project ios/Yawn.xcodeproj -scheme Yawn -destination 'generic/platform=iOS Simulator' -derivedDataPath ios/build/dd build
node ios/serve.mjs <folder with the recordings>     # stands in for useyawn.com; SLOW=200000 for a slow line
SIM=<udid> ios/sim.sh home -page nsdr -minutes 20   # -> ios/build/shots/home.png
bash ios/release.sh 2.1.0 6 --no-upload             # -> ios/build/export/Yawn.ipa; without --no-upload it goes to App Store Connect
# iOS: unit tests, then a walk through every screen that fails on anything cut off, off the screen or on top of something else
node ios/serve.mjs <folder with the recordings> &
xcodebuild -project ios/Yawn.xcodeproj -scheme Yawn -destination "id=<udid>" -derivedDataPath ios/build/dd -only-testing:YawnTests test
xcodebuild -project ios/Yawn.xcodeproj -scheme Yawn -destination 'generic/platform=iOS Simulator' -derivedDataPath ios/build/dd build-for-testing
SIM=<udid> NAME=se ios/walk.sh ios/build/walk               # SIDE=1 on its side, WIDTH=400 in a narrow window (iPad), LANG_CODE=ar another language
SIM=<udid> NAME=duo DUO=<checkout of github.com/tosbaha/duo-fold-control> ios/walk.sh ios/build/walk Fold
# hours of bells with the screen locked: start the timer, lock the simulator, read Documents/bells.log later
xcrun simctl launch <udid> com.borodutch.yawn -fresh 1 -sit open -bell 5 -belllog 1
TEST_RUNNER_LOCK=1 xcodebuild -project ios/Yawn.xcodeproj -scheme Yawn -destination "id=<udid>" -derivedDataPath ios/build/dd -only-testing:YawnUITests/Lock test-without-building
# store screenshots: iphone 1320×2868, ipad-13 2064×2752, duo-outer 1398×2034 and duo-inner 2853×2007 with HINGE=; LANGS="de ar"
DEVICE=<udid> DISPLAY_NAME=iphone ios/store-shots.sh
```

### The Android app

```bash
cd android                      # JAVA_HOME = a JDK 21, ANDROID_HOME = the SDK
./gradlew assembleDebug         # -Pbase=http://127.0.0.1:8787 takes the catalogue and the recordings from a local server, after adb reverse tcp:8787 tcp:8787
./gradlew testDebugUnitTest     # catalogue, history, ruler, timer
./gradlew assembleRelease -PdebugSign   # the release build without the upload key
# every page on phones, a foldable and tablets, both ways up, at text size 1 and 2: nothing cut off, off the screen or overlapping
adb shell am instrument -w -e class com.borodutch.yawn.LayoutTest [-e only tablet-7-side-2x] [-e shots true] com.borodutch.yawn.test/androidx.test.runner.AndroidJUnitRunner
```

- **The timer** is a player of its own (`SimpleBasePlayer`) in the same media session as the recordings: a `mediaPlayback` foreground service with a partial wake lock, so the bells come on time with the screen off and in Doze, also without a sound.
- **Downloads** go through the system's `DownloadManager`: they go on without the app, resume, and wait for Wi-Fi. The app checks the sha256 and keeps the file in `noBackupFilesDir`. What you stream is cached (300 MB).
- **Health Connect** (`Health.kt`, optional): finished sessions as mindfulness, write only, through the Health Connect built into Android 14 and newer, so without a library. Google Play takes a bundle with this permission only after the Health apps declaration in the Play Console (App content) names it: write mindfulness, for fitness and wellness.
- **Languages:** `node scripts/i18n.mjs` writes `res/values-*`; Android's own list of the app's languages follows those folders.
- **From 1.x:** the first start reads `yawn.v1.*` from the old WebView's localStorage once and deletes the WebView's folder at the start after that worked.
- `adb shell am start -n com.borodutch.yawn/.MainActivity --ez drawn true` shows a debug build with the bed it falls back to when OpenGL fails.

### Releasing

`.forgejo/workflows/release.yml` (the same pipeline as Raincity and the other apps) ships everything from one release:

1. Bump `versionName`/`versionCode` in `android/app/build.gradle` and write `fastlane/metadata/android/en-US/changelogs/<versionCode>.txt` (both stores show it, unless the App Store has its own in `appstore/whats-new/en-US/changelogs/<versionCode>.txt`: Apple refuses texts that name Android; other languages sit next to `en-US`). The iOS version and build number come from there.
2. Merge, then `tea release create --repo backmeupplz/yawn --tag vX.Y.Z --target main --title vX.Y.Z`.
3. The signed `yawn-X.Y.Z.apk` and `yawn.apk` land on the release, where [Plain APK](https://plainapk.com) installs and updates from; the bundle goes to Google Play and the iOS build to App Review. A version still in review is replaced.

Repo variables `STORE_APPSTORE_PAUSED` / `STORE_PLAY_PAUSED` = `true` hold a store back: the release still publishes the APK. Remove the variable and run the workflow by hand on the same tag (`appstore-only`, `play-only`) to send it later. Mode `dry-run` builds everything and publishes nothing. `listings.yml` sends the store texts and screenshots. Without a `GH_MIRROR_TOKEN` secret the APK is only on the Forgejo release.

The APK is signed with the upload key and Google Play's copy with Play's own, so neither updates the other: switching means uninstalling first.

Store assets live in the repo in the shared Borodutch layout (`~/code/absplus/.github/scripts/listings.py` reads them):

- `appstore/[<locale>/]listing.md`, `appstore/screenshots/<locale>/*.jpg` (6.9" iPhone 1320×2868) and in it `ipad-13/` (2064×2752), `duo-outer/` (1398×2034), `duo-inner/` (2853×2007)
- `fastlane/metadata/android/<language>/{title,short_description,full_description}.txt`, `changelogs/<versionCode>.txt`, and `images/{featureGraphic.png (1024×500), icon.png (512), phoneScreenshots (1080×2160), sevenInchScreenshots (1200×1920), tenInchScreenshots (1600×2560)}`

**Store status (2026-12-25):** App Store app ID `6850418415`, bundle ID `com.borodutch.yawn`: 2.1.0 (build 6) is live. It replaced 2.0.0 while that was still in review, so its App Store notes cover both. China mainland is excluded, since it asks for security-assessment and AIGC-service declarations. Google Play package `com.borodutch.yawn` (app id `4972029984072383783`): 2.1.0 (versionCode 6) is live at https://play.google.com/store/apps/details?id=com.borodutch.yawn with listings and release notes in 24 languages. The service account `github-play@absplus-510417` has Admin access to the app.

## Voiceovers and recordings

Every Yawn original is written for Yawn and read by an AI voice, and says so in the apps. The list is `catalogue/sessions.json` (length, voice, model, file), the words around it are `i18n/sessions/en.json`, and what is said is `scripts/audio/scripts.mjs`.

### Yawn's own 79 sessions (CC BY 4.0)

Three per section at 2, 5, 7, 10, 15, 20, 25 and 30 minutes, always by three different voices, and seven at the lengths in between. 24 are from 2026-12-23; 48 new ones and the seven (redone from scratch) from 2026-12-25. All are read by ElevenLabs' `eleven_v4` (Creator plan, commercial use permitted), never by anything older. Five library voices, all slow, low and soft. Every session has its own idea, its own opening and its own text:

| Minutes | NSDR | Meditation | Hypnosis |
| --- | --- | --- | --- |
| 1 |  | In the Doorway · Rowan |  |
| 2 | Warm Stone · Charlotte<br>The Floor · Rowan<br>Five Sighs · Renee | While You Wait · Renee<br>Until the Kettle Boils · Theo<br>A Bit of Sky · Charlotte | Eyes Up · Theo<br>Don’t Send It Yet · Rainbird<br>Warm Hands · Rowan |
| 3 |  | Between Songs · Rainbird |  |
| 4 | The Cat · Charlotte |  |  |
| 5 | Last One Up · Theo<br>Muddy Water · Charlotte<br>The Hammock · Rowan | Something in Your Hand · Rainbird<br>One Orange · Rowan<br>Between Stops · Renee | The Floating Hand · Charlotte<br>Not Right Now · Theo<br>Second Wind · Renee |
| 6 |  |  | Half-Time · Renee |
| 7 | Roll Call · Renee<br>Set Down · Theo<br>The Long Bath · Rainbird | Empty Pockets · Theo<br>Don’t Scratch · Charlotte<br>The Washing-Up · Rowan | Before You Go In · Rowan<br>The Snow Glove · Rainbird<br>The Coin · Theo |
| 8 |  |  | The Eye of the Needle · Theo |
| 9 | Slack Ropes · Rowan |  |  |
| 10 | Low Tide · Rainbird<br>Snowed In · Theo<br>The Old Dog · Charlotte | Begin Again · Charlotte<br>Don’t Feed the Fire · Theo<br>The Shirt on Your Back · Rainbird | Turn It Down · Renee<br>Made to Measure · Theo<br>The Projection Booth · Rowan |
| 12 |  | The Aquarium · Rainbird |  |
| 15 | Heavy and Light · Rowan<br>Drawn Around · Charlotte<br>After the Bell · Theo | Open Window · Rowan<br>The Porch · Renee<br>Up Close · Rainbird | Ten Blankets 🌙 · Charlotte<br>In Slow Motion · Rowan<br>Getting In · Rainbird |
| 20 | The Slow Train · Renee<br>The Fallen Tree · Rowan<br>Sheets on the Line · Rainbird | A Place at the Table · Renee<br>The Bench · Theo<br>Backwards Through the Day · Charlotte | One Lit Window · Theo<br>The Committee · Charlotte<br>The Longest Afternoon · Renee |
| 25 | Rain on the Glasshouse 🌙 · Charlotte<br>Slow Dive · Theo<br>Three Times Round · Renee | A Slower Walk · Rainbird<br>Old Light · Rowan<br>Who’s Asking · Renee | The Walled Garden · Rainbird<br>The Mender · Theo<br>One Good Day · Renee |
| 30 | Blue Hour · Theo<br>Winter Bees 🌙 · Rainbird<br>The Ghost Light · Rowan | The Harbor · Theo<br>Not Much · Charlotte<br>One Stitch · Renee | The Night Library 🌙 · Rowan<br>The Weather at Sea 🌙 · Theo<br>Moving Day · Charlotte |

🌙 is for falling asleep: the voice comes less and less often and does not bring you back. Every other hypnosis session counts back 3-2-1 to fully awake.

| Voice | On ElevenLabs | |
| --- | --- | --- |
| Theo | Theo Silk | British man, very low |
| Rowan | Rowan | British man, breathy |
| Renee | Renee | American woman, low and level |
| Rainbird | Rainbird | British woman, velvety |
| Charlotte | Charlotte | Australian woman, soft and dark |

NSDR is a body rotation, long exhales and a rest between waking and sleep. Hypnosis follows the public outline of self-hypnosis: eyes rolled up, floating, a scene or a divided screen, a cue to keep. No text of Dr. Spiegel, Reveri or the Huberman Lab is used, and nothing medical is promised.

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
- **Host:** Tugport project `yawn`, service `web` — Node 24 build stage → pinned Caddy 2 Alpine serving `dist/`, deploying every push to `main` that changes the site (watch paths on the service: they must include `catalogue/`, `i18n/` and `scripts/*.mjs`). The recordings are on a volume mounted at `/srv/media`.
- **Repos:** Forgejo `backmeupplz/yawn` (origin, public, Forgejo Actions CI) with a push mirror to public GitHub `backmeupplz/yawn`. `renovate` has write access.
- **CSP:** strict Content-Security-Policy set in `Caddyfile` (hashed inline theme script; self-only scripts/styles/media/fonts). It also stops Cloudflare's automatic Web Analytics beacon from being injected: the live site makes zero third-party requests.
- **Security headers:** CSP, HSTS, COOP, `nosniff`, no framing.
- **Caddy:** `try_files` maps `/privacy` → `/privacy.html`, `/support` → `/support.html`; hashed `/assets/*` and `/media/*` are immutable, the addresses the recordings had in 1.x redirect to `/media/`, `/audio/*` and `/fonts/*` cached 7 days, HTML and `sw.js` `no-cache`.

## Architecture

```
catalogue/, i18n/         the sessions, and every word in every language
src/
  App.tsx                 providers, routing, and where the sheet is
  sw.js                   the service worker: app shell, sounds, downloads
  bed/                    Stage (what the bed shows now), bed.ts (WebGL and motion), sheet.frag, layout.ts, letters.ts,
                          wide/tall/plain.webp (the baked cloth)
  pages/                  Rest (recordings and timer), You, Credits
  components/             Top, Player, Mini, Sessions (a list), Keep (heart and download), Feelings (the question), Felt (the chart),
                          FeedbackButton, Stores (store links), Edges (colours for Safari's bars), Icon
  state/                  ProgressContext (history, favorites), PlayerContext (single Audio element), TimerContext
  data/                   catalog.ts, pillars.ts, addresses.ts
  hooks/                  useRoute, useStoredState, useTheme, useOnline
  lib/                    i18n.ts, downloads.ts, timer.ts, tick.ts (its worker), ruler.ts, tracks.ts, format.ts, progress.ts, feedback.ts
  styles.css              the four lights, type, layout
scripts/
  site.mjs                Vite plugins: the languages, a page per address, sitemap, catalogue, service worker
  catalogue.mjs, i18n.mjs, media-push.sh
  audio/                  scripts.mjs (what is said), build.mjs (ElevenLabs), check.py (Whisper), synth.mjs, build-open.mjs, open-sources.mjs, lib.mjs (shared)
  lib/browser.mjs         headless Chrome, shared by the checks
  e2e*.mjs, layout-check, pwa-check, live-check   headless Chrome QA (dev-only)
  make-icons.mjs, art.html, icon-cloth.*   icons, OG image, and Play graphics, all rendered from the bed
  cf-domains.py           Cloudflare Registrar availability checker (token via vault-exec)
public/                   audio/{loops,bells}, fonts/, icons/, manifest.webmanifest, og.jpg, robots.txt, privacy.html, support.html
ios/, android/            the native apps
appstore/, fastlane/      store listings + screenshots
Dockerfile, Caddyfile, .dockerignore, .forgejo/workflows/{ci,release,listings}.yml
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
- **Pace:** v4 has no speed setting and no `<break>`, and tags like `[slow, sleepy]` made it whisper and lose quality. So every thought is slowed down to the same number of letters a second (`atempo`, never below 0.76) and its own pauses are made longer: mostly 100 to 120 words a minute inside a thought. The silences are then stretched alike until the length is exact.
- **Another take:** `# Chapter @2` records that chapter again with another seed. Answers are cached in `scripts/audio/.cache/tts` (git-ignored) by content, and nothing is paid for twice.
- **Voices:** a library voice costs its `rate` (`GET /v1/shared-voices`) times as many credits; all of ours are ×1. Eryn is ×3, Jerry ×2.
- **Output:** AAC-LC, 44.1 kHz stereo, 96 kb/s, `+faststart`; the voice at -20 LUFS, the bed 17 dB below it, true peak under -2 dB. Open Window, A Slower Walk, Until the Kettle Boils, Between Stops and The Washing-Up have no bed, because the world outside is what you listen to.

The open recordings are MP3.

## QA

```bash
npm run typecheck && npm test
node scripts/e2e.mjs           # section → length → session, player, how it felt, timer, mobile, dark theme
node scripts/e2e-timer.mjs     # fake-clock timer: completion, 8 hours of bells, open-ended, reload + phone geometry
node scripts/e2e-extra.mjs     # open recording playback, resume, skip, theme persistence, back
node scripts/e2e-feedback.mjs  # feedback mailto + clipboard fallback (with stubbed opener/clipboard)
node scripts/layout-check.mjs  # 14 screens × every page and the player: nothing cut off, nothing on anything else, start in view.
                               # TEXT=200 for large text; PSEUDO=1 on the dev server and LANGS=de,ar for long texts and right to left
node scripts/pwa-check.mjs     # the built image: offline, downloads, redirects, languages, assets, OG tags
node scripts/live-check.mjs    # https://useyawn.com through Cloudflare end-to-end
```

Never run the feedback test without its anchor-click stub: the scripts never fire real `mailto:` handlers.

## Known gaps

- Yawn's own sessions are AI-voiced originals, not recordings by Dr. Spiegel or anybody else. Nobody has listened to all of them: Whisper checked the words, and numbers the pace, pitch and level.
- The translations are by AI; no native speaker has read them.
- Downloads on the web go on only while a page is open, start again if they break off, and cannot tell Wi-Fi from mobile data. A browser may delete them if space runs out and it did not grant persistent storage.
- The timer's sounds have no seam: the last mp3 frame of a file in `public/audio/loops` goes on in its first (`encodeAmbient` in `synth.mjs`), so copies played in a row are one sound. Do not re-encode or tag them. A player that repeats a file is silent in between (0.4 s in Safari, 25 ms in Chrome, 10 ms in ExoPlayer), so the web plays ten hours of copies as one blob (on a slow connection the file itself first, with one short join), Android an endless one (`SoundTest` listens to it), and iOS lays the end over the beginning.
- On an iPhone, Safari suspends a silent page when the screen is locked: with sound “None” the web timer rings its bells only while the screen is on (it keeps it on where it can).
- Web history and settings are per-browser; there is no account or sync between web and mobile.
- Self-hypnosis is a wellness practice, not medical care. See the in-app "Please read" section and `/support`.
