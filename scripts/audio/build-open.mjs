// Fetch, verify and prepare the openly licensed human recordings.
//
//   node scripts/audio/build-open.mjs [--only=id1,id2] [--force]
//
// Downloads are cached under scripts/audio/.cache/open, so re-running is cheap.
// Outputs MP3s in public/audio/open/*.mp3 and metadata in src/data/open-tracks.json.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { OPEN_SOURCES, HELLO_DOGGO_ZIP } from './open-sources.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const CACHE = path.join(__dirname, '.cache/open');
const SRC_DIR = path.join(CACHE, 'src');
const WORK = path.join(CACHE, 'work');
const DOGGO_DIR = path.join(CACHE, 'hellodoggo');
const OUT_DIR = path.join(ROOT, 'public/audio/open');
const META_FILE = path.join(ROOT, 'src/data/open-tracks.json');

const args = process.argv.slice(2);
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').replace('--only=', '').split(',').filter(Boolean);
const FORCE = args.includes('--force');
const TARGET_I = -19;
const TARGET_TP = -1.5;
const TARGET_LRA = 13;

for (const d of [SRC_DIR, WORK, DOGGO_DIR, OUT_DIR, path.dirname(META_FILE)]) fs.mkdirSync(d, { recursive: true });

function ffmpeg(argsArr, opts = {}) {
  const res = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...argsArr], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
  if (res.status !== 0) {
    throw new Error(`ffmpeg failed (${res.status}): ${argsArr.join(' ')}\n${(res.stderr || '').slice(-1500)}`);
  }
  return res;
}

function ffprobeDuration(file) {
  return parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim());
}

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

