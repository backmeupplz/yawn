// Every page on every screen: nothing is cut off, nothing lies on anything else, and the way in is on the first screen.
//   node scripts/layout-check.mjs               English
//   PSEUDO=1 npm run dev, then LANGS=de,ar ...   40% longer texts, and right to left; without PSEUDO the real languages
//   TEXT=200 ...                                 the browser's text at 200%
// ONLY=duo,phone picks screens. SHOTS=folder also takes a picture of each.
import fs from 'node:fs';
import { catalogue } from './catalogue.mjs';
import { BASE, playing, run } from './lib/browser.mjs';

const viewports = [
  { name: 'phone', width: 390, height: 844, isMobile: true },
  { name: 'phone-bars', width: 390, height: 664, isMobile: true },
  { name: 'small-phone', width: 360, height: 640, isMobile: true },
  { name: 'phone-side', width: 844, height: 390, isMobile: true },
  { name: 'tiny-phone', width: 320, height: 568, isMobile: true },
  { name: 'large-phone', width: 640, height: 900, isMobile: true },
  { name: 'phone-side-low', width: 740, height: 360, isMobile: true },
  { name: 'duo', width: 466, height: 678, isMobile: true },
  { name: 'duo-open', width: 951, height: 669, isMobile: true },
  { name: 'duo-open-up', width: 669, height: 951, isMobile: true },
  { name: 'tablet', width: 768, height: 1024, isMobile: true },
  { name: 'tablet-side', width: 1024, height: 768, isMobile: true },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'desktop', width: 1440, height: 1000 },
].filter(({ name }) => !process.env.ONLY || process.env.ONLY.split(',').includes(name));
const routes = ['nsdr', 'meditation', 'hypnosis', 'timer', 'you', 'credits'];
const langs = (process.env.LANGS ?? 'en').split(','), TEXT = Number(process.env.TEXT ?? 100), SHOTS = process.env.SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const kept = catalogue('en').sessions.filter(({ id }) => ['yawn-softening-stress-10', 'yawn-four-minute-body-scan', 'open-yoga-nidra-chakras'].includes(id));

/** What is wrong with what is on the screen, in `where`. */
const faults = (page, where) =>
  page.evaluate((where) => {
    const bad = [], fixed = where === '.player';
    const name = (el) => `"${(el.getAttribute('aria-label') || el.textContent).trim().replace(/\s+/g, ' ').slice(0, 28)}"`;
    const seen = (el) => el.checkVisibility({ opacityProperty: true }) && !el.closest('.sr, .skip, .edge, [aria-hidden="true"] .sr') && getComputedStyle(el).clipPath === 'none';
    // Words, icons and everything to press, as the rectangles they really take.
    const things = [];
    for (const el of document.querySelectorAll(`${where} *`)) {
      if (!seen(el) || el.closest('svg:not(.icon)') || el.closest('.icon') !== (el.matches('.icon') ? el : null)) continue;
      const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.data.trim());
      const rects = own.flatMap((n) => {
        const range = document.createRange();
        range.selectNodeContents(n);
        return [...range.getClientRects()];
      });
      if (el.matches('.icon, select, input')) rects.push(el.getBoundingClientRect());
      for (const r of rects) if (r.width > 1 && r.height > 1) things.push({ el, r });
      if (own.length && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible') bad.push(`${name(el)} is cut off`);
    }
    for (const { el, r } of things) if (r.left < -1 || r.right > innerWidth + 1 || (fixed && document.querySelector('.player').scrollHeight <= innerHeight && (r.top < -1 || r.bottom > innerHeight + 1))) bad.push(`${name(el)} is off the screen`);
    // A line box is higher than its letters, so a few pixels of it may touch.
    for (const [i, a] of things.entries())
      for (const b of things.slice(i + 1)) {
        const wide = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), high = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (a.el !== b.el && wide > 2 && high > Math.min(a.r.height, b.r.height) * 0.3) bad.push(`${name(a.el)} lies on ${name(b.el)}`);
      }
    if (document.documentElement.scrollWidth > innerWidth + 1) bad.push(`the page is ${document.documentElement.scrollWidth - innerWidth} px too wide`);
    return [...new Set(bad)];
  }, where);

