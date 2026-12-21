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
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { TRACKS, VOICES } from './scripts.mjs';
import { buildSounds } from './synth.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const CACHE_TTS = path.join(__dirname, '.cache/tts');
const CACHE_SYNTH = path.join(__dirname, '.cache/synth');
const WORK = path.join(__dirname, '.cache/work');
const OUT_DIR = path.join(ROOT, 'public/audio/guided');
const META_FILE = path.join(ROOT, 'src/data/tracks.json');

const SR = 44100;
const TAU = Math.PI * 2;
const args = process.argv.slice(2);
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').replace('--only=', '').split(',').filter(Boolean);
const FORCE_SYNTH = args.includes('--force-synth');
const SKIP_SYNTH = args.includes('--skip-synth');
const KEEP_WORK = args.includes('--keep-work');

fs.mkdirSync(CACHE_TTS, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(path.dirname(META_FILE), { recursive: true });

function ffmpeg(a) {
  return execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function ffprobeDuration(file) {
  const out = execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file,
  ]);
  return parseFloat(out.toString().trim());
}

function writeWav(file, left, right) {
  const n = left.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 4, 40);
  let off = 44;
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(left[i] * 32767))), off);
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(right[i] * 32767))), off + 2);
    off += 4;
  }
  fs.writeFileSync(file, buf);
}

function wavDuration(file) {
  const buf = fs.readFileSync(file);
  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === 'data') return size / (SR * 4);
    off += 8 + size + (size % 2);
  }
  return parseFloat(ffprobeDuration(file));
}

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
  const wav = path.join(CACHE_TTS, `${hash}.wav`);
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
  if (!fs.existsSync(wav)) {
    ffmpeg(['-i', mp3, '-ar', String(SR), '-ac', '2', '-c:a', 'pcm_s16le', wav]);
  }
  return { mp3, wav, duration: wavDuration(wav), hash };
}

async function runPool(items, limit, worker) {
  let index = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index++;
      await worker(items[current], current);
    }
  });
  await Promise.all(runners);
}

function padZero(n, len = 2) {
  return String(n).padStart(len, '0');
}

