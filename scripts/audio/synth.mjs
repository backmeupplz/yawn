// Local sound design for Yawn: ambient beds for guided sessions, loopable
// ambiences for the unguided timer, and soft singing-bowl cues.
// Everything here is synthesized from scratch so the app ships with no
// third-party music or sample licensing.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CACHE, ROOT, SR, ffmpeg, loudness, wav } from './lib.mjs';

const SYNTH_DIR = path.join(CACHE, 'synth');
const PUBLIC_BELLS = path.join(ROOT, 'public/audio/bells');
const PUBLIC_LOOPS = path.join(ROOT, 'public/audio/loops');
/** Samples in one frame of an mp3. */
const FRAME = 1152;

const TAU = Math.PI * 2;
let FORCE = process.argv.includes('--force');

fs.mkdirSync(SYNTH_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_BELLS, { recursive: true });
fs.mkdirSync(PUBLIC_LOOPS, { recursive: true });

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function writeWav(file, left, right) {
  const n = left.length;
  const buf = wav(n);
  const rand = mulberry32(12345);
  let off = 44;
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, left[i] + (rand() - 0.5) / 32768));
    const r = Math.max(-1, Math.min(1, right[i] + (rand() - 0.5) / 32768));
    buf.writeInt16LE(Math.round(l * 32767), off);
    buf.writeInt16LE(Math.round(r * 32767), off + 2);
    off += 4;
  }
  fs.writeFileSync(file, buf);
}

function normalize(left, right, peak = 0.6) {
  let max = 0;
  for (let i = 0; i < left.length; i++) {
    const a = Math.abs(left[i]);
    const b = Math.abs(right[i]);
    if (a > max) max = a;
    if (b > max) max = b;
  }
  if (max === 0) return;
  const g = peak / max;
  for (let i = 0; i < left.length; i++) {
    left[i] *= g;
    right[i] *= g;
  }
}

// Render `seconds + fade` of raw audio, then crossfade the tail over the head
// so the resulting buffer loops without a seam. Noise needs `power`: unlike a
// tone, its two halves do not add up, and a straight crossfade dips by 3 dB.
function looped(seconds, fade, fill, power = 1) {
  const L = Math.round(seconds * SR);
  const F = Math.round(fade * SR);
  const rawL = new Float32Array(L + F);
  const rawR = new Float32Array(L + F);
  fill(rawL, rawR);
  const outL = new Float32Array(L);
  const outR = new Float32Array(L);
  for (let i = 0; i < L; i++) {
    if (i < F) {
      const a = (i / F) ** power;
      const b = (1 - i / F) ** power;
      outL[i] = rawL[i] * a + rawL[L + i] * b;
      outR[i] = rawR[i] * a + rawR[L + i] * b;
    } else {
      outL[i] = rawL[i];
      outR[i] = rawR[i];
    }
  }
  return { left: outL, right: outR, L, F, rawL, rawR };
}

/* ------------------------------------------------------------------ */
/* Ambient beds for guided tracks                                      */
/* ------------------------------------------------------------------ */

const NOTE = {
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, B2: 123.47,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, Csharp4: 277.18, D4: 293.66, Dsharp4: 311.13, E4: 329.63, F4: 349.23,
  Fsharp4: 369.99, G4: 392.0, Gsharp4: 415.3, A4: 440.0, B4: 493.88, C5: 523.25,
  Bb3: 233.08, Eb3: 155.56,
};

