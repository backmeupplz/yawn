# Yawn 2.0: the contract for the web, iOS and Android

The web app (`src/`) is the reference for how everything looks, reads and moves. The apps are native (SwiftUI + Metal, Compose + OpenGL ES) and must look like it: the word *yawn* in bed, the cloth over it, the four lights, one typeface, no cards or boxes. This file says what the three share and what 2.0 changes. When they disagree, this file wins, then the web.

## Sessions and media

- Three sections (`nsdr`, `meditation`, `hypnosis`). Lengths we record for: 2, 5, 7, 10, 15, 20, 25, 30 minutes. A section grows to 3–4 sessions per length; every client must cope with 0–10 per length and with lengths in between.
- `catalogue/sessions.json` lists the sessions; their words are in `i18n/sessions/<lang>.json` (missing text falls back to `en`, per field). The web build joins them into `https://useyawn.com/catalogue/v1/<lang>.json`:

  ```json
  { "version": 1, "sessions": [ {
    "id": "nsdr-10-spotlight", "pillar": "nsdr", "duration": 600.0, "sleep": false,
    "source": "yawn", "voice": "Theo", "ai": true, "language": "en", "added": "2026-12-23",
    "audio": { "url": "https://useyawn.com/media/nsdr-10-spotlight.3f9a1c20.m4a", "bytes": 7340032, "sha256": "…" },
    "title": "…", "short": "…", "hook": "…", "description": "…", "when": "…",
    "chapters": [ { "t": 0, "label": "Arrive" } ],
    "license": null, "note": null } ] }
  ```

  `voice` is the reader's name (a person's for `"source": "open"`, then `ai` is false and `license` is `{name, url, author, sourceName, sourceUrl, modifications}`).
- Media URLs carry the file's hash and never change, so they are cached forever. A re-recorded session keeps its `id` and gets a new URL.
- Unknown fields are ignored. A session whose `source`, `pillar` or `version` a client does not know is skipped, never a crash.
- **The apps carry no recordings.** They bundle a snapshot of `catalogue/v1/*.json` and the timer's ambience and bells, then refresh the catalogue on start (ETag, at most every 6 h, silently). A new session appears without an app update.

## Listening and downloads

- Play streams at once and keeps what it has streamed. A downloaded session always plays from the file.
- **Downloads (apps):** a download button on every session (states: none, waiting, progress, done, failed + retry), a **Downloads** list with sizes, delete for one and for all, "Download all in this section", and Wi-Fi only (on by default; asks before using mobile data). Downloads go on in the background, resume, and are checked against `sha256`. When a session was re-recorded, the old file keeps working offline and is replaced on the next Wi-Fi. They are excluded from backups.
- **Offline:** the app opens and works; sessions that are not on the device are dimmed, still open their page, and say so when pressed (`offline.needs_download`). The timer always works.
- The web is a PWA with the same feature through the Cache API (`/media/*`, range requests answered from the cache in `sw.js`).
- Position is remembered per session and resumed after 10 s and before the last 15 s. A session counts for the history when it ran to its end.
- Background audio, lock screen and headset controls: play/pause, ±15 s, scrubbing, title, voice, artwork. Interruptions (a call) pause and resume; unplugging headphones pauses.

## Favorites

- A heart on every session: in the list, on its page and in the player. Order: latest first. Kept on the device.
- **Favorites** and **Downloads** are the two lists on the You page, above How it felt. Empty lists say how to fill them. When a section has favorites, they are marked in its list.

## Timer

- No upper limit. The ruler reads 1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 45, 60, 90, 120, 180, 240 minutes (on the web the timer skips 2, 7 and 25); past its top, the length can be typed (hours and minutes, up to 99 h 59 min).
- **Open-ended** (`timer.open`): counts up until ended by hand; the sheet stays up. It counts for the history if it ran for a minute or longer.
- Everything else as on the web: rain, ocean, brown noise or none, a bell every N minutes (also 45 and 60), a closing bell, +5 min, pause. Bells ring on time with the screen off for as long as it runs.

## Player and the end of a session

Night light, all covered; the sheet comes down as the recording plays. Controls go away after 4.5 s and come back with a tap that presses nothing. At the end the light comes back, "That was 10 minutes", How did it feel? (Bad, OK, Great), Done, Again. **Nothing may be cut off or lie on anything else on any screen, in any language, at any text size.**

## Screens

| | |
|---|---|
| Phone, any side up | One column; on its side the bed is on the left, everything else on the right |
| iPhone Duo | Cover (466×678 pt) and inner display (951×669 and 669×951 pt); folding keeps the page, the session, the scroll and the playing audio; clear of the status column at the top right |
| iPad, Android tablets, inner foldables | Two columns with the ruler beside the bed, like the web's from 1024 wide; portrait: one column, larger; every orientation, split screen, resizing; posture-aware where there is a hinge |

Text scales with the system's setting. VoiceOver/TalkBack names on everything; the length is an adjustable control. Reduced motion: nothing moves on its own.

## The bed

`src/bed/` is the source: `sheet.frag` (the shader), `bed.ts` (lights, spring, easing, breathing, drawing less when nothing moves), `layout.ts` (where the word, hem and columns are), `Stage.tsx` (what the sheet does on every page), the three cloth pictures. Ports keep the numbers. 60+ fps while it moves, about 15 fps breathing, none when hidden.

## Languages

English source in `i18n/en.json`; `node scripts/i18n.mjs` writes the Android and iOS resources and checks every language (same keys, same `{placeholders}`, plural forms). Never edit the generated files. Languages: en, ar, de, es, es-MX, fr, hi, id, it, ja, ko, nl, pl, pt-BR, pt-PT, ru, sv, th, tr, uk, vi, zh-Hans, zh-Hant (store listings add en-GB). Arabic is right to left: the page mirrors, the word *yawn* and the player's time line do not. The recordings are in English and say so in other languages (`session.in_english`). Yawn Sans covers Latin; other scripts use the system font.

## The device keeps everything

No account, no analytics, no third-party SDK. Stored: history with feelings, favorites, positions, settings, downloads.
**Apple Health and Health Connect (apps, optional):** a switch in Settings, off by default; the system's permission is asked for only when it is turned on. While it is on, every session that counts for the history, recording or timer, in any section, is written once as mindfulness (iOS: a mindful session; Android: a mindfulness session, guided ones as meditation, the timer as unguided). It ends when the session ended and is as long as you rested: neither pauses nor the parts of a recording that were skipped, or heard before it was last put away, nor time a timer ran on while the app was not there, count (Yawn's own history counts the whole session). One skipped straight to its end is not written. Write only; earlier history is not exported, and clearing the history here removes nothing there. Without the permission the switch goes off and says where to give it; nothing else changes. Where there is no such store (no Apple Health, Android before 14 or without the update that knows mindfulness) there is no switch.
**Moving from 1.x:** the Capacitor apps kept `yawn.v1.*` in the WebView's localStorage (`https://localhost` on Android, `capacitor://localhost` on iOS). On the first start 2.0 reads it once through a hidden WebView on the same origin and brings over the history, positions and settings. Nothing is deleted until that worked.

## Feedback

"Send feedback…" opens an email to support@borodutch.com with app version, system and model filled in; without a mail app, it copies the address and details.
