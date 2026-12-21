import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173';
const viewports = [
  { name: 'phone', width: 390, height: 844, mobile: true },
  { name: 'small-phone', width: 360, height: 740, mobile: true },
  { name: 'tablet', width: 768, height: 1024, mobile: true },
  { name: 'laptop', width: 1280, height: 800, mobile: false },
  { name: 'desktop', width: 1440, height: 1000, mobile: false },
];
const routes = ['today', 'nsdr', 'meditation', 'hypnosis', 'you', 'credits'];
let browser;
let issues = 0;
try {
  browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check'],
  });
  for (const vp of viewports) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.mobile,
      hasTouch: vp.mobile,
      colorScheme: 'light',
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(`PAGEERROR ${e.message}`));
    await page.addInitScript(() => {
      try {
        localStorage.setItem('yawn.v1.theme', '"light"');
      } catch {}
    });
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
        const tappables = Array.from(document.querySelectorAll('button, a')).filter((el) => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && s.visibility !== 'hidden';
        });
        const tooSmall = tappables.filter((el) => {
          const r = el.getBoundingClientRect();
          return r.height < 28 && /bottom-nav|side-nav/.test(el.className);
        }).length;
        return { over, bad, tooSmall, h1: document.querySelector('h1')?.textContent?.trim() };
      });
      if (res.over > 1 || errors.length) {
        issues += 1;
        console.log(`ISSUE ${vp.name} ${route}: overflow=${res.over}`, res.bad, errors);
      } else {
        console.log(`ok ${vp.name.padEnd(11)} ${route.padEnd(10)} overflow=0 h1="${(res.h1 || '').slice(0, 44)}"`);
      }
    }
    await ctx.close();
  }
  console.log(issues ? `\n${issues} issue(s)` : '\nAll layout checks passed');
  if (issues) process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
