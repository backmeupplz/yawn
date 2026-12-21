// Renders the Play Store feature graphic (1024x500) and the 512px opaque listing icon.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const imagesDir = path.resolve('fastlane/metadata/android/en-US/images');
fs.mkdirSync(imagesDir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files'],
  });
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.resolve('scripts/feature-graphic.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(imagesDir, 'featureGraphic.png'), clip: { x: 0, y: 0, width: 1024, height: 500 } });
  console.log('wrote featureGraphic.png');

  // Play icon: 512 square, opaque (re-render from the icon-only artwork).
  const iconPage = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
  await iconPage.setContent(`<!doctype html><html><body style="margin:0;background:#1C221E">
    <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 1024 1024">
      <rect width="1024" height="1024" fill="#1C221E"/>
      <g transform="translate(512 - 19.5*27 512 - 17.18*27) scale(27)">
        <circle cx="20" cy="12.2" r="2.4" fill="#F2EFE8"/>
        <path d="M9.8 23.2c3.4 0 3.4-4.2 6.8-4.2s3.4 4.2 6.8 4.2 3.4-4.2 6.8-4.2" fill="none" stroke="#F2EFE8" stroke-width="2.7" stroke-linecap="round"/>
      </g>
    </svg></body></html>`);
  await iconPage.waitForTimeout(100);
  await iconPage.screenshot({ path: path.join(imagesDir, 'icon.png'), clip: { x: 0, y: 0, width: 512, height: 512 } });
  console.log('wrote icon.png');
} finally {
  if (browser) await browser.close();
}
