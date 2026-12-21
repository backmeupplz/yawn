// Visual QA helper. Launches headless Chrome with a throwaway profile, captures
// screenshots, and exits. Usage:
//   node scripts/shot.mjs <url-path> <name> [width] [height] [theme] [fullPage]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const [route = '/', name = 'shot', width = '1440', height = '1000', theme = 'light', full = '0'] = process.argv.slice(2);
const outDir = path.resolve('scripts/.shots');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `${name}.png`);

let browser;
try {
  browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required'],
  });
  const context = await browser.newContext({
    viewport: { width: Number(width), height: Number(height) },
    deviceScaleFactor: 1,
    colorScheme: theme === 'dark' ? 'dark' : 'light',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(`PAGEERROR: ${err.message}`));
  await page.addInitScript((t) => {
    try {
      localStorage.setItem('yawn.v1.theme', JSON.stringify(t));
    } catch {}
  }, theme);
  await page.goto(`http://127.0.0.1:5173${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: out, fullPage: full === '1' });
  console.log(JSON.stringify({ out, errors, title: await page.title() }, null, 2));
} finally {
  if (browser) await browser.close();
}
