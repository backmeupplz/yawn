// Generates the flat Yawn icons, native app icon layers, splash screens, and
// web app icons from original SVG. Run with: node scripts/make-icons.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const INK = '#1C221E';
const PAPER = '#F2EFE8';
const DARK = '#121512';
const PAPER_DARK = '#EFEBE1';

// The mark, in the 40x40 wordmark coordinate system.
const markPaths = (fg) => `
  <circle cx="20" cy="12.2" r="2.4" fill="${fg}" />
  <path d="M9.8 23.2c3.4 0 3.4-4.2 6.8-4.2s3.4 4.2 6.8 4.2 3.4-4.2 6.8-4.2" fill="none" stroke="${fg}" stroke-width="2.7" stroke-linecap="round" />
`;

// The mark without its square, centred in a 1024 canvas at the given scale (px per mark unit).
function markOnly(fg, scale, size = 1024) {
  const cx = 19.5;
  const cy = 17.18;
  const tx = size / 2 - cx * scale;
  const ty = size / 2 - cy * scale;
  return `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale})">${markPaths(fg)}</g>`;
}

function roundedMark(size, squareColor, cutColor) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 40 40">
    <rect width="40" height="40" rx="12.5" fill="${squareColor}" />
    ${markPaths(cutColor)}
  </svg>`;
}

const svgFor = (size, background, rx, fg, scale = 12.8) => {
  const pad = (size - 40 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" rx="${rx}" fill="${background}" />
    <g transform="translate(${pad} ${pad}) scale(${scale})">${markPaths(fg)}</g>
  </svg>`;
};

async function render(page, svgOrHtml, width, height, { html = false, transparent = false, out } = {}) {
  await page.setViewportSize({ width, height });
  if (html) {
    await page.setContent(svgOrHtml, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
  } else {
    await page.setContent(
      `<!doctype html><html><head><style>html,body{margin:0;padding:0;background:transparent}svg{display:block}</style></head><body>${svgOrHtml}</body></html>`,
      { waitUntil: 'load' },
    );
  }
  await page.waitForTimeout(80);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, omitBackground: transparent, clip: { x: 0, y: 0, width, height } });
}

function splashHtml(dark) {
  const bg = dark ? DARK : PAPER;
  const square = dark ? PAPER_DARK : INK;
  const cut = dark ? DARK : PAPER;
  const text = dark ? PAPER_DARK : INK;
  const fontPath = pathToFileURL(path.resolve('node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2')).href;
  return `<!doctype html><html><head><style>
    @font-face { font-family: 'Instrument Serif'; font-style: normal; font-weight: 400; src: url('${fontPath}') format('woff2'); }
    html, body { margin: 0; width: 2732px; height: 2732px; background: ${bg}; overflow: hidden; }
    .wrap { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 64px; background: ${bg}; }
    .word { font-family: 'Instrument Serif', Georgia, serif; font-size: 190px; line-height: 1; letter-spacing: -0.02em; color: ${text}; margin-top: -28px; }
  </style></head><body>
    <div class="wrap">
      ${roundedMark(420, square, cut)}
      <div class="word">yawn</div>
    </div>
  </body></html>`;
}

let browser;
try {
  browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files'],
  });
  const page = await browser.newPage({ deviceScaleFactor: 1 });

  // Web source SVGs.
  fs.writeFileSync(
    'public/icons/icon.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">\n  <rect width="512" height="512" rx="144" fill="${INK}"/>\n  <g transform="translate(6.4 6.4) scale(12.8)">\n${markPaths(PAPER)}  </g>\n</svg>\n`,
  );
  fs.writeFileSync(
    'public/icons/icon-maskable.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">\n  <rect width="512" height="512" fill="${INK}"/>\n  <g transform="translate(108.6 108.6) scale(7.8)">\n${markPaths(PAPER)}  </g>\n</svg>\n`,
  );
  fs.writeFileSync(
    'public/favicon.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 40 40">\n  <rect width="40" height="40" rx="11.5" fill="${INK}"/>\n${markPaths(PAPER)}</svg>\n`,
  );

  // Web icons (rounded, flat).
  const rounded = (size) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 40 40"><rect width="40" height="40" rx="9" fill="${INK}"/>${markPaths(PAPER)}</svg>`;
  const square = (size, scale) => {
    const tx = size / 2 - (40 * scale) / 2;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="${INK}"/><g transform="translate(${tx} ${tx}) scale(${scale})">${markPaths(PAPER)}</g></svg>`;
  };

  await render(page, rounded(192), 192, 192, { out: 'public/icons/icon-192.png' });
  await render(page, rounded(512), 512, 512, { out: 'public/icons/icon-512.png' });
  await render(page, square(512, 9.6), 512, 512, { out: 'public/icons/icon-maskable-512.png' });
  await render(page, rounded(180), 180, 180, { out: 'public/icons/apple-touch-icon.png' });
  await render(page, rounded(32), 32, 32, { out: 'public/icons/favicon-32.png' });

  // Native icon layers.
  // icon-only: full-bleed ink square (iOS masks the corners itself).
  const iconOnly = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <rect width="1024" height="1024" fill="${INK}"/>
    ${markOnly(PAPER, 27)}
  </svg>`;
  await render(page, iconOnly, 1024, 1024, { out: 'assets/icon-only.png' });

  // Android adaptive foreground: transparent, mark inside the central safe zone.
  const foreground = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    ${markOnly(PAPER, 23)}
  </svg>`;
  await render(page, foreground, 1024, 1024, { out: 'assets/icon-foreground.png', transparent: true });

  const background = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <rect width="1024" height="1024" fill="${INK}"/>
  </svg>`;
  await render(page, background, 1024, 1024, { out: 'assets/icon-background.png' });

  // Splash screens (2732x2732).
  await render(page, splashHtml(false), 2732, 2732, { out: 'assets/splash.png', html: true });
  await render(page, splashHtml(true), 2732, 2732, { out: 'assets/splash-dark.png', html: true });

  console.log('wrote web icons, assets/icon-*.png, and splash screens');
} finally {
  if (browser) await browser.close();
}