async function buildTrack(track) {
  const v = VOICES[track.voice];
  const work = path.join(WORK, track.id);
  fs.mkdirSync(work, { recursive: true });
  console.log(`\n[track] ${track.id} — ${track.title} (${track.target}s, voice ${v.name})`);

  // 1. Fetch / decode every segment.
  const segs = [];
  for (let i = 0; i < track.segments.length; i++) {
    const s = track.segments[i];
    const res = await ttsSegment(track, s.text);
    segs.push({ ...s, ...res });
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
    const n = Math.round((ms / 1000) * SR);
    const file = path.join(work, `silence-${ms}.wav`);
    writeWav(file, new Float32Array(n), new Float32Array(n));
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
  const voiceDur = wavDuration(voiceRaw);
  if (Math.abs(voiceDur - track.target) > 0.08) {
    console.warn(`  warn: voice timeline ${voiceDur.toFixed(2)}s vs target ${track.target}s`);
  }
  const voiceNorm = path.join(work, 'voice-norm.wav');
  ffmpeg(['-i', voiceRaw, '-af', 'loudnorm=I=-18:TP=-2:LRA=11', '-ar', String(SR), '-ac', '2', '-c:a', 'pcm_s16le', voiceNorm]);

  // 4. Prepare bed and mix.
  const bedRaw = path.join(CACHE_SYNTH, `bed-${track.bed}.wav`);
  if (!fs.existsSync(bedRaw)) throw new Error(`Missing bed ${bedRaw}; run synth first.`);
  const bedNorm = path.join(CACHE_SYNTH, `bed-${track.bed}.norm.wav`);
  if (!fs.existsSync(bedNorm) || FORCE_SYNTH) {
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
  let outLabel;
  if (track.closeBell) {
    const closeAt = tailStart + 0.6;
    const closeMs = Math.round(closeAt * 1000);
    const filter = [
      `[2:a]asplit=2[bo][bc]`,
      `[bo]volume=0.55,adelay=${openMs}|${openMs}[bod]`,
      `[bc]volume=0.46,adelay=${closeMs}|${closeMs}[bcd]`,
      `[0:a][1:a][bod][bcd]amix=inputs=4:normalize=0:duration=longest[mixed]`,
      `[mixed]afade=t=in:st=0:d=0.3,afade=t=out:st=${(track.target - finalFade).toFixed(2)}:d=${finalFade}[out]`,
    ].join(';');
    outLabel = filter;
  } else {
    const filter = [
      `[2:a]volume=0.55,adelay=${openMs}|${openMs}[bod]`,
      `[0:a][1:a][bod]amix=inputs=3:normalize=0:duration=longest[mixed]`,
      `[mixed]afade=t=in:st=0:d=0.3,afade=t=out:st=${(track.target - finalFade).toFixed(2)}:d=${finalFade}[out]`,
    ].join(';');
    outLabel = filter;
  }
  const outMp3 = path.join(OUT_DIR, `${track.id}.mp3`);
  ffmpeg([
    '-i', voiceNorm, '-i', bedMix, '-i', bell,
    '-filter_complex', outLabel,
    '-map', '[out]', '-t', String(track.target),
    '-ar', String(SR), '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '128k',
    '-metadata', `title=${track.title}`, '-metadata', 'artist=Yawn', '-metadata', 'album=Yawn',
    outMp3,
  ]);
  const finalDur = ffprobeDuration(outMp3);
  console.log(`  -> ${path.relative(ROOT, outMp3)} (${finalDur.toFixed(2)}s, ${(fs.statSync(outMp3).size / 1024 / 1024).toFixed(1)} MB)`);

  // 5. Chapters.
  const chapters = [];
  for (const s of segs) {
    if (s.chapter) {
      const start = s === segs[0] ? 0 : placements[segs.indexOf(s)].start;
      chapters.push({ t: Math.round(start), label: s.chapter });
    }
  }

  if (!KEEP_WORK) fs.rmSync(work, { recursive: true, force: true });

  return {
    id: track.id,
    pillar: track.pillar,
    title: track.title,
    shortTitle: track.shortTitle,
    tag: track.tag,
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

async function main() {
  if (!SKIP_SYNTH) {
    console.log('[synth] preparing ambient beds and bells...');
    buildSounds({ force: FORCE_SYNTH });
  }
  fs.mkdirSync(WORK, { recursive: true });

  const selected = ONLY.length ? TRACKS.filter((t) => ONLY.includes(t.id)) : TRACKS;
  if (!selected.length) throw new Error(`No tracks matched --only=${ONLY.join(',')}`);

  // Pre-fetch all missing TTS segments in parallel (max 3 in flight).
  const jobs = [];
  for (const track of selected) {
    for (const s of track.segments) {
      const v = VOICES[track.voice];
      const hash = segHash(track, s.text);
      if (!fs.existsSync(path.join(CACHE_TTS, `${hash}.wav`))) jobs.push({ track, text: s.text });
    }
  }
  if (jobs.length) {
    console.log(`[tts] generating ${jobs.length} new narration segments...`);
    let done = 0;
    await runPool(jobs, 3, async ({ track, text }) => {
      await ttsSegment(track, text);
      done++;
      if (done % 10 === 0 || done === jobs.length) console.log(`  ${done}/${jobs.length} segments ready`);
    });
  } else {
    console.log('[tts] all narration segments are cached');
  }

  const existing = fs.existsSync(META_FILE) ? JSON.parse(fs.readFileSync(META_FILE, 'utf8')) : [];
  const byId = new Map(existing.map((t) => [t.id, t]));
  for (const track of selected) {
    const meta = await buildTrack(track);
    byId.set(meta.id, meta);
  }
  const ordered = TRACKS.map((t) => byId.get(t.id)).filter(Boolean);
  fs.writeFileSync(META_FILE, JSON.stringify(ordered, null, 2) + '\n');
  console.log(`\n[done] wrote ${ordered.length} tracks to ${path.relative(ROOT, META_FILE)}`);

  // Drop work dir if empty.
  try {
    if (!KEEP_WORK && fs.existsSync(WORK) && fs.readdirSync(WORK).length === 0) fs.rmdirSync(WORK);
  } catch {}
}

main().catch((err) => {
  console.error('\n[error]', err.stack || err.message || err);
  process.exit(1);
});