const BEDS = {
  // Warm late-afternoon major add9 pad.
  nsdr: {
    key: 'D major add9',
    seconds: 180,
    fade: 10,
    seed: 11,
    noise: { fc: 620, amp: 0.055, cycles: 3, phase: 0.4 },
    air: { fc: 2400, amp: 0.012, cycles: 5, phase: 1.1 },
    voices: [
      { f: NOTE.D2, amp: 0.5, pan: 0.5, cycles: 2, phase: 0.0, floor: 0.7 },
      { f: NOTE.A2, amp: 0.36, pan: 0.32, cycles: 3, phase: 1.4, floor: 0.45 },
      { f: NOTE.D3, amp: 0.26, pan: 0.68, cycles: 4, phase: 2.2, floor: 0.35 },
      { f: NOTE.Fsharp4 / 2, amp: 0.2, pan: 0.4, cycles: 5, phase: 0.7, floor: 0.2 },
      { f: NOTE.A3, amp: 0.15, pan: 0.6, cycles: 3, phase: 3.4, floor: 0.15 },
      { f: NOTE.Csharp4, amp: 0.085, pan: 0.3, cycles: 4, phase: 4.1, floor: 0.02, pow: 2 },
      { f: NOTE.E4, amp: 0.06, pan: 0.75, cycles: 5, phase: 5.0, floor: 0.0, pow: 3 },
    ],
  },
  // Brighter, airy E major add9 pad for meditation.
  meditation: {
    key: 'E major add9',
    seconds: 180,
    fade: 10,
    seed: 23,
    noise: { fc: 900, amp: 0.05, cycles: 4, phase: 1.2 },
    air: { fc: 3200, amp: 0.016, cycles: 6, phase: 0.3 },
    voices: [
      { f: NOTE.E2, amp: 0.42, pan: 0.5, cycles: 2, phase: 0.2, floor: 0.6 },
      { f: NOTE.B2, amp: 0.32, pan: 0.36, cycles: 3, phase: 1.9, floor: 0.4 },
      { f: NOTE.E3, amp: 0.22, pan: 0.64, cycles: 4, phase: 2.8, floor: 0.3 },
      { f: NOTE.Gsharp4 / 2, amp: 0.16, pan: 0.42, cycles: 5, phase: 0.9, floor: 0.15 },
      { f: NOTE.B3, amp: 0.12, pan: 0.7, cycles: 3, phase: 3.1, floor: 0.1 },
      { f: NOTE.Dsharp4, amp: 0.07, pan: 0.28, cycles: 4, phase: 4.4, floor: 0.0, pow: 2 },
      { f: NOTE.Fsharp4, amp: 0.055, pan: 0.62, cycles: 5, phase: 5.3, floor: 0.0, pow: 3 },
    ],
  },
  // Deep, slow C minor add9 drone for hypnosis.
  hypnosis: {
    key: 'C minor add9',
    seconds: 180,
    fade: 12,
    seed: 37,
    noise: { fc: 320, amp: 0.06, cycles: 2, phase: 0.8 },
    air: { fc: 1400, amp: 0.01, cycles: 3, phase: 2.0 },
    voices: [
      { f: NOTE.C2, amp: 0.56, pan: 0.5, cycles: 1, phase: 0.0, floor: 0.8 },
      { f: NOTE.G2, amp: 0.34, pan: 0.38, cycles: 2, phase: 1.6, floor: 0.55 },
      { f: NOTE.C3, amp: 0.24, pan: 0.64, cycles: 3, phase: 2.7, floor: 0.35 },
      { f: NOTE.Eb3, amp: 0.15, pan: 0.45, cycles: 2, phase: 4.0, floor: 0.18 },
      { f: NOTE.G3, amp: 0.11, pan: 0.6, cycles: 3, phase: 0.5, floor: 0.08, pow: 2 },
      { f: NOTE.D4, amp: 0.055, pan: 0.3, cycles: 4, phase: 5.1, floor: 0.0, pow: 3 },
      { f: NOTE.Bb3, amp: 0.045, pan: 0.72, cycles: 3, phase: 3.2, floor: 0.0, pow: 2 },
    ],
  },
};

