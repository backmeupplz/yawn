// What every browser check shares: headless Chrome with a throwaway profile, PASS/FAIL lines, and an exit code.
import { chromium } from 'playwright-core';
import fs from 'node:fs';

export const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173';
export const DESKTOP = { viewport: { width: 1440, height: 1000 }, colorScheme: 'light' };
export const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'light' };

export const launch = (options = {}) =>
  chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ...options,
    args: ['--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--mute-audio', ...(options.args ?? [])],
  });

export async function shot(page, name, options = {}) {
  fs.mkdirSync('scripts/.shots', { recursive: true });
  await page.screenshot({ path: `scripts/.shots/${name}.png`, ...options });
}

/** Opens a route with nothing stored but the light theme. */
export async function fresh(page, url) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('yawn.v1.theme', '"light"');
  });
  await page.reload({ waitUntil: 'networkidle' });
}

/** The player's clock once it moves; the first sound of a run can take a few seconds to start. */
export async function playing(page) {
  const clock = page.locator('.player-times .clock').first();
  for (let i = 0; i < 40 && (await clock.innerText()) === '0:00'; i++) await page.waitForTimeout(250);
  return clock.innerText();
}

/** Runs the checks in `body`; anything a page logs as an error fails them too, but for a missing connection after setOffline. */
export async function run(body, options) {
  let failed = 0;
  const errors = [];
  let offline = false;
  const check = (name, ok, extra = '') => {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`);
    if (!ok) failed += 1;
  };
  const browser = await launch(options);
  try {
    const open = async (context) => {
      const page = await (await browser.newContext(context)).newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && !(offline && m.text().includes('net::ERR_')) && errors.push(m.text()));
      return page;
    };
    const setOffline = async (page, on) => {
      offline = true; // also for what is still on its way when it ends
      await page.context().setOffline(on);
    };
    await body({ open, check, setOffline });
    check('no console errors', !errors.length, errors.slice(0, 3).join(' | '));
  } finally {
    await browser.close();
  }
  console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
  if (failed) process.exitCode = 1;
}
