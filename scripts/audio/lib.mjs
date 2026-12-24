// What the audio builds share.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const CACHE = path.join(import.meta.dirname, '.cache');
export const SR = 44100;

export const flag = (name) => process.argv.includes(`--${name}`);
export const only = (process.argv.find((a) => a.startsWith('--only=')) ?? '--only=').slice(7).split(',').filter(Boolean);

export const ffmpeg = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'pipe', 'inherit'] });

export const duration = (file) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }));

export const megabytes = (file) => `${(fs.statSync(file).size / 1048576).toFixed(1)} MB`;

/** A 16-bit stereo WAV of `frames` frames of silence; the samples start at byte 44. */
export function wav(frames) {
  const buf = Buffer.alloc(44 + frames * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + frames * 4, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(frames * 4, 40);
  return buf;
}

/** Builds the tracks named in `--only=`, or all of them, and keeps the rest of `metaFile` as it is. */
export async function buildTracks(sources, metaFile, build) {
  const selected = only.length ? sources.filter((t) => only.includes(t.id)) : sources;
  if (!selected.length) throw new Error(`No tracks matched --only=${only.join(',')}`);
  const file = path.join(ROOT, metaFile);
  const byId = new Map(JSON.parse(fs.readFileSync(file, 'utf8')).map((t) => [t.id, t]));
  for (const track of selected) byId.set(track.id, await build(track));
  const ordered = sources.map((t) => byId.get(t.id)).filter(Boolean);
  fs.writeFileSync(file, `${JSON.stringify(ordered, null, 2)}\n`);
  console.log(`\n[done] wrote ${ordered.length} tracks to ${metaFile}`);
}