function renderBed(name) {
  const spec = BEDS[name];
  const outFile = path.join(SYNTH_DIR, `bed-${name}.wav`);
  if (fs.existsSync(outFile) && !FORCE) return outFile;
  console.log(`[synth] bed ${name} (${spec.key})`);
  const seconds = spec.seconds;
  const fade = spec.fade;
  const rand = mulberry32(spec.seed);
  const voices = spec.voices.map((v, idx) => ({
    ...v,
    detune: 1 + (idx % 2 === 0 ? 1 : -1) * (0.0008 + 0.0004 * idx),
    detuneAmp: 0.42,
    detunePhase: rand() * TAU,
    harmonicAmp: 0.16,
    padPhase: rand() * TAU,
  }));

  const { left, right } = looped(seconds, fade, (rawL, rawR) => {
    const n = rawL.length;
    // Noise filter states (two cascaded one-pole lowpasses + a highpass).
    const mkFilter = (fc) => {
      const a = 1 - Math.exp((-TAU * fc) / SR);
      return { a, s1: 0, s2: 0, h: 0 };
    };
    const nfL = mkFilter(spec.noise.fc);
    const nfR = mkFilter(spec.noise.fc);
    const afL = mkFilter(spec.air.fc);
    const afR = mkFilter(spec.air.fc);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let l = 0;
      let r = 0;
      for (const v of voices) {
        const lfo = 0.5 + 0.5 * Math.sin((TAU * v.cycles * t) / seconds + v.phase);
        const env = v.floor + (1 - v.floor) * (v.pow ? Math.pow(lfo, v.pow) : lfo);
        const w = TAU * v.f * t + v.padPhase;
        const osc =
          Math.sin(w) +
          v.harmonicAmp * Math.sin(2 * w + 0.3) +
          v.detuneAmp * Math.sin(TAU * v.f * v.detune * t + v.detunePhase);
        const sig = v.amp * env * osc;
        const panAngle = (v.pan * Math.PI) / 2;
        l += sig * Math.cos(panAngle);
        r += sig * Math.sin(panAngle);
      }
      // soft filtered noise: breath of the room
      const whiteL = rand() * 2 - 1;
      const whiteR = rand() * 2 - 1;
      nfL.s1 += nfL.a * (whiteL - nfL.s1);
      nfL.s2 += nfL.a * (nfL.s1 - nfL.s2);
      nfR.s1 += nfR.a * (whiteR - nfR.s1);
      nfR.s2 += nfR.a * (nfR.s1 - nfR.s2);
      const nEnv = 0.6 + 0.4 * Math.sin((TAU * spec.noise.cycles * t) / seconds + spec.noise.phase);
      l += nfL.s2 * spec.noise.amp * 9 * nEnv;
      r += nfR.s2 * spec.noise.amp * 9 * nEnv;
      // a little high air
      afL.s1 += afL.a * (whiteL - afL.s1);
      afL.s2 += afL.a * (afL.s1 - afL.s2);
      afR.s1 += afR.a * (whiteR - afR.s1);
      afR.s2 += afR.a * (afR.s1 - afR.s2);
      const aEnv = 0.5 + 0.5 * Math.sin((TAU * spec.air.cycles * t) / seconds + spec.air.phase);
      l += afL.s2 * spec.air.amp * 9 * aEnv;
      r += afR.s2 * spec.air.amp * 9 * aEnv;
      rawL[i] = l;
      rawR[i] = r;
    }
  });
  normalize(left, right, 0.62);
  writeWav(outFile, left, right);
  return outFile;
}

/* ------------------------------------------------------------------ */
/* Loopable ambiences for the unguided timer                           */
/* ------------------------------------------------------------------ */

function renderAmbient(name, seconds, fade, peak, fill) {
  const rawFile = path.join(SYNTH_DIR, `ambient-${name}.wav`);
  if (fs.existsSync(rawFile) && !FORCE) return rawFile;
  console.log(`[synth] ambient ${name}`);
  // A whole number of mp3 frames, or the file could not end where it begins.
  const { left, right } = looped((Math.round((seconds * SR) / FRAME) * FRAME) / SR, fade, fill, 0.5);
  normalize(left, right, peak);
  writeWav(rawFile, left, right);
  return rawFile;
}

function rainFill(rawL, rawR) {
  const n = rawL.length;
  const rand = mulberry32(101);
  // per-channel lowpass & highpass states
  const mk = () => ({ lp1: 0, lp2: 0, hp: 0, prev: 0, rum: 0 });
  const L = mk();
  const R = mk();
  const aLp = 1 - Math.exp((-TAU * 4200) / SR);
  const aHp = Math.exp((-TAU * 420) / SR);
  const aRum = 1 - Math.exp((-TAU * 180) / SR);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const wl = rand() * 2 - 1;
    const wr = rand() * 2 - 1;
    L.lp1 += aLp * (wl * 0.55 - L.lp1);
    L.lp2 += aLp * (L.lp1 - L.lp2);
    L.hp = aHp * (L.hp + L.lp2 - L.prev);
    L.prev = L.lp2;
    R.lp1 += aLp * (wr * 0.55 - R.lp1);
    R.lp2 += aLp * (R.lp1 - R.lp2);
    R.hp = aHp * (R.hp + R.lp2 - R.prev);
    R.prev = R.lp2;
    L.rum += aRum * (wl - L.rum);
    R.rum += aRum * (wr - R.rum);
    const gust = 0.86 + 0.14 * Math.sin((TAU * t) / 11 + 0.3) + 0.06 * Math.sin((TAU * t) / 4.3);
    rawL[i] = (L.hp * 1.15 + L.rum * 0.55) * gust;
    rawR[i] = (R.hp * 1.15 + R.rum * 0.55) * gust;
  }
  // Droplets: thousands of tiny, randomly panned resonances.
  const drops = Math.round((n / SR) * 38);
  for (let d = 0; d < drops; d++) {
    const start = Math.floor(rand() * (n - SR * 0.08));
    const f = 850 + rand() * 2300;
    const amp = 0.035 + rand() * 0.12;
    const dur = 0.008 + rand() * 0.03;
    const pan = rand();
    const len = Math.round(dur * SR);
    const gl = Math.cos((pan * Math.PI) / 2);
    const gr = Math.sin((pan * Math.PI) / 2);
    for (let j = 0; j < len; j++) {
      const e = Math.exp(-j / (len * 0.28)) * Math.sin((TAU * f * j) / SR);
      rawL[start + j] += amp * e * gl;
      rawR[start + j] += amp * e * gr;
    }
  }
  // Very light hiss on top for distance.
  const hissA = 1 - Math.exp((-TAU * 7000) / SR);
  let hissL = 0;
  let hissR = 0;
  for (let i = 0; i < n; i++) {
    hissL += hissA * (rand() * 2 - 1 - hissL);
    hissR += hissA * (rand() * 2 - 1 - hissR);
    rawL[i] += hissL * 0.015;
    rawR[i] += hissR * 0.015;
  }
}

