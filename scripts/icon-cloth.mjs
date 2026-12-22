// Lays a sheet over a single "y" for the app icon: a small cloth simulation, written as the same kind of grey picture as
// src/bed/*.webp. Run with: node scripts/icon-cloth.mjs (needs ffmpeg, takes minutes), then make-icons.mjs.
import { execFileSync } from 'node:child_process';

// What the picture covers and how tall the letter is, in half letter strokes from the letter's top left corner: as in art.html.
const AREA = [-11, -8, 30, 30], TALL = 10.5;
const N = 340, SLACK = 1.012, BEND = 0.25, FALL = 0.02, STEPS = 700, OUT = 1200;
const cell = AREA[2] / (N - 1);

// The letter of sheet.frag: distance to the middle of the nearest stroke.
const R = 2.05, b = TALL - 1, m = 1 + (b - 1 - R) / 2;
const line = (x, y, at, from, to) => Math.hypot(x - at, y - Math.min(Math.max(y, from), to));
function letter(x, y) {
  const cx = x - 3.05, bowl = y > m ? Math.abs(Math.hypot(cx, y - m) - R) : 99;
  const hy = y - (b - R), t = Math.atan2(hy, cx);
  const hook = t > 0 && t < 2.5 ? Math.abs(Math.hypot(cx, hy) - R) : 99;
  return Math.min(line(x, y, 1, 1, m), bowl, line(x, y, 5.1, 1, b - R), hook, Math.hypot(cx + 0.801 * R, hy - 0.598 * R));
}
const G = 1500, ground = new Float32Array(G * G); // how high the letter stands
for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
  const d = letter(AREA[0] + (i / (G - 1)) * AREA[2], AREA[1] + (j / (G - 1)) * AREA[3]);
  ground[j * G + i] = d < 1.1 ? 1.1 * Math.sqrt(1 - (d / 1.1) ** 4) : 0;
}
const height = (x, y) => {
  const i = Math.round(((x - AREA[0]) / AREA[2]) * (G - 1)), j = Math.round(((y - AREA[1]) / AREA[3]) * (G - 1));
  return i < 0 || j < 0 || i >= G || j >= G ? 0 : ground[j * G + i];
};

let seed = 42;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
const p = new Float32Array(N * N * 3), q = new Float32Array(N * N * 3);
const waves = Array.from({ length: 14 }, () => [random() * 1.6, random() * 1.6, random() * 9]);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const k = (j * N + i) * 3, x = AREA[0] + i * cell, y = AREA[1] + j * cell;
  p[k] = x; p[k + 1] = y; p[k + 2] = 2 + waves.reduce((sum, [u, v, w]) => sum + Math.sin(u * x + v * y + w), 0) * 0.05;
}
q.set(p);

const pull = (a, c, rest, stiff) => {
  const x = p[c] - p[a], y = p[c + 1] - p[a + 1], z = p[c + 2] - p[a + 2], l = Math.sqrt(x * x + y * y + z * z), f = ((l - rest) / l) * 0.5 * stiff;
  p[a] += x * f; p[a + 1] += y * f; p[a + 2] += z * f; p[c] -= x * f; p[c + 1] -= y * f; p[c + 2] -= z * f;
};
for (let s = 0; s < STEPS; s++) {
  const rest = cell * (1 + (SLACK - 1) * Math.min(s / 250, 1)), dampen = s > STEPS - 200 ? 0.9 : 0.975;
  for (let k = 0; k < p.length; k++) {
    const v = (p[k] - q[k]) * dampen;
    q[k] = p[k];
    p[k] += v - (k % 3 === 2 ? FALL : 0);
  }
  for (let it = 0; it < 10; it++) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = (j * N + i) * 3;
      if (i + 1 < N) pull(k, k + 3, rest, 1);
      if (j + 1 < N) pull(k, k + N * 3, rest, 1);
      if (i + 1 < N && j + 1 < N) { pull(k, k + N * 3 + 3, rest * Math.SQRT2, 0.35); pull(k + 3, k + N * 3, rest * Math.SQRT2, 0.35); }
      // Threads that skip a few cells keep it from bending sharply.
      const right = i + 3 < N, down = j + 3 < N;
      if (right) pull(k, k + 9, rest * 3, BEND);
      if (down) pull(k, k + 9 * N, rest * 3, BEND);
      if (right && down) { pull(k, k + 9 * N + 9, rest * 3 * Math.SQRT2, BEND / 2); pull(k + 9, k + 9 * N, rest * 3 * Math.SQRT2, BEND / 2); }
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = (j * N + i) * 3;
      if (!i || !j || i === N - 1 || j === N - 1) { p[k] = AREA[0] + i * cell; p[k + 1] = AREA[1] + j * cell; }
      const h = height(p[k], p[k + 1]);
      if (p[k + 2] < h) { p[k + 2] = h; p[k] += (q[k] - p[k]) * 0.35; p[k + 1] += (q[k + 1] - p[k + 1]) * 0.35; }
    }
  }
}

// Light from the top left, as in the app, with a little shade where the cloth lies low between folds.
const z = new Float32Array(N * N), at = (i, j) => z[Math.min(Math.max(j, 0), N - 1) * N + Math.min(Math.max(i, 0), N - 1)];
for (let k = 0; k < z.length; k++) z[k] = p[k * 3 + 2];
const blur = (r) => {
  let from = z;
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const to = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let sum = 0;
      for (let d = -r; d <= r; d++) sum += from[Math.min(Math.max(j + d * dy, 0), N - 1) * N + Math.min(Math.max(i + d * dx, 0), N - 1)];
      to[j * N + i] = sum / (2 * r + 1);
    }
    from = to;
  }
  return from;
};
const smooth = blur(1), around = blur(10);
z.set(smooth);
const grey = Buffer.alloc(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const gx = (at(i + 1, j) - at(i - 1, j)) / 2 / cell, gy = (at(i, j + 1) - at(i, j - 1)) / 2 / cell;
  const lit = (1 + 0.55 * gx + 0.65 * gy) / Math.sqrt(1 + gx * gx + gy * gy);
  const v = 0.62 * Math.max(lit, 0.15) * (1 - 0.35 * Math.min(Math.max(around[j * N + i] - at(i, j), 0), 1));
  grey[j * N + i] = Math.round(Math.min(Math.max(v, 0), 1) * 255);
}
// Twice, one above the other: the app's pictures hold a breath out and a breath in, and an icon does not breathe.
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${N}x${N}`, '-i', '-', '-vf', `scale=${OUT}:${OUT}:flags=bicubic,split[a][b];[a][b]vstack`, '-frames:v', '1', 'scripts/icon-cloth.png'], { input: grey });
