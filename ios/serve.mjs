// Stands in for useyawn.com while testing: the catalogue with an ETag, and the recordings with ranges.
//   node ios/serve.mjs <folder with the recordings> [port 8123]      then start the debug app with -base http://localhost:8123
//   SLOW=200000   bytes per second for each recording
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { catalogue } from '../scripts/catalogue.mjs';

const [media, port = '8123'] = process.argv.slice(2);
const slow = Number(process.env.SLOW ?? 0);
const TYPES = { '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };

http
  .createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    const done = (status, headers = {}, body) => {
      console.log(status, req.method, pathname, req.headers.range ?? '');
      res.writeHead(status, headers);
      if (typeof body === 'string') res.end(body);
      return res;
    };
    const lang = pathname.match(/^\/catalogue\/v1\/([\w-]+)\.json$/)?.[1];
    if (lang) {
      const body = JSON.stringify(catalogue(lang)), etag = `"${crypto.createHash('md5').update(body).digest('hex')}"`;
      return req.headers['if-none-match'] === etag ? done(304, { etag }, '') : done(200, { etag, 'content-type': 'application/json' }, body);
    }
    const file = path.join(media, path.basename(pathname));
    if (!pathname.startsWith('/media/') || !fs.existsSync(file)) return done(404, {}, '');
    const { size } = fs.statSync(file), range = req.headers.range?.match(/bytes=(\d+)-(\d*)/);
    const start = range ? Number(range[1]) : 0, end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    done(range ? 206 : 200, {
      'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'accept-ranges': 'bytes', etag: `"${path.basename(file)}"`, 'content-length': end - start + 1,
      ...(range && { 'content-range': `bytes ${start}-${end}/${size}` }),
    });
    const stream = fs.createReadStream(file, { start, end, highWaterMark: slow ? Math.max(slow / 10, 1024) : 1 << 16 });
    if (!slow) return stream.pipe(res);
    stream.on('data', (part) => {
      stream.pause();
      if (!res.write(part)) return res.once('drain', () => setTimeout(() => stream.resume(), 100));
      setTimeout(() => stream.resume(), 100);
    });
    stream.on('end', () => res.end());
    res.on('close', () => stream.destroy());
  })
  .listen(Number(port), () => console.log(`http://localhost:${port}`));