function oceanFill(rawL, rawR) {
  const n = rawL.length;
  const rand = mulberry32(202);
  const mk = (fc) => {
    const a = 1 - Math.exp((-TAU * fc) / SR);
    return { a, a1: 0, a2: 0, b1: 0, b2: 0, c1: 0 };
  };
  const FL = mk(620);
  const FR = mk(620);
  const HL = mk(2600);
  const HR = mk(2600);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const wl = rand() * 2 - 1;
    const wr = rand() * 2 - 1;
    FL.a1 += FL.a * (wl - FL.a1);
    FL.a2 += FL.a * (FL.a1 - FL.a2);
    FR.a1 += FR.a * (wr - FR.a1);
    FR.a2 += FR.a * (FR.a1 - FR.a2);
    HL.a1 += HL.a * (wl - HL.a1);
    HL.a2 += HL.a * (HL.a1 - HL.a2);
    HR.a1 += HR.a * (wr - HR.a1);
    HR.a2 += HR.a * (HR.a1 - HR.a2);
    // Two overlapping swell cycles so the tide never feels mechanical. Both fit into the loop's 81 seconds.
    const s1 = Math.pow(0.5 - 0.5 * Math.cos((TAU * (t + 1.2)) / 9.0), 1.7);
    const s2 = Math.pow(0.5 - 0.5 * Math.cos((TAU * (t + 3.4)) / 13.5), 2.2) * 0.45;
    const swell = 0.34 + 0.66 * Math.min(1, s1 + s2);
    const foam = Math.pow(Math.max(0, s1 - 0.45) / 0.55, 2);
    rawL[i] = FL.a2 * 2.4 * swell + HL.a2 * 0.65 * foam;
    rawR[i] = FR.a2 * 2.4 * swell + HR.a2 * 0.65 * foam;
  }
}

function humFill(rawL, rawR) {
  const n = rawL.length;
  const rand = mulberry32(303);
  const a = 1 - Math.exp((-TAU * 240) / SR);
  let l1 = 0, l2 = 0, r1 = 0, r2 = 0;
  let brL = 0, brR = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const wl = rand() * 2 - 1;
    const wr = rand() * 2 - 1;
    // integrated (brown-ish) noise with leak
    brL = brL * 0.997 + wl * 0.09;
    brR = brR * 0.997 + wr * 0.09;
    l1 += a * (brL - l1);
    l2 += a * (l1 - l2);
    r1 += a * (brR - r1);
    r2 += a * (r1 - r2);
    const breathe = 0.8 + 0.2 * Math.sin((TAU * t) / 12 + 0.4);
    rawL[i] = l2 * 2.6 * breathe + 0.02 * Math.sin(TAU * 55 * t + 0.1 * Math.sin(TAU * t / 7));
    rawR[i] = r2 * 2.6 * breathe + 0.02 * Math.sin(TAU * 55.15 * t + 0.3 * Math.sin(TAU * t / 8));
  }
}

/**
 * An mp3 whose last frame goes on in its first, so any number of copies in a row is one unbroken sound. The loop is
 * encoded three times over and only the frames of the middle one are kept: nothing of the encoder's start or end is in
 * them. No header or tag either, which would be a hole at every repeat, and no bits borrowed from the frame before.
 * One gain for the whole loop, as a normalizer that follows the sound ends on another level than it begins with.
 */
