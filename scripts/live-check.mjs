// Smoke-test the production site through Cloudflare. Uses a pinned Cloudflare
// edge IP via host-resolver-rules so a cold local DNS cache doesn't matter.
import { execFileSync } from 'node:child_process';
import { catalogue } from './catalogue.mjs';
import { DESKTOP, playing, run } from './lib/browser.mjs';

const edgeIp = process.env.EDGE_IP || execFileSync('dig', ['+short', 'A', 'useyawn.com', '@1.1.1.1']).toString().trim().split('\n')[0];
const BASE = 'https://useyawn.com';
const { sessions } = catalogue('en');
const count = (which) => sessions.filter(which).length;

await run(
  async ({ open, check, setOffline }) => {
    const page = await open(DESKTOP);
    const origins = new Set();
    const badResponses = [];
    page.on('request', (r) => origins.add(new URL(r.url()).origin));
    page.on('response', (r) => {
      if (r.status() >= 400) badResponses.push(`${r.status()} ${r.url()}`);
    });

    const resp = await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    check('live apex responds 200', resp?.status() === 200, String(resp?.status()));
    check('title', (await page.title()).includes('Yawn'));
    check('canonical domain', (await page.locator('link[rel=canonical]').getAttribute('href')) === 'https://useyawn.com/');

    // Open Graph / Twitter cards: every required tag, absolute URLs, and a real 1200x630 picture.
    const meta = await page.evaluate(() => {
      const get = (sel, attr = 'content') => document.querySelector(sel)?.getAttribute(attr) || '';
      return {
        ogType: get('meta[property="og:type"]'),
        ogSite: get('meta[property="og:site_name"]'),
        ogLocale: get('meta[property="og:locale"]'),
        ogUrl: get('meta[property="og:url"]'),
        ogTitle: get('meta[property="og:title"]'),
        ogDesc: get('meta[property="og:description"]'),
        ogImage: get('meta[property="og:image"]'),
        ogImageSecure: get('meta[property="og:image:secure_url"]'),
        ogImageType: get('meta[property="og:image:type"]'),
        ogImageWidth: get('meta[property="og:image:width"]'),
        ogImageHeight: get('meta[property="og:image:height"]'),
        ogImageAlt: get('meta[property="og:image:alt"]'),
        twCard: get('meta[name="twitter:card"]'),
        twTitle: get('meta[name="twitter:title"]'),
        twDesc: get('meta[name="twitter:description"]'),
        twImage: get('meta[name="twitter:image"]'),
        twImageAlt: get('meta[name="twitter:image:alt"]'),
        title: document.title,
        desc: get('meta[name="description"]'),
      };
    });
    check('OG core tags complete', meta.ogType === 'website' && meta.ogSite === 'Yawn' && meta.ogLocale === 'en_US' && meta.ogUrl === 'https://useyawn.com/' && meta.ogTitle === meta.title, JSON.stringify({ t: meta.ogTitle, u: meta.ogUrl }));
    check('OG descriptions present', meta.ogDesc.length > 50 && meta.ogDesc.length < 220 && meta.desc.length > 50, `${meta.ogDesc.length}/${meta.desc.length} chars`);
    check('OG image tags complete', meta.ogImage === 'https://useyawn.com/og.jpg' && meta.ogImageSecure === 'https://useyawn.com/og.jpg' && meta.ogImageType === 'image/jpeg' && meta.ogImageWidth === '1200' && meta.ogImageHeight === '630' && meta.ogImageAlt.length > 20, meta.ogImage);
    check('Twitter card tags complete', meta.twCard === 'summary_large_image' && meta.twTitle === meta.ogTitle && meta.twDesc === meta.ogDesc && meta.twImage === 'https://useyawn.com/og.jpg' && meta.twImageAlt.length > 20);
    const ogFile = await page.evaluate(async () => {
      const res = await fetch('/og.jpg');
      const file = await res.blob();
      const { width, height } = await createImageBitmap(file);
      return { status: res.status, type: res.headers.get('content-type'), bytes: file.size, width, height };
    });
    check('OG image is a 1200x630 JPEG', ogFile.status === 200 && ogFile.type === 'image/jpeg' && ogFile.width === 1200 && ogFile.height === 630 && ogFile.bytes > 20000 && ogFile.bytes < 1048576, JSON.stringify(ogFile));

    check('home renders, bed included', await page.locator('.stage.live').waitFor({ timeout: 8000 }).then(() => true, () => false));
    const homeText = await page.locator('#main').innerText();
    check('home notes open source + MIT', homeText.includes('open source (MIT)'));
    check('home has a Send feedback button', (await page.locator('.top .feedback-btn').innerText()).includes('Send feedback'));
    check('no removed Learn to Relax track', !(await page.content()).includes('Learn to Relax'));

    // Credits page: every recording, commercial wording.
    await page.goto(`${BASE}/credits`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const openEntries = await page.locator('.credit-entry:not(.credit-entry--yawn)').count();
    const yawnRows = await page.locator('.credit-entry--yawn').count();
    const creditsText = await page.locator('.credits').innerText();
    check('credits list the open recordings', openEntries === count((s) => s.source === 'open'), `entries=${openEntries}`);
    check('credits list the Yawn originals', yawnRows === count((s) => s.source === 'yawn'), `rows=${yawnRows}`);
    check('credits state commercial-use clearance', creditsText.includes('free for commercial use'));
    check('credits name the new AI voices', ['Theo', 'Rowan', 'Renee', 'Rainbird', 'Charlotte', 'George', 'Lily', 'Serena'].every((v) => creditsText.includes(v)));
    check('credits still exclude removed track', !creditsText.includes('Learn to Relax') && !creditsText.includes('Larry Reitz'));

    // Every address is a page of its own, also before any script runs.
    const shared = await page.request.get(`${BASE}/yawn-clear-focus-8`);
    check('a shared session has its own title', shared.ok() && (await shared.text()).includes('<title>Clear Focus · Yawn</title>'), String(shared.status()));
    check('an unknown address is not found', (await page.request.get(`${BASE}/nope-${Date.now()}`)).status() === 404);

    // Each section lists its own recordings.
    const list = async (section) => {
      await page.goto(`${BASE}/${section}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);
      return page.locator('.list li > :first-child').evaluateAll((rows) => rows.map((row) => row.getAttribute('aria-label')));
    };
    for (const section of ['nsdr', 'meditation', 'hypnosis']) {
      const rows = await list(section), all = count((s) => s.pillar === section);
      check(`${section} lists its ${all} recordings`, rows.length === all, String(rows.length));
    }
    const nsdr = await list('nsdr');
    check('NSDR has the short and long ladder and Yoga Nidra', ['4-Minute Body Scan', 'Low Tide', 'Blue Hour', 'Yoga Nidra'].every((name) => nsdr.some((row) => row.includes(name))), nsdr.join(' | '));
    check('NSDR keeps the note', (await page.locator('.method').innerText()).includes('You may fall asleep'));

    // Play the open yoga nidra recording through Cloudflare and verify time advances.
    await page.locator('.list button', { hasText: 'Yoga Nidra' }).click();
    await page.locator('.player[open]').waitFor();
    const t = await playing(page);
    check('audio plays from useyawn.com', t !== '0:00', `time=${t}`);
    await page.locator('.player-close').click();
    await page.locator('.mini-icon[aria-label="Close player"]').click();
    check('about section shows CC0 credit', (await page.locator('#about').innerText()).includes('CC0 1.0'));

    // Service worker active on the live domain.
    const sw = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return { ok: false };
      const reg = await navigator.serviceWorker.ready;
      const keys = await caches.keys();
      const cache = await caches.open(keys.findLast((key) => key.startsWith('yawn-shell-')));
      const cached = (await cache.keys()).map((r) => new URL(r.url).pathname);
      return { ok: !!reg.active, cached };
    });
    check('live service worker active', sw.ok);
    check('live app shell cached', sw.cached.includes('/index.html') && sw.cached.some((p) => p.endsWith('.js')) && sw.cached.some((p) => p.endsWith('.css')));

    // Offline reload.
    await setOffline(page, true);
    let offlineOk = false;
    try {
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 10000 });
      await page.locator('.stage.live').waitFor({ timeout: 8000 });
      offlineOk = (await page.locator('.go .start').innerText()).trim().length > 0;
    } catch (e) {
      console.log('offline reload error:', e.message.split('\n')[0]);
    }
    check('live site works offline after first visit', offlineOk);
    await setOffline(page, false);

    // A missing file is a 404, not the app under a wrong name. A new name each time, or Cloudflare may answer from its cache.
    const missing = await page.request.get(`${BASE}/assets/nope-${Date.now()}.js`);
    check('missing files are not found', missing.status() === 404 && !/immutable/.test(missing.headers()['cache-control'] ?? ''), String(missing.status()));

    // www redirect.
    const www = await page.goto('https://www.useyawn.com/', { waitUntil: 'domcontentloaded' });
    check('www redirects to apex', page.url() === 'https://useyawn.com/' && (www?.status() === 200 || www?.status() === 301), `url=${page.url()} status=${www?.status()}`);

    const uniqueOrigins = [...origins].sort();
    check('no third-party runtime origins', uniqueOrigins.every((o) => o === 'https://useyawn.com' || o === 'https://www.useyawn.com'), uniqueOrigins.join(', '));
    check('no failed requests', badResponses.length === 0, badResponses.slice(0, 4).join(' | '));
  },
  { args: [`--host-resolver-rules=MAP useyawn.com ${edgeIp}, MAP www.useyawn.com ${edgeIp}`] },
);