async function download(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) return;
  console.log(`  download ${url.slice(0, 96)}...`);
  const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'YawnApp/0.1 (audio build)' } });
  if (!res.ok) throw new Error(`download failed ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const tmp = dest + '.part';
  fs.writeFileSync(tmp, buf);
  fs.renameSync(tmp, dest);
}

// RNNoise speech denoiser model (somnolent-hogwash, BSD-3-Clause, GregorR/rnnoise-models).
const RNNOISE_DIR = path.join(__dirname, '.cache/rnnoise');
const RNNOISE_MODEL = path.join(RNNOISE_DIR, 'sh.rnnn');
const RNNOISE_URL = 'https://raw.githubusercontent.com/GregorR/rnnoise-models/master/somnolent-hogwash-2018-09-01/sh.rnnn';
const RNNOISE_SHA256 = '70bb6685eb0c2a1d18e2918dca3fbfbd39317010b1802eb1b6ea73a92f3fdec0';

async function ensureRnnoiseModel() {
  if (fs.existsSync(RNNOISE_MODEL) && sha256File(RNNOISE_MODEL) === RNNOISE_SHA256) return RNNOISE_MODEL;
  fs.mkdirSync(RNNOISE_DIR, { recursive: true });
  console.log('  download RNNoise model sh.rnnn...');
  await download(RNNOISE_URL, RNNOISE_MODEL);
  const hash = sha256File(RNNOISE_MODEL);
  if (hash !== RNNOISE_SHA256) throw new Error(`RNNoise model hash mismatch: ${hash}`);
  return RNNOISE_MODEL;
}

async function ensureSource(info) {
  if (info.downloadUrl) {
    const dest = path.join(SRC_DIR, `${info.id}.${info.ext}`);
    await download(info.downloadUrl, dest);
    return dest;
  }
  if (info.source?.type === 'hellodoggo') {
    const zip = path.join(DOGGO_DIR, 'collection.zip');
    const extracted = path.join(DOGGO_DIR, 'Hello Doggo - Meditation Collection');
    if (!fs.existsSync(extracted) || FORCE) {
      await download(HELLO_DOGGO_ZIP, zip);
      execFileSync('unzip', ['-o', '-q', zip, '-d', DOGGO_DIR]);
    }
    const file = path.join(extracted, info.source.file);
    if (!fs.existsSync(file)) throw new Error(`Missing Hello Doggo file ${file}`);
    return file;
  }
  throw new Error(`No source for ${info.id}`);
}

function parseLoudnormJson(stderr) {
  const matches = stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/g);
  if (!matches?.length) throw new Error('Could not parse loudnorm output:\n' + stderr.slice(-1000));
  return JSON.parse(matches[matches.length - 1]);
}

function measure(file) {
  const res = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], {
    encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
  });
  const s = res.stderr || '';
  const tail = s.slice(s.lastIndexOf('Integrated loudness'));
  const i = parseFloat((tail.match(/I:\s+(-?[\d.]+)\s+LUFS/) || [])[1]);
  const lra = parseFloat((tail.match(/LRA:\s+([\d.]+)\s+LU/) || [])[1]);
  const peak = parseFloat((tail.match(/Peak:\s+(-?[\d.]+)\s+dBFS/) || [])[1]);
  return { i, lra, peak };
}

async function buildOne(info) {
  console.log(`\n[open] ${info.id} — ${info.title}`);
  const source = await ensureSource(info);
  const sourceHash = sha256File(source);
  const outMp3 = path.join(OUT_DIR, `${info.id}.mp3`);
  const trimWav = path.join(WORK, `${info.id}.wav`);

  // Decode to a consistent WAV. Human recordings with audible room tone/hiss
  // get a pass through RNNoise first, so trailing-noise trimming and loudness
  // normalization see a clean signal. Clean studio recordings are untouched.
  const filters = ['aresample=44100', 'aformat=channel_layouts=stereo'];
  if (info.denoise) {
    const model = await ensureRnnoiseModel();
    filters.push(`arnndn=model=${model}:mix=1`);
    console.log('  denoise RNNoise (sh.rnnn)');
  }
  if (info.trim) {
    filters.push(
      'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.3',
      'areverse',
      'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.7',
      'areverse',
    );
  }
  ffmpeg(['-y', '-i', source, '-af', filters.join(','), '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', trimWav]);
  const preDur = ffprobeDuration(trimWav);
  const preStats = measure(trimWav);
  console.log(`  source ${path.basename(source)} (${(fs.statSync(source).size / 1048576).toFixed(1)} MB) -> cleaned ${preDur.toFixed(1)}s, ${preStats.i} LUFS, peak ${preStats.peak} dBFS`);

  if (!fs.existsSync(outMp3) || FORCE) {
    // Two-pass EBU R128 normalization to a consistent, gentle spoken-word level.
    const pass1 = ffmpeg(['-i', trimWav, '-af', `loudnorm=I=${TARGET_I}:TP=${TARGET_TP}:LRA=${TARGET_LRA}:print_format=json`, '-f', 'null', '-']);
    const m = parseLoudnormJson(pass1.stderr);
    // loudnorm's dynamic mode can overshoot its true-peak target after MP3 encoding;
    // a gentle sample-peak limiter keeps every open track safely below -1 dBTP.
    const af = [
      `loudnorm=I=${TARGET_I}:TP=${TARGET_TP}:LRA=${TARGET_LRA}`,
      `measured_I=${m.input_i}`, `measured_TP=${m.input_tp}`, `measured_LRA=${m.input_lra}`,
      `measured_thresh=${m.input_thresh}`, `offset=${m.target_offset}`, 'linear=true', 'print_format=summary',
    ].join(':') + ',alimiter=limit=-1.5dB:level=disabled';
    const res = ffmpeg([
      '-y', '-i', trimWav, '-af', af, '-ar', '44100', '-ac', '2',
      '-c:a', 'libmp3lame', '-b:a', '112k',
      '-metadata', `title=${info.title}`, '-metadata', `artist=${info.narrator}`, '-metadata', 'album=Yawn',
      outMp3,
    ]);
    const summary = (res.stderr || '').split('\n').filter((l) => /Normalization Type|Output Integrated|Output True Peak|Output LRA/.test(l)).map((l) => l.trim()).join(' | ');
    console.log(`  normalized: ${summary || 'done'}`);
  } else {
    console.log('  output exists, reusing (use --force to re-encode)');
  }
  const outStats = measure(outMp3);
  const duration = ffprobeDuration(outMp3);
  console.log(`  -> ${path.relative(ROOT, outMp3)} (${duration.toFixed(1)}s, ${(fs.statSync(outMp3).size / 1048576).toFixed(1)} MB, ${outStats.i} LUFS, peak ${outStats.peak} dBFS)`);
  fs.rmSync(trimWav, { force: true });

  return {
    id: info.id,
    pillar: info.pillar,
    order: info.order,
    title: info.title,
    shortTitle: info.shortTitle,
    tag: info.tag,
    hook: info.hook,
    description: info.description,
    when: info.when,
    narrator: info.narrator,
    duration: Number(duration.toFixed(2)),
    audio: `/audio/open/${info.id}.mp3`,
    chapters: [],
    sleep: info.tag === 'Sleep',
    source: 'open',
    note: info.note || null,
    license: info.license,
    sourceSha256: sourceHash,
  };
}

async function main() {
  const selected = ONLY.length ? OPEN_SOURCES.filter((s) => ONLY.includes(s.id)) : OPEN_SOURCES;
  if (!selected.length) throw new Error(`No open tracks matched --only=${ONLY.join(',')}`);
  const existing = fs.existsSync(META_FILE) ? JSON.parse(fs.readFileSync(META_FILE, 'utf8')) : [];
  const byId = new Map(existing.map((t) => [t.id, t]));
  for (const info of selected) {
    const meta = await buildOne(info);
    byId.set(meta.id, meta);
  }
  const ordered = OPEN_SOURCES.map((s) => byId.get(s.id)).filter(Boolean);
  fs.writeFileSync(META_FILE, JSON.stringify(ordered, null, 2) + '\n');
  fs.rmSync(WORK, { recursive: true, force: true });
  console.log(`\n[done] wrote ${ordered.length} open tracks to ${path.relative(ROOT, META_FILE)}`);
}

main().catch((err) => {
  console.error('\n[error]', err.stack || err.message || err);
  process.exit(1);
});
