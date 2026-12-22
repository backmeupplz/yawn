// Draws every picture that is made from the bed: web and native icons, splash screens, the link preview and the Play
// feature graphic. Run with: node scripts/make-icons.mjs (needs ffmpeg). It writes the app icons where they belong; only
// new splash screens need `npx @capacitor/assets generate --ios --android --assetPath assets` after it.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createServer } from 'vite';
import { launch } from './lib/browser.mjs';

const PLAY = 'fastlane/metadata/android/en-US/images';
const IOS = 'ios/App/App/Assets.xcassets/AppIcon.appiconset';
const ANDROID = 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_background.png';
const icon = (scale) => {
  const middle = (y) => 256 + (y - 256) * scale;
  return { width: 512, height: 512, shape: 'tall', unit: 36 * scale, top: middle(60), edge: middle(330), cloth: '/scripts/icon-cloth.png' };
};
// width, height, and the word on it: its shape, the size of half a stroke, where its top is and where the hem is.
const PICTURES = [
  // An icon only has room for the "y". A maskable one may lose a tenth on every side, Android's a sixth.
  { name: 'icon', ...icon(1) },
  { name: 'night', ...icon(1), light: 'night' },
  { name: 'maskable', ...icon(0.85) },
  { name: 'adaptive', ...icon(2 / 3) },
  { name: 'og', width: 1200, height: 630, shape: 'wide', unit: 25, top: 62, edge: 372 },
  { name: 'feature', width: 1024, height: 500, shape: 'wide', unit: 20, top: 48, edge: 292 },
];
const SPLASH = { 'splash.png': ['#c4d3f7', '#e8452b'], 'splash-dark.png': ['#13070b', '#cf6f60'] };

const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await server.listen();
const [site] = server.resolvedUrls.local;
const browser = await launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const temp = fs.mkdtempSync('/tmp/yawn-');
const from = (name) => `${temp}/${name}.png`;
const make = (name, out, ...filters) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', from(name), ...filters, out]);
const size = (n) => ['-vf', `scale=${n}:-1:flags=lanczos`];
const small = (n) => ['-filter_complex', `scale=${n}:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=single[p];[b][p]paletteuse=dither=floyd_steinberg`];

try {
  await Promise.all(
    PICTURES.map(async ({ name, width, height, ...bed }) => {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
      await page.goto(`${site}scripts/art.html?${new URLSearchParams(bed)}`);
      await page.waitForFunction(() => document.title === 'canvas');
      await page.screenshot({ path: from(name) });
    }),
  );

  const page = await browser.newPage();
  const draw = async (width, height, html, out, transparent = false) => {
    await page.setViewportSize({ width, height });
    await page.setContent(`<style>body { margin: 0 } svg { display: block }</style>${html}`);
    await page.screenshot({ path: out, omitBackground: transparent });
  };
  const favicon = fs.readFileSync('public/favicon.svg', 'utf8');
  const sizes = [16, 32, 48];
  for (const n of sizes) await draw(n, n, favicon.replace('<svg', `<svg width="${n}" height="${n}"`), from(n), true);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...sizes.flatMap((n) => ['-i', from(n)]), ...sizes.flatMap((_, i) => ['-map', i]), 'public/favicon.ico']);

  // The splash screen is what the app itself starts with: the word on the wall, before the sheet is pulled up.
  await page.goto(`${site}scripts/art.html`);
  const word = await page.evaluate(async () => (await import('/src/bed/letters.ts')).letters(19.5));
  for (const [file, [wall, ink]] of Object.entries(SPLASH)) {
    await draw(
      2732, 2732,
      `<svg width="2732" height="2732" viewBox="-49.5 -55.5 130.5 130.5"><path fill="${wall}" d="M-50-56h132v132h-132z"/><path fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" d="${word}"/></svg>`,
      `assets/${file}`,
    );
  }

  make('icon', 'public/icons/icon-512.png', ...small(512));
  make('icon', 'public/icons/icon-192.png', ...small(192));
  make('icon', 'public/icons/apple-touch-icon.png', ...small(180));
  make('maskable', 'public/icons/icon-maskable-512.png', ...small(512));
  make('icon', `${IOS}/light.png`, ...size(1024), '-pix_fmt', 'rgb24'); // Apple refuses an icon with transparency
  make('night', `${IOS}/dark.png`, ...size(1024), '-pix_fmt', 'rgb24');
  make('night', `${IOS}/tinted.png`, '-vf', 'scale=1024:-1:flags=lanczos,format=gray,curves=all=0/0 0.55/1,format=rgb24');
  make('adaptive', ANDROID, ...size(432));
  make('og', 'public/og.jpg', ...size(1200), '-q:v', '3');
  make('feature', `${PLAY}/featureGraphic.png`, ...size(1024));
  make('icon', `${PLAY}/icon.png`, ...size(512));
} finally {
  fs.rmSync(temp, { recursive: true });
  await browser.close();
  await server.close();
}
