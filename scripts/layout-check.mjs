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
  { name: 'tablet', width: 768, height: 1024, isMobile: true },
  { name: 'tablet-side', width: 1024, height: 768, isMobile: true },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'desktop', width: 1440, height: 1000 },
];
const routes = ['nsdr', 'meditation', 'hypnosis', 'timer', 'you', 'credits'];

await run(async ({ open, check }) => {
  for (const { name, width, height, isMobile = false } of viewports) {
    const page = await open({ viewport: { width, height }, isMobile, hasTouch: isMobile, colorScheme: 'light' });
    for (const route of routes) {
      await page.goto(`${BASE}/${route}`, { waitUntil: 'networkidle' });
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
        // Nothing lies on the list of sessions.
        const rows = [...document.querySelectorAll('.near button')], last = rows.at(-1)?.getBoundingClientRect();
        const go = start?.getBoundingClientRect();
        const covered = window.scrollY === 0 && last && go && last.bottom > go.top + 1 && last.right > go.left ? Math.round(last.bottom - go.top) : 0;
        // What there is to choose from lies under the letters, where the hem never crosses it (a phone on its side has no room for that).
        const first = document.querySelector('.near li, .options label')?.getBoundingClientRect();
        const crossed = window.innerHeight > 500 && first ? Math.max(0, Math.round(parseFloat(document.documentElement.style.getPropertyValue('--foot')) - first.top - window.scrollY)) : 0;
        return { over, bad, low, covered, crossed, h1: document.querySelector('h1')?.textContent?.trim() };
      });
      check(`${name} ${route}`, res.over <= 1 && !res.low && !res.covered && !res.crossed, res.over > 1 || res.low || res.covered || res.crossed ? `overflow=${res.over} start below the screen=${res.low} list under start=${res.covered} choices above the foot=${res.crossed} ${res.bad.join(' | ')}` : '');
    }
    // Lying down, and at the end of a session: everything in the player is on the screen, and nothing lies on anything else.
    const lying = () =>
      page.evaluate(() => {
        const bad = [];
        const seen = [...document.querySelectorAll('.player :is(button, h2, .what p, .seek, .clock)')].map((el) => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => r.width && r.height);
        const name = (el) => (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 24);
        for (const { el, r } of seen) if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || el.scrollWidth > el.clientWidth + 1) bad.push(`${name(el)} is cut off`);
        for (const [i, a] of seen.entries())
          for (const b of seen.slice(i + 1))
            if (!a.el.contains(b.el) && !b.el.contains(a.el) && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 2) bad.push(`${name(a.el)} lies on ${name(b.el)}`);
        return bad;
      });
    await page.goto(`${BASE}/yawn-ten-minute-reset-10`, { waitUntil: 'networkidle' });
    await page.locator('.go .start').first().click();
    await playing(page);
    const playingBad = await lying();
    check(`${name} player`, !playingBad.length, playingBad.join(' | '));
    await page.locator('.seek').evaluate((el) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, el.max - 1);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.locator('.after').waitFor({ timeout: 15000 });
    const doneBad = await lying();
    check(`${name} after a session`, !doneBad.length, doneBad.join(' | '));
    await page.context().close();
  }
});