/** The first screen has the way in, and the list lies free under the letters. */
const firstScreen = (page) =>
  page.evaluate(() => {
    const bad = [], start = document.querySelector('.go .start')?.getBoundingClientRect();
    if (start && start.bottom > innerHeight + 1) bad.push(`start is ${Math.round(start.bottom - innerHeight)} px below the screen`);
    const last = [...document.querySelectorAll('.near button')].filter((el) => el.checkVisibility()).at(-1)?.getBoundingClientRect();
    if (last && start && last.bottom > start.top + 1 && last.right > start.left && last.left < start.right) bad.push('the list lies under start');
    // The hem never crosses it. A phone on its side has no room for that.
    const first = document.querySelector('.near li, .options label')?.getBoundingClientRect(), foot = parseFloat(document.documentElement.style.getPropertyValue('--foot'));
    if (!matchMedia('(max-height: 31.25em)').matches && first && foot > first.top + 1) bad.push(`choices ${Math.round(foot - first.top)} px above the foot of the letters`);
    return bad;
  });

await run(async ({ open, check }) => {
  for (const lang of langs)
    for (const { name, width, height, isMobile = false } of viewports) {
      const page = await open({ viewport: { width, height }, isMobile, hasTouch: isMobile, colorScheme: 'light', reducedMotion: 'reduce' });
      if (TEXT !== 100) await (await page.context().newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: (16 * TEXT) / 100 } });
      const home = lang === 'en' ? BASE : `${BASE}/${lang}`, label = `${lang}${TEXT === 100 ? '' : ` ${TEXT}%`} ${name}`;
      const say = async (what, bad) => {
        check(`${label} ${what}`, !bad.length, bad.slice(0, 6).join(' | '));
        if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label} ${what}.png`.replace(/[ %]+/g, '-') });
      };
      // Some of everything to show: sessions behind you, favorites, and downloads.
      await page.goto(`${home}/you`, { waitUntil: 'networkidle' });
      await page.evaluate(async (kept) => {
        const ids = kept.map(({ id }) => id);
        localStorage.setItem('yawn.v1.favorites', JSON.stringify(ids));
        localStorage.setItem('yawn.v1.history', JSON.stringify(ids.map((trackId, i) => ({ id: `${i}`, trackId, title: trackId, pillar: 'nsdr', durationSec: 5000 * (i + 1), completedAt: new Date(Date.now() - i * 864e5).toISOString(), kind: 'guided', feeling: ['bad', 'ok', 'great'][i] }))));
        const cache = await caches.open('yawn-media-1');
        for (const { audio } of kept) await cache.put(new URL(audio.url).pathname, new Response('x', { headers: { 'content-length': audio.bytes } }));
      }, kept);
      for (const route of routes) {
        await page.goto(`${home}/${route}`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(250);
        const bad = await faults(page, '#root');
        if (TEXT === 100) bad.push(...(await firstScreen(page)));
        await say(route, bad);
        if (route === 'timer') {
          await page.locator('.lengths button').nth(0).click();
          await say('timer, another length', await faults(page, '#root'));
          await page.locator('.lengths input').first().fill('99');
          await page.locator('.lengths input').last().fill('59');
          await page.locator('.lengths button').click();
          await say('timer, longest', await faults(page, '#root'));
          await page.locator('.lengths button').nth(1).click();
          await say('timer without an end', await faults(page, '#root'));
        }
        if (SHOTS && !['timer', 'credits'].includes(route)) await page.locator('main').screenshot({ path: `${SHOTS}/${label} ${route} all.png`.replace(/[ %]+/g, '-') });
      }
      // Lying down, and at the end of a session.
      await page.goto(`${home}/yawn-softening-stress-10`, { waitUntil: 'networkidle' });
      await page.locator('.go .start').first().click();
      await playing(page);
      await say('player', await faults(page, '.player'));
      await page.locator('.seek').evaluate((el) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, el.max - 1);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.locator('.after').waitFor({ timeout: 15000 });
      await say('after a session', await faults(page, '.player'));
      await page.locator('.after .start').click();
      await page.evaluate(() => localStorage.setItem('yawn.v1.timer', JSON.stringify({ settings: { minutes: 5999 }, session: { status: 'paused', durationSec: 359940, remainingSec: 359940, endAt: 0 } })));
      await page.goto(`${home}/timer`, { waitUntil: 'networkidle' });
      await page.locator('.mini-main').click();
      await say('timer running', await faults(page, '.player'));
      await page.context().close();
    }
});
