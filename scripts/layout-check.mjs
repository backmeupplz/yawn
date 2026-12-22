import { BASE, run } from './lib/browser.mjs';

const viewports = [
  { name: 'phone', width: 390, height: 844, isMobile: true },
  { name: 'phone-bars', width: 390, height: 664, isMobile: true },
  { name: 'small-phone', width: 360, height: 640, isMobile: true },
  { name: 'phone-side', width: 844, height: 390, isMobile: true },
  { name: 'tablet', width: 768, height: 1024, isMobile: true },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'desktop', width: 1440, height: 1000 },
];
const routes = ['today', 'timer', 'nsdr', 'you', 'credits'];

await run(async ({ open, check }) => {
  for (const { name, width, height, isMobile = false } of viewports) {
    const page = await open({ viewport: { width, height }, isMobile, hasTouch: isMobile, colorScheme: 'light' });
    for (const route of routes) {
      await page.goto(`${BASE}/#/${route}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(250);
      const res = await page.evaluate(() => {
        const doc = document.documentElement;
        const over = doc.scrollWidth - window.innerWidth;
        const bad = [];
        if (over > 1) {
          const els = Array.from(document.querySelectorAll('body *'))
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.right > window.innerWidth + 1 && getComputedStyle(el).position !== 'fixed';
            })
            .slice(0, 6)
            .map((el) => `${el.tagName}.${String(el.className).slice(0, 40)} right=${Math.round(el.getBoundingClientRect().right)}`);
          bad.push(...els);
        }
        // The way in is always on the first screen.
        const start = document.querySelector('.go .start');
        const low = start && window.scrollY === 0 ? Math.max(0, start.getBoundingClientRect().bottom - window.innerHeight) : 0;
        return { over, bad, low, h1: document.querySelector('h1')?.textContent?.trim() };
      });
      check(`${name} ${route}`, res.over <= 1 && !res.low, res.over > 1 || res.low ? `overflow=${res.over} start below the screen=${res.low} ${res.bad.join(' | ')}` : '');
    }
    await page.context().close();
  }
});
