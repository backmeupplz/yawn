// Puts the raw store screenshots under their captions: node ios/compose.mjs <raw folder> [language ...]
// Raw: <folder>/<language>/<display>/<n>.png, as ios/store-shots.sh takes them. The captions are in "## Screenshot captions" of
// appstore/<locale>/listing.md (en-US: appstore/listing.md). Writes appstore/screenshots/<locale>/[ipad-13|duo-outer|duo-inner/]<n>.jpg,
// which .github/scripts/listings.py uploads. Needs `npm ci` and Google Chrome.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const [raw, ...only] = process.argv.slice(2);
if (!raw) throw new Error('usage: node ios/compose.mjs <raw folder> [language ...]');
const LOCALES = { en: ['en-US', 'en-GB'], ar: ['ar-SA'], de: ['de-DE'], es: ['es-ES'], 'es-MX': ['es-MX'], fr: ['fr-FR'], nl: ['nl-NL'] };
const DISPLAYS = { iphone: ['', 1320, 2868], 'ipad-13': ['ipad-13', 2064, 2752], 'duo-outer': ['duo-outer', 1398, 2034], 'duo-inner': ['duo-inner', 2853, 2007] };
const font = fs.readFileSync(path.join(import.meta.dirname, 'Yawn/YawnSans.ttf')).toString('base64');
// Each picture's own light: the wall behind it and the ink on it.
const LIGHT = { 2: ['#1a0d12', '#ffd5c9'], 3: ['#ffb8b1', '#5e0e26'] }, DAY = ['#deedff', '#16224f'];

function captions(locale) {
  const file = path.join(ROOT, 'appstore', locale === 'en-US' ? '' : locale, 'listing.md');
  if (!fs.existsSync(file)) return null;
  const part = fs.readFileSync(file, 'utf8').split(/^## /m).find((s) => s.startsWith('Screenshot captions'));
  return part?.split('\n').slice(1).map((l) => l.replace(/^\d+\.\s*/, '').trim()).filter(Boolean) ?? null;
}

let failed = 0;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const lang of only.length ? only : fs.readdirSync(raw).filter((d) => fs.statSync(path.join(raw, d)).isDirectory())) {
    for (const locale of LOCALES[lang] ?? [lang]) {
      const words = captions(locale);
      if (!words) { console.log(`${locale}: no captions, skipped`); continue; }
      for (const [display, [folder, W, H]] of Object.entries(DISPLAYS)) {
        const from = path.join(raw, lang, display);
        if (!fs.existsSync(from)) continue;
        const out = path.join(ROOT, 'appstore/screenshots', locale, folder);
        fs.mkdirSync(out, { recursive: true });
        for (const old of fs.readdirSync(out)) if (/\.(png|jpg)$/.test(old)) fs.rmSync(path.join(out, old)); // all of a folder is uploaded
        const page = await browser.newPage({ viewport: { width: W, height: H } });
        for (const name of fs.readdirSync(from).filter((f) => /^\d+\.png$/.test(f))) {
          const n = parseInt(name), caption = words[n - 1];
          if (!caption) continue;
          const [wall, ink] = LIGHT[n] ?? DAY, short = Math.min(W, H), top = Math.round(H * (H > W ? 0.15 : 0.19));
          await page.setContent(`<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><style>
            @font-face { font-family: 'Yawn Sans'; src: url(data:font/ttf;base64,${font}); font-weight: 440 700; }
            body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: ${wall}; color: ${ink}; }
            h1 { display: grid; place-items: center; box-sizing: border-box; height: ${top}px; margin: 0; padding: ${short * 0.03}px ${short * 0.06}px 0; font: 620 ${short * 0.078}px/1.12 'Yawn Sans', system-ui, sans-serif; letter-spacing: -0.02em; text-align: center; text-wrap: balance; word-break: auto-phrase; }
            img { display: block; max-width: ${W - short * 0.12}px; height: ${H - top}px; margin: 0 auto; object-fit: cover; object-position: top; border-radius: ${short * 0.055}px ${short * 0.055}px 0 0; }
          </style><h1><span>${caption.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></h1><img src="data:image/png;base64,${fs.readFileSync(path.join(from, name)).toString('base64')}"></html>`);
          await page.evaluate(() => document.fonts.ready);
          const fits = await page.evaluate(() => {
            const h = document.querySelector('h1'), s = h.firstElementChild;
            let size = parseFloat(getComputedStyle(h).fontSize);
            while (size > 30 && (s.getBoundingClientRect().height > size * 2.4 || s.getBoundingClientRect().height > h.clientHeight * 0.76 || s.scrollWidth > h.clientWidth)) h.style.fontSize = `${(size -= 2)}px`;
            const r = s.getBoundingClientRect();
            return r.top > 20 && r.left > 20 && r.right < innerWidth - 20 && r.bottom < document.querySelector('img').getBoundingClientRect().top;
          });
          if (!fits) { console.log(`${locale} ${display} ${n}: the caption does not fit`); failed++; }
          await page.screenshot({ path: path.join(out, name.replace('.png', '.jpg')), type: 'jpeg', quality: 92 });
        }
        await page.close();
        console.log(`${locale} ${display} done`);
      }
    }
  }
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
