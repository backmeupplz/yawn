// @ts-expect-error The app has no types of Node.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// The timer plays copies of these files in a row. That has no seam only while there is nothing in them but frames of sound,
// whole ones that need nothing from the frame before: a tag, a header or a borrowed bit is a hole at every repeat.
it.each(['rain', 'ocean', 'hum'])('%s is nothing but frames that stand alone', (name) => {
  const file = readFileSync(`public/audio/loops/${name}.mp3`);
  let at = 0, frames = 0;
  for (; at < file.length; frames++) {
    expect(file.readUInt16BE(at), `frame ${frames}`).toBe(0xfffb); // MPEG 1, layer 3
    expect(file[at + 2] & 0xfc, `frame ${frames}`).toBe(0x80); // 112 kbit/s, 44.1 kHz
    expect(file.readUInt16BE(at + 4) >> 7, `frame ${frames}`).toBe(0); // no bits from before
    expect(file.subarray(at, at + 64).includes('Info'), `frame ${frames}`).toBe(false);
    at += Math.floor((144 * 112000) / 44100) + ((file[at + 2] >> 1) & 1);
  }
  expect(at).toBe(file.length);
  expect(frames * 1152).toBeGreaterThan(59 * 44100);
});
