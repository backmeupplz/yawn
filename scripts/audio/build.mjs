// Records Yawn's own sessions: scripts.mjs -> ElevenLabs -> media/<id>.<hash>.m4a and catalogue/sessions.json.
//
//   node ~/code/ops/bin/vault-exec.mjs --item 'ElevenLabs API key' --field password --env ELEVENLABS_API_KEY -- \
//     node scripts/audio/build.mjs [--only=id1,id2] [--dry]      --dry counts what would be paid for
//   uv run scripts/audio/check.py [id ...]                       then: does the recording say what the script says?
//
// A chapter is one request, so the voice carries on from thought to thought like a person does; the answer is cut at
// the empty lines and the silences go in between. Requests are cached by content, nothing is paid for twice.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { SESSIONS, VOICES } from './scripts.mjs';
import { CACHE, ROOT, SR, duration, ffmpeg, flag, megabytes, only } from './lib.mjs';
import { buildSounds } from './synth.mjs';

const TTS = path.join(CACHE, 'tts');
const SYNTH = path.join(CACHE, 'synth');
const MEDIA = path.join(ROOT, 'media');
const CATALOGUE = path.join(ROOT, 'catalogue/sessions.json');
const MODEL = 'eleven_v4';
const ADDED = '2026-12-23';
const VOICE_LUFS = -20;
const BED_LUFS = { nsdr: -41, meditation: -41, hypnosis: -41, rain: -42, ocean: -42 };
// eleven_v4 has no speed setting and reads at the pace of an audiobook. Every thought is slowed down to the same pace
// (letters a second, pauses not counted), and its own pauses are made longer.
const PACE = 13;
const TEMPO = [0.76, 1];
const GAP = 1.3;
const GAP_MORE = 0.25;

for (const dir of [TTS, MEDIA]) fs.mkdirSync(dir, { recursive: true });

