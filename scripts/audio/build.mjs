// Build guided audio tracks from narration scripts.
//
//   ELEVENLABS_API_KEY=... node scripts/audio/build.mjs
//
// TTS segments are cached by content hash, so re-running is cheap and only
// new or edited lines are sent to ElevenLabs. Run through vault-exec:
//   node ~/code/ops/bin/vault-exec.mjs --item 'ElevenLabs API key' \
//     --field password --env ELEVENLABS_API_KEY -- node scripts/audio/build.mjs

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { TRACKS, VOICES } from './scripts.mjs';
import { CACHE, ROOT, SR, buildTracks, duration, ffmpeg, flag, megabytes, wav } from './lib.mjs';
import { buildSounds } from './synth.mjs';

const CACHE_TTS = path.join(CACHE, 'tts');
const CACHE_SYNTH = path.join(CACHE, 'synth');
const WORK = path.join(CACHE, 'work');
const OUT_DIR = path.join(ROOT, 'public/audio/guided');

fs.mkdirSync(CACHE_TTS, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function segHash(track, text) {
  const v = VOICES[track.voice];
  return crypto
    .createHash('sha1')
    .update(JSON.stringify({
      text, voiceId: v.voiceId, model: v.model,
      stability: v.stability, similarity: v.similarity, speed: v.speed,
    }))
    .digest('hex')
    .slice(0, 16);
}

async function ttsSegment(track, text) {
  const v = VOICES[track.voice];
  const hash = segHash(track, text);
  const mp3 = path.join(CACHE_TTS, `${hash}.mp3`);
  const decoded = path.join(CACHE_TTS, `${hash}.wav`);
  if (!fs.existsSync(mp3)) {
    const key = process.env.ELEVENLABS_API_KEY;
    if (!key) {
      throw new Error('ELEVENLABS_API_KEY is missing. Run through vault-exec (see header of build.mjs).');
    }
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${v.voiceId}?output_format=mp3_44100_128`;
    const body = {
      text,
      model_id: v.model,
      voice_settings: {
        stability: v.stability,
        similarity_boost: v.similarity,
        style: 0.0,
        use_speaker_boost: true,
        speed: v.speed,
      },
    };
    let lastErr;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const msg = await res.text();
          throw new Error(`ElevenLabs ${res.status}: ${msg.slice(0, 300)}`);
        }
        const arr = Buffer.from(await res.arrayBuffer());
        if (arr.length < 1000) throw new Error('ElevenLabs returned a suspiciously small file');
        fs.writeFileSync(mp3, arr);
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        console.warn(`  retry ${attempt}/4 (${err.message})`);
        await sleep(1200 * attempt);
      }
    }
    if (lastErr) throw lastErr;
    console.log(`  tts ${track.id} ${hash}: "${text.slice(0, 58)}..."`);
  }
  if (!fs.existsSync(decoded)) {
    ffmpeg(['-i', mp3, '-ar', String(SR), '-ac', '2', '-c:a', 'pcm_s16le', decoded]);
  }
  return { wav: decoded, duration: duration(decoded) };
}

async function buildTrack(track) {
  const v = VOICES[track.voice];
  const work = path.join(WORK, track.id);
  fs.mkdirSync(work, { recursive: true });
  console.log(`\n[track] ${track.id} — ${track.title} (${track.target}s, voice ${v.name})`);

  // 1. Fetch / decode every segment.
  const segs = [];
  while (segs.length < track.segments.length) {
    const next = track.segments.slice(segs.length, segs.length + 3); // three requests at a time
    segs.push(...(await Promise.all(next.map(async (s) => ({ ...s, ...(await ttsSegment(track, s.text)) })))));
  }

  // 2. Timeline. Any shortfall against the target length is spread evenly over
  //    the natural pauses so the pacing stays unhurried instead of leaving one
  //    huge silent hole.
  const intro = track.intro;
  const tail = track.tail;
  const speech = segs.reduce((a, s) => a + s.duration, 0);
  const authoredPauses = segs.reduce((a, s) => a + s.pause, 0);
  const baseTotal = intro + speech + authoredPauses + tail;
  const extra = track.target - baseTotal;
  if (extra < -0.5) {
    throw new Error(
      `${track.id} runs ${Math.abs(extra).toFixed(1)}s over target (${track.target}s). Trim pauses or text.`,
    );
  }
  const eligible = segs
    .map((s, i) => (i < segs.length - 1 && s.pause > 0 ? i : -1))
    .filter((i) => i >= 0);
  const extraTotal = Math.max(0, extra);
  const perPause = eligible.length ? extraTotal / eligible.length : 0;
  const eligibleSet = new Set(eligible);
  let t = intro;
  const placements = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const pause = s.pause + (eligibleSet.has(i) ? perPause : 0);
    placements.push({ i, start: t, end: t + s.duration, pause, wav: s.wav });
    t += s.duration + pause;
  }
  const tailStart = t;
  const computedTotal = tailStart + tail;
  if (Math.abs(computedTotal - track.target) > 0.05) {
    throw new Error(`Timeline mismatch for ${track.id}: ${computedTotal} vs ${track.target}`);
  }
  console.log(
    `  timeline: speech ${speech.toFixed(1)}s + authored pauses ${(authoredPauses + intro + tail).toFixed(1)}s + rest ${extraTotal.toFixed(1)}s (+${perPause.toFixed(1)}s × ${eligible.length} pauses) = ${(speech + authoredPauses + intro + tail + extraTotal).toFixed(1)}s`,
  );

  // 3. Concatenate voice timeline as WAV.
  const silenceCache = new Map();
  const silenceWav = (seconds) => {
    const ms = Math.round(seconds * 1000);
    if (silenceCache.has(ms)) return silenceCache.get(ms);
    const file = path.join(work, `silence-${ms}.wav`);
    fs.writeFileSync(file, wav(Math.round((ms / 1000) * SR)));
    silenceCache.set(ms, file);
    return file;
  };
  const list = [];
  const push = (file) => list.push(`file '${file.replace(/'/g, "'\\''")}'`);
  push(silenceWav(intro));
  for (const p of placements) {
    push(p.wav);
    if (p.pause > 0.001) push(silenceWav(p.pause));
  }
  if (tail > 0) push(silenceWav(tail));
  const concatList = path.join(work, 'concat.txt');
  fs.writeFileSync(concatList, list.join('\n') + '\n');
  const voiceRaw = path.join(work, 'voice-raw.wav');
  ffmpeg(['-f', 'concat', '-safe', '0', '-i', concatList, '-c:a', 'pcm_s16le', voiceRaw]);
  const voiceDur = duration(voiceRaw);
  if (Math.abs(voiceDur - track.target) > 0.08) {
    console.warn(`  warn: voice timeline ${voiceDur.toFixed(2)}s vs target ${track.target}s`);
  }
  const voiceNorm = path.join(work, 'voice-norm.wav');
  ffmpeg(['-i', voiceRaw, '-af', 'loudnorm=I=-18:TP=-2:LRA=11', '-ar', String(SR), '-ac', '2', '-c:a', 'pcm_s16le', voiceNorm]);

  // 4. Prepare bed and mix.
  const bedRaw = path.join(CACHE_SYNTH, `bed-${track.bed}.wav`);
  if (!fs.existsSync(bedRaw)) throw new Error(`Missing bed ${bedRaw}; run synth first.`);
  const bedNorm = path.join(CACHE_SYNTH, `bed-${track.bed}.norm.wav`);
  if (!fs.existsSync(bedNorm) || flag('force-synth')) {
    ffmpeg(['-i', bedRaw, '-af', 'loudnorm=I=-35:TP=-6:LRA=7', '-ar', String(SR), '-ac', '2', '-c:a', 'pcm_s16le', bedNorm]);
  }
  const bedMix = path.join(work, 'bed-mix.wav');
  const bedFadeOut = track.sleep ? 14 : 7;
  ffmpeg([
    '-stream_loop', '-1', '-i', bedNorm, '-t', String(track.target),
    '-af', `afade=t=in:st=0:d=4,afade=t=out:st=${(track.target - bedFadeOut).toFixed(2)}:d=${bedFadeOut}`,
    '-ar', String(SR), '-ac', '2', '-c:a', 'pcm_s16le', bedMix,
  ]);

  const bell = path.join(CACHE_SYNTH, 'bell-single.wav');
  const openMs = Math.round((track.openBell ?? 0.6) * 1000);
  const finalFade = track.sleep ? 5 : 2.2;
  const closeMs = Math.round((tailStart + 0.6) * 1000);
  const bells = [`[2:a]volume=0.55,adelay=${openMs}|${openMs}[open]`];
  if (track.closeBell) bells.push(`[3:a]volume=0.46,adelay=${closeMs}|${closeMs}[close]`);
  const filter = [
    ...bells,
    `[0:a][1:a][open]${track.closeBell ? '[close]' : ''}amix=inputs=${2 + bells.length}:normalize=0:duration=longest[mixed]`,
    `[mixed]afade=t=in:st=0:d=0.3,afade=t=out:st=${(track.target - finalFade).toFixed(2)}:d=${finalFade}[out]`,
  ].join(';');
  const outMp3 = path.join(OUT_DIR, `${track.id}.mp3`);
  ffmpeg([
    '-i', voiceNorm, '-i', bedMix, '-i', bell, '-i', bell,
    '-filter_complex', filter,
    '-map', '[out]', '-t', String(track.target),
    '-ar', String(SR), '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '128k',
    '-metadata', `title=${track.title}`, '-metadata', 'artist=Yawn', '-metadata', 'album=Yawn',
    outMp3,
  ]);
  console.log(`  -> ${path.relative(ROOT, outMp3)} (${duration(outMp3).toFixed(2)}s, ${megabytes(outMp3)})`);

  // 5. Chapters.
  const chapters = segs.flatMap((s, i) => (s.chapter ? [{ t: i ? Math.round(placements[i].start) : 0, label: s.chapter }] : []));

  if (!flag('keep-work')) fs.rmSync(work, { recursive: true, force: true });

  return {
    id: track.id,
    pillar: track.pillar,
    title: track.title,
    shortTitle: track.shortTitle,
    hook: track.hook,
    description: track.description,
    when: track.when,
    duration: track.target,
    voiceName: v.name,
    audio: `/audio/guided/${track.id}.mp3`,
    chapters,
    sleep: !!track.sleep,
  };
}

if (!flag('skip-synth')) {
  console.log('[synth] preparing ambient beds and bells...');
  buildSounds({ force: flag('force-synth') });
}
await buildTracks(TRACKS, 'src/data/tracks.json', buildTrack);
