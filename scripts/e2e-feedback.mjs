// Feedback button test. Never lets a real mailto: URL handler fire: the anchor
// click is stubbed and the clipboard is mocked, then both are asserted.
import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173';
let browser;
let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`);
  if (!ok) failed += 1;
};

try {
  browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.addInitScript(() => {
    window.__mailto = null;
    window.__copied = null;
    const originalClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.href && this.href.startsWith('mailto:')) {
        window.__mailto = this.href;
        return;
      }
      return originalClick.apply(this, arguments);
    };
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.__copied = text;
        },
      },
    });
  });

  await page.goto(`${BASE}/#/today`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);

  const button = page.locator('.today-tools .feedback-btn');
  check('Send feedback button on the main screen', (await button.innerText()).includes('Send feedback…'));
  const box = await button.boundingBox();
  check('Send feedback button is visible and clickable', !!box && box.width > 80 && box.height >= 30, JSON.stringify(box));

  await button.click();
  await page.waitForTimeout(1200);

  const mail = await page.evaluate(() => window.__mailto);
  const copied = await page.evaluate(() => window.__copied);
  const toast = await page.locator('.feedback-toast').innerText().catch(() => '');
  check('mailto goes to support@borodutch.com', typeof mail === 'string' && mail.startsWith('mailto:support@borodutch.com?subject='), String(mail).slice(0, 120));
  const url = new URL(mail || 'mailto:support@borodutch.com');
  check('subject is Yawn feedback (Web <version>)', /^Yawn feedback \(Web \d+\.\d+\.\d+\)$/.test(url.searchParams.get('subject') || ''), url.searchParams.get('subject') || '');
  const body = url.searchParams.get('body') || '';
  check('body has App/System/Language details', body.includes('App: Yawn Web') && body.includes('System: ') && body.includes('Language: '), body.replace(/\n/g, ' | ').slice(0, 160));
  check('fallback copies the same address and details', typeof copied === 'string' && copied.startsWith('To: support@borodutch.com\nSubject: Yawn feedback (Web '), String(copied).slice(0, 80));
  check('toast explains the copy fallback', toast.includes('No mail app opened') && toast.includes('copied'), toast);
  check('page stayed open', page.url().endsWith('/#/today'), page.url());

  // Same button in You -> Settings, and privacy/support links.
  await page.goto(`${BASE}/#/you`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  check('Send feedback in You settings', (await page.locator('.settings-block .feedback-btn').count()) === 1);
  await page.goto(`${BASE}/#/credits`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  check('privacy + support links in credits', (await page.locator('a[href="/privacy.html"]').count()) === 1 && (await page.locator('a[href="/support.html"]').count()) === 1);

  // Static privacy and support pages are reachable.
  for (const path of ['/privacy.html', '/support.html']) {
    const res = await page.request.get(`${BASE}${path}`);
    const text = await res.text();
    check(`${path} served`, res.ok() && text.includes('Yawn'), String(res.status()));
  }

  check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
  console.log(failed ? `${failed} check(s) failed` : 'All feedback checks passed');
  if (failed) process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