/** The script as chapters of { name, seed, parts: [{ text, pause }] }. */
function parse(text) {
  const chapters = [];
  for (const line of text.trim().split('\n')) {
    const heading = line.match(/^# (.+?)(?: @(\d+))?$/);
    if (heading) chapters.push({ name: heading[1], seed: Number(heading[2] ?? 1), parts: [] });
    else if (line.startsWith('~')) chapters.at(-1).parts.at(-1).pause = Number(line.slice(1));
    else chapters.at(-1).parts.push({ text: line, pause: 0 });
  }
  return chapters;
}

const request = (chapters, i) => ({
  text: chapters[i].parts.map((p) => p.text).join('\n\n'),
  model_id: MODEL,
  language_code: 'en',
  seed: chapters[i].seed,
  previous_text: chapters[i - 1]?.parts.at(-1).text,
  next_text: chapters[i + 1]?.parts[0].text,
  voice_settings: { stability: 0.8, similarity_boost: 0.8 },
});
const cached = (voice, body) => path.join(TTS, crypto.createHash('sha1').update(JSON.stringify([voice.id, body])).digest('hex').slice(0, 16));

async function speak(voice, body) {
  const file = cached(voice, body);
  if (!fs.existsSync(`${file}.json`)) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice.id}/with-timestamps?output_format=mp3_44100_192`, {
      method: 'POST',
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const { audio_base64: audio, alignment } = await res.json();
    fs.writeFileSync(`${file}.mp3`, Buffer.from(audio, 'base64'));
    fs.writeFileSync(`${file}.json`, JSON.stringify(alignment));
    console.log(`  ${res.headers.get('character-cost')} credits, ${body.text.length} characters: ${body.text.slice(0, 50)}…`);
  }
  return { mp3: `${file}.mp3`, alignment: JSON.parse(fs.readFileSync(`${file}.json`, 'utf8')) };
}

const RAW = ['-f', 'f32le', '-ar', String(SR), '-ac', '1'];
const pcm = (args, input) => {
  const out = execFileSync('ffmpeg', ['-v', 'error', ...args, ...RAW, '-'], { input: input && Buffer.from(input.buffer, input.byteOffset, input.byteLength), maxBuffer: 2 ** 30 });
  return new Float32Array(out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength));
};
/** Integrated loudness and true peak; a mono signal is measured the way it will sound, from both speakers. */
function loudness(args, input) {
  const { stderr } = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args, '-af', 'aformat=channel_layouts=stereo,pan=stereo|c0=c0|c1=c1,ebur128=peak=true', '-f', 'null', '-'], { input, encoding: 'utf8', maxBuffer: 2 ** 28 });
  const summary = stderr.slice(stderr.lastIndexOf('Summary:'));
  return { lufs: Number(summary.match(/I:\s+(-?[\d.]+)/)[1]), peak: Number(summary.match(/Peak:\s+(-?[\d.]+)/)[1]) };
}
const loudnessOf = (samples) => loudness(['-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-'], Buffer.from(Float32Array.from({ length: samples.length * 2 }, (_, i) => samples[i >> 1]).buffer));

const HOP = Math.round(SR / 100);
/** Level in dB of every 10 ms, over 30 ms. */
function levels(x) {
  const out = new Float32Array(Math.floor(x.length / HOP));
  for (let i = 0; i < out.length; i++) {
    let sum = 0, n = 0;
    for (let j = Math.max(0, (i - 1) * HOP); j < Math.min(x.length, (i + 2) * HOP); j += 2, n++) sum += x[j] * x[j];
    out[i] = 10 * Math.log10(sum / n + 1e-10);
  }
  return out;
}

/** The middle of the quietest 90 ms between two 10 ms steps. */
function quietest(db, from, to) {
  let best = from, low = Infinity;
  for (let i = Math.max(4, from); i < Math.min(db.length - 5, to); i++) {
    const sum = db.slice(i - 4, i + 5).reduce((a, b) => a + b, 0);
    if (sum < low) [best, low] = [i, sum];
  }
  return best;
}
const loudLevel = (db) => [...db].sort((a, b) => b - a)[Math.floor(db.length * 0.1)];
/** The pauses of a quarter of a second and longer, as [from, to] in steps of 10 ms. */
function pauses(db, below) {
  const found = [];
  let run = 0;
  for (let i = 0; i < db.length; i++) {
    if (db[i] < below) { run++; continue; }
    if (run >= 25) found.push([i - run, i]);
    run = 0;
  }
  return found;
}
function fade(x, seconds, { start = true, end = true } = {}) {
  const n = Math.min(Math.round(seconds * SR), x.length >> 1);
  for (let i = 0; i < n; i++) {
    if (start) x[i] *= i / n;
    if (end) x[x.length - 1 - i] *= i / n;
  }
  return x;
}
function join(pieces) {
  const out = new Float32Array(pieces.reduce((n, piece) => n + piece.length, 0));
  pieces.reduce((offset, piece) => (out.set(piece, offset), offset + piece.length), 0);
  return out;
}

/**
 * Where to cut: the middle of the pause at every empty line. The timestamps are up to a second out, and "Seven." alone has
 * a pause on either side. So all the punctuation is matched with all the pauses, in order, at the lowest cost.
 */
function lineBreaks(chars, times, silences) {
  const marks = [...chars.matchAll(/[.?!,]+(\s+)/g)].map((m) => ({
    time: times[m.index + m[0].length] * 100 - 15,
    line: m[1].includes('\n'),
    skip: m[1].includes('\n') ? Infinity : m[0].startsWith(',') ? 5 : 40,
  }));
  const cost = Array.from({ length: marks.length + 1 }, () => new Float64Array(silences.length + 1).fill(Infinity));
  const step = cost.map((row) => new Array(row.length));
  cost[0][0] = 0;
  for (let m = 0; m <= marks.length; m++) {
    for (let p = 0; p <= silences.length; p++) {
      const [a, b] = silences[p - 1] ?? [];
      const mark = marks[m - 1];
      const ways = [];
      if (m && p) ways.push([cost[m - 1][p - 1] + Math.abs((a + b) / 2 - mark.time) * 0.5 - (mark.line ? (b - a) * 0.5 : 0), 'match']);
      if (m) ways.push([cost[m - 1][p] + mark.skip, 'mark']);
      if (p) ways.push([cost[m][p - 1] + 15 + (b - a) * 0.5, 'pause']);
      for (const [c, way] of ways) if (c < cost[m][p]) { cost[m][p] = c; step[m][p] = way; }
    }
  }
  if (cost[marks.length][silences.length] === Infinity) throw new Error('A line has no pause after it, take another one');
  const found = [];
  for (let m = marks.length, p = silences.length; m || p;) {
    const way = step[m][p];
    if (way === 'match' && marks[m - 1].line) found.unshift((silences[p - 1][0] + silences[p - 1][1]) >> 1);
    if (way !== 'pause') m--;
    if (way !== 'mark') p--;
  }
  return found;
}

/** Cuts the parts of a chapter out of its recording: trimmed, slowed down, and with longer pauses between the sentences. */
function cut({ mp3, alignment }, parts) {
  const x = pcm(['-i', mp3, '-af', 'highpass=f=60']);
  const db = levels(x);
  const loud = loudLevel(db);
  const chars = alignment.characters.join('');
  if (chars !== parts.map((p) => p.text).join('\n\n')) throw new Error(`The alignment is of another text: ${chars.slice(0, 80)}`);
  const cuts = [0, ...lineBreaks(chars, alignment.character_start_times_seconds, pauses(db, loud - 30))];
  cuts.push(db.length);

  const pace = (level, text) => text.length / ((level.length - pauses(level, loud - 30).reduce((n, [a, b]) => n + b - a, 0)) / 100);
  const clips = parts.map((part, p) => {
    let from = cuts[p], to = cuts[p + 1];
    while (from < to && db[from] < loud - 38) from++;
    while (to > from && db[to - 1] < loud - 42) to--;
    from = Math.max(cuts[p], from - 6);
    to = Math.min(cuts[p + 1], to + 15);
    return { x: x.slice(from * HOP, to * HOP), pace: pace(db.slice(from, to), part.text) };
  });
  const usual = clips.map((c) => c.pace).sort((a, b) => a - b)[clips.length >> 1];
  return clips.map((clip, p) => {
    const tempo = Math.min(TEMPO[1], Math.max(TEMPO[0], PACE / (parts[p].text.length > 50 ? clip.pace : usual)));
    const slow = pcm([...RAW, '-i', '-', '-af', `atempo=${tempo.toFixed(3)}`], clip.x);
    const level = levels(slow);
    const pieces = [];
    let start = 0;
    for (const [a, b] of pauses(level, loud - 30)) {
      if (!a) continue;
      const middle = quietest(level, a + 4, b - 4);
      pieces.push(fade(slow.slice(start * HOP, middle * HOP), 0.015), new Float32Array(Math.round((((b - a) / 100) * (GAP - 1) + GAP_MORE) * SR)));
      start = middle;
    }
    pieces.push(fade(slow.slice(start * HOP), 0.015));
    return fade(join(pieces), 0.12, { start: false });
  });
}

async function record(session) {
  const voice = VOICES[session.voice];
  const target = session.minutes * 60;
  const chapters = parse(session.text);
  const words = JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n/sessions/en.json'), 'utf8'))[session.id];
  if (words?.chapters.join() !== chapters.map((c) => c.name).join()) console.warn(`  ${session.id}: the chapters in i18n/sessions/en.json have other names`);
  console.log(`${session.id}: ${voice.name}, ${session.minutes} min`);

  // 1. The voice, chapter by chapter, all at the same loudness.
  const parts = [];
  for (const [c, chapter] of chapters.entries()) {
    // The voice gets quieter toward the end of a long answer: every thought starts afresh at the same level.
    const clips = cut(await speak(voice, request(chapters, c)), chapter.parts);
    const strength = (x) => { const db = levels(x), top = loudLevel(db); const talk = db.filter((v) => v > top - 25); return 10 * Math.log10(talk.reduce((n, v) => n + 10 ** (v / 10), 0) / talk.length); };
    for (const clip of clips) { const gain = 10 ** (-strength(clip) / 20) * 0.1; clip.forEach((v, i) => { clip[i] = v * gain; }); }
    const gain = 10 ** ((VOICE_LUFS - loudnessOf(join(clips)).lufs) / 20);
    clips.forEach((clip, i) => parts.push({ ...chapter.parts[i], chapter: i ? undefined : c, clip: clip.map((s) => s * gain) }));
  }

  // 2. The silences, stretched alike to the exact length.
  const intro = target <= 120 ? 2.2 : 4;
  const tail = session.sleep ? 45 : target <= 120 ? 7 : 11;
  const speech = parts.reduce((n, p) => n + p.clip.length / SR, 0);
  const silence = parts.reduce((n, p) => n + p.pause, 0);
  const stretch = (target - intro - tail - speech) / silence;
  if (stretch < 0.6 || stretch > 1.5) throw new Error(`${session.id}: the silences would be stretched by ${stretch.toFixed(2)}`);
  const total = new Float32Array(target * SR);
  const chapterTimes = [];
  let t = intro;
  for (const p of parts) {
    total.set(p.clip, Math.round(t * SR));
    p.start = t;
    p.end = t += p.clip.length / SR;
    if (p.chapter !== undefined) chapterTimes.push(p.chapter ? Math.floor(p.start) : 0);
    t += p.pause * stretch;
  }
  const spoken = parts.reduce((n, p) => n + p.text.split(/\s+/).length, 0);
  console.log(`  ${speech.toFixed(0)} s of speech (${Math.round((spoken / speech) * 60)} words a minute), silences × ${stretch.toFixed(2)}`);

  // 3. The bed, the bells, and the file.
  const work = fs.mkdtempSync(path.join(CACHE, 'work-'));
  const voiceFile = path.join(work, 'voice.f32');
  fs.writeFileSync(voiceFile, Buffer.from(total.buffer));
  const bed = session.bed === undefined ? session.pillar : session.bed;
  const bedFile = bed && path.join(SYNTH, bed in { rain: 1, ocean: 1 } ? `ambient-${bed}.wav` : `bed-${bed}.wav`);
  const fade = session.sleep ? 30 : 8;
  const inputs = [...RAW, '-i', voiceFile, '-i', path.join(SYNTH, 'bell-single.wav')];
  if (bed) inputs.push('-stream_loop', '-1', '-i', bedFile);
  const close = Math.round((t + 2.5) * 1000);
  const filter = [
    '[0:a]pan=stereo|c0=c0|c1=c0[voice]',
    `[1:a]volume=0.4,asplit[b1][b2]`,
    '[b1]adelay=300:all=1[open]',
    session.sleep ? '[b2]anullsink' : `[b2]adelay=${close}:all=1[close]`,
    bed && `[2:a]volume=${(BED_LUFS[bed] - loudness(['-i', bedFile]).lufs).toFixed(2)}dB,atrim=0:${target},afade=t=in:d=5,afade=t=out:st=${target - fade}:d=${fade}[bed]`,
    `[voice][open]${session.sleep ? '' : '[close]'}${bed ? '[bed]' : ''}amix=inputs=${2 + (session.sleep ? 0 : 1) + (bed ? 1 : 0)}:normalize=0:duration=longest,` +
      `apad,atrim=0:${target},alimiter=limit=-3dB:level=disabled,afade=t=out:st=${target - 3}:d=3[out]`,
  ].filter(Boolean).join(';');
  const file = path.join(work, 'out.m4a');
  ffmpeg([
    ...inputs, '-filter_complex', filter, '-map', '[out]', '-t', String(target),
    '-ar', String(SR), '-ac', '2', '-c:a', 'aac_at', '-b:a', '96k', '-movflags', '+faststart', // aac_at: Apple's encoder, on a Mac only
    '-metadata', `title=${words?.title ?? session.id}`, '-metadata', 'artist=Yawn', '-metadata', 'album=Yawn', file,
  ]);
  const { lufs, peak } = loudness(['-i', file]);
  const sha256 = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const name = `${session.id}.${sha256.slice(0, 8)}.m4a`;
  for (const old of fs.readdirSync(MEDIA)) if (old.startsWith(`${session.id}.`)) fs.rmSync(path.join(MEDIA, old));
  fs.copyFileSync(file, path.join(MEDIA, name));
  fs.rmSync(work, { recursive: true });
  const seconds = duration(path.join(MEDIA, name));
  if (Math.abs(seconds - target) > 0.05) throw new Error(`${name} is ${seconds} s long, not ${target}`);
  if (peak > -2) throw new Error(`${name} peaks at ${peak} dB`);
  console.log(`  ${name}: ${seconds} s, ${megabytes(path.join(MEDIA, name))}, ${lufs} LUFS, peak ${peak} dB`);
  fs.writeFileSync(path.join(CACHE, `${session.id}.json`), JSON.stringify({ file: name, parts: parts.map(({ text, start, end }) => ({ text, start, end })) }));

  return {
    id: session.id, pillar: session.pillar, duration: target, sleep: !!session.sleep, source: 'yawn', voice: voice.name, ai: true,
    model: MODEL, language: 'en', added: ADDED, audio: { file: name, bytes: fs.statSync(path.join(MEDIA, name)).size, sha256 }, chapters: chapterTimes, license: null,
  };
}

const selected = SESSIONS.filter((s) => !only.length || only.includes(s.id));
if (!selected.length) throw new Error(`No session is called ${only.join(' or ')}`);
if (flag('dry')) {
  for (const { id, voice, text } of selected) {
    const missing = parse(text).map((_, i, all) => request(all, i)).filter((body) => !fs.existsSync(`${cached(VOICES[voice], body)}.json`));
    console.log(`${id}: ${missing.length} requests, ${missing.reduce((n, body) => n + body.text.length, 0)} characters to pay for`);
  }
} else {
  buildSounds();
  for (const session of selected) {
    const entry = await record(session);
    const list = JSON.parse(fs.readFileSync(CATALOGUE, 'utf8'));
    const i = list.findIndex((s) => s.id === entry.id);
    list.splice(i < 0 ? list.findLastIndex((s) => s.source === 'yawn') + 1 : i, i < 0 ? 0 : 1, entry);
    fs.writeFileSync(CATALOGUE, `${JSON.stringify(list, null, 2)}\n`);
  }
}