function encodeAmbient(name, rawFile) {
  const out = path.join(PUBLIC_LOOPS, `${name}.mp3`);
  if (fs.existsSync(out) && !FORCE) return;
  const { lufs, peak } = loudness(['-i', rawFile]);
  const frames = (fs.statSync(rawFile).size - 44) / 4 / FRAME;
  ffmpeg([
    '-stream_loop', '2', '-i', rawFile,
    '-af', `volume=${Math.min(-22 - lufs, -2.5 - peak)}dB`,
    '-c:a', 'libmp3lame', '-b:a', '112k', '-reservoir', '0',
    '-bsf:a', `noise=drop=lt(n\\,${frames})+gte(n\\,${2 * frames})`,
    '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0',
    out,
  ]);
}

/* ------------------------------------------------------------------ */
/* Bells                                                               */
/* ------------------------------------------------------------------ */

function renderBell(file, { base = 528, duration = 5.5, double = false }) {
  if (fs.existsSync(file) && !FORCE) return;
  const n = Math.round(duration * SR);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const partials = [
    { ratio: 1, amp: 1, decay: duration * 0.32 },
    { ratio: 2.005, amp: 0.34, decay: duration * 0.2 },
    { ratio: 2.76, amp: 0.22, decay: duration * 0.14 },
    { ratio: 4.07, amp: 0.1, decay: duration * 0.09 },
    { ratio: 5.41, amp: 0.05, decay: duration * 0.06 },
  ];
  const strike = (offsetSec, level = 1) => {
    const start = Math.round(offsetSec * SR);
    const attack = Math.round(0.012 * SR);
    for (let p = 0; p < partials.length; p++) {
      const part = partials[p];
      const f = base * part.ratio;
      const phase = p * 0.7;
      const pan = 0.35 + 0.3 * (p / (partials.length - 1));
      const gl = Math.cos((pan * Math.PI) / 2);
      const gr = Math.sin((pan * Math.PI) / 2);
      const len = Math.min(n - start, Math.round(part.decay * 6 * SR));
      for (let j = 0; j < len; j++) {
        const t = j / SR;
        const a = Math.min(1, j / attack);
        const env = a * Math.exp(-t / part.decay);
        const s = level * part.amp * env * Math.sin(TAU * f * t + phase);
        left[start + j] += s * gl;
        right[start + j] += s * gr;
      }
    }
    // soft mallet transient
    const malletLen = Math.round(0.045 * SR);
    for (let j = 0; j < malletLen && start + j < n; j++) {
      const t = j / SR;
      const e = Math.exp(-t * 75) * Math.sin(TAU * base * 0.5 * t) * 0.12;
      left[start + j] += e * level * 0.7;
      right[start + j] += e * level * 0.7;
    }
  };
  strike(0.02, 1);
  if (double) strike(duration * 0.42, 0.82);
  // gentle fade-out to avoid clicks
  const fadeOut = Math.round(Math.min(1.2, duration * 0.25) * SR);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    left[i] *= 0.9 + 0.1 * Math.sin(t * 0.8);
  }
  for (let i = 0; i < fadeOut; i++) {
    const g = i / fadeOut;
    left[n - 1 - i] *= g;
    right[n - 1 - i] *= g;
  }
  normalize(left, right, 0.62);
  writeWav(file, left, right);
}

function encodeBell(wavFile, mp3File, title) {
  if (fs.existsSync(mp3File) && !FORCE) return;
  ffmpeg([
    '-i', wavFile,
    '-af', 'loudnorm=I=-16:TP=-1.5:LRA=7',
    '-ar', '44100',
    '-c:a', 'libmp3lame', '-b:a', '128k',
    '-metadata', `title=${title}`,
    mp3File,
  ]);
}

export function buildSounds({ force = FORCE } = {}) {
  FORCE = force;
  const beds = {};
  for (const name of Object.keys(BEDS)) beds[name] = renderBed(name);
  const ambient = {
    rain: encodeAmbient('rain', renderAmbient('rain', 60, 5, 0.7, rainFill)),
    ocean: encodeAmbient('ocean', renderAmbient('ocean', 81, 6, 0.7, oceanFill)),
    hum: encodeAmbient('hum', renderAmbient('hum', 60, 5, 0.65, humFill)),
  };
  const bellSingle = path.join(SYNTH_DIR, 'bell-single.wav');
  const bellDouble = path.join(SYNTH_DIR, 'bell-double.wav');
  renderBell(bellSingle, { duration: 5.5 });
  renderBell(bellDouble, { base: 528, duration: 9.5, double: true });
  encodeBell(bellSingle, path.join(PUBLIC_BELLS, 'bell-soft.mp3'), 'Yawn bell - soft');
  encodeBell(bellDouble, path.join(PUBLIC_BELLS, 'bell-double.mp3'), 'Yawn bell - double');
  return { beds, bellSingle, bellDouble };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  buildSounds();
  console.log('[synth] done');
}
