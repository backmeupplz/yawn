// Android emulator QA for Yawn. Drives the WebView through the Chrome
// DevTools Protocol (debug builds expose it) and checks the native bits —
// foreground PlaybackService, notification, background audio, feedback
// fallback + native clipboard — through adb.
//
// Usage: node scripts/android_check.mjs [serial] [label]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ANDROID_HOME = process.env.ANDROID_HOME || '/opt/homebrew/share/android-commandlinetools';
const ADB = path.join(ANDROID_HOME, 'platform-tools', 'adb');
const SERIAL = process.argv[2] || 'emulator-5554';
const LABEL = process.argv[3] || 'phone';
const PKG = 'com.borodutch.yawn';
const SHOTS = path.resolve('scripts/.shots/native');
const PORT = 9222 + (Number(process.env.CDP_PORT_OFFSET) || 0);
let failed = 0;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${LABEL}] ${name}${extra ? ` — ${extra}` : ''}`);
  if (!ok) failed += 1;
};
const adb = (...args) => execFileSync(ADB, ['-s', SERIAL, ...args], { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'ignore'] });
const sh = (...args) => adb('shell', ...args);

fs.mkdirSync(SHOTS, { recursive: true });
const shot = (name) => {
  const out = path.join(SHOTS, `android-${LABEL}-${name}.png`);
  // Foldables print a "[Warning] Multiple displays..." line before the PNG when no display id is given; skip to the PNG header.
  const raw = execFileSync(ADB, ['-s', SERIAL, 'exec-out', 'screencap', '-p'], { timeout: 60000, maxBuffer: 64 * 1024 * 1024 });
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const start = raw.indexOf(png);
  fs.writeFileSync(out, start > 0 ? raw.subarray(start) : raw);
  return out;
};

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    return res.result?.value;
  }
  close() {
    this.ws.close();
  }
}

async function connectCDP() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const pid = sh('pidof', PKG).trim();
      if (pid) {
        adb('forward', `tcp:${PORT}`, `localabstract:webview_devtools_remote_${pid}`);
        const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
        const page = list.find((t) => t.type === 'page');
        if (page) {
          const ws = new WebSocket(page.webSocketDebuggerUrl);
          await new Promise((resolve, reject) => {
            ws.addEventListener('open', resolve, { once: true });
            ws.addEventListener('error', reject, { once: true });
          });
          return new CDP(ws);
        }
      }
    } catch {
      // forward not ready yet
    }
    await sleep(500);
  }
  throw new Error('WebView DevTools endpoint did not come up (is this a debug build?)');
}

async function waitFor(cdp, expression, timeout = 10000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try {
      if (await cdp.eval(expression)) return true;
    } catch {
      // page navigating
    }
    await sleep(200);
  }
  return false;
}

async function waitForText(cdp, text, timeout = 10000) {
  return waitFor(cdp, `document.body?.innerText.includes(${JSON.stringify(text)}) === true`, timeout);
}

const serviceDump = () => {
  try {
    return sh('dumpsys', 'activity', 'services', PKG);
  } catch {
    return '';
  }
};
const serviceRunning = () => /PlaybackService/.test(serviceDump()) && /isForeground=true/.test(serviceDump());
const notificationDump = () => sh('dumpsys', 'notification', '--noredact');
// Active notifications live between "Notification List:" and "mArchive" as
// multi-line blocks beginning with NotificationRecord(...pkg=<ours>...).
const activeNotification = () => {
  const dump = notificationDump();
  const list = dump.slice(dump.indexOf('Notification List:'), dump.indexOf('mArchive'));
  const lines = list.split('\n');
  const start = lines.findIndex((l) => l.includes('NotificationRecord') && l.includes(`pkg=${PKG}`));
  if (start < 0) return '';
  const out = [lines[start]];
  for (let i = start + 1; i < lines.length && !lines[i].includes('NotificationRecord'); i += 1) out.push(lines[i]);
  return out.join('\n');
};

async function main() {
  try {
    adb('forward', '--remove', `tcp:${PORT}`);
  } catch {
    // no existing forward
  }
  sh('input', 'keyevent', 'KEYCODE_WAKEUP');
  sh('wm', 'dismiss-keyguard');
  sh('am', 'force-stop', PKG);
  sh('pm', 'clear', PKG);
  sh('pm', 'grant', PKG, 'android.permission.POST_NOTIFICATIONS');
  await sleep(500);
  sh('am', 'start', '-n', `${PKG}/.MainActivity`);
  await sleep(1500);
  const cdp = await connectCDP();

  check('launches to Today', await waitFor(cdp, `document.querySelector('h1')?.textContent.trim() === 'Today'`, 25000));
  await waitFor(cdp, `!!(window.__YAWN_NATIVE__ && window.__YAWN_NATIVE__.system)`, 8000);
  const info = await cdp.eval(`JSON.stringify(window.__YAWN_NATIVE__ || null)`);
  const native = JSON.parse(info || 'null');
  check(
    'native info injected for feedback',
    native && native.platform === 'Android' && native.version === '1.0.0' && /^Android \d/.test(native.system || '') && !!native.device && native.build === '1',
    info,
  );
  check('no service worker in the native app', (await cdp.eval(`'serviceWorker' in navigator ? navigator.serviceWorker.controller === null && !(window.__yawnSW) : true`)) === true);
  shot('today');

  // ---------- Navigation ----------
  await cdp.eval(`location.hash = '#/nsdr'`);
  check('NSDR page shows 10-Minute Reset', await waitForText(cdp, '10-Minute Reset'));
  const nsdrText = await cdp.eval(`document.querySelector('.page').innerText`);
  check('NSDR lists Deep Rest and Yoga Nidra', nsdrText.includes('20-Minute Deep Rest') && nsdrText.includes('Yoga Nidra: Walk Through the Chakras'));
  check('NSDR names Serena and labels AI voice', nsdrText.includes('Serena · AI voice'));
  check('NSDR names the open Yoga Nidra narrator', nsdrText.includes('Amy Carr Hilton'));
  shot('nsdr');

  await cdp.eval(`location.hash = '#/meditation'`);
  check('Meditate page renders', await waitFor(cdp, `!!document.querySelector('.page--pillar.pillar-meditation') && document.body.innerText.includes('3-Minute Reset')`));
  await cdp.eval(`[...document.querySelectorAll('.tab')].find((b) => b.textContent.trim() === 'Timer').click()`);
  check('Timer tab renders', await waitFor(cdp, `!!document.querySelector('.timer-idle')`));
  shot('timer');
  await cdp.eval(`document.querySelector('.timer-start').click()`);
  await sleep(2300);
  const timerText = await cdp.eval(`document.querySelector('.timer-time')?.textContent`);
  check('unguided timer starts and counts down', /^9:5\d$/.test(timerText || '') || timerText === '10:00', `timer=${timerText}`);
  await cdp.eval(`document.querySelector('.timer-live .btn--ghost')?.click()`);
  await sleep(400);

  await cdp.eval(`location.hash = '#/hypnosis'`);
  check('Hypnosis page renders', await waitForText(cdp, 'Clear Focus'));
  const hypText = await cdp.eval(`document.querySelector('.page').innerText`);
  check('Hypnosis lists the 4 originals + open classic', ['2-Minute Reset', 'Softening Stress', 'Nightfall', 'Hypnosis for Stress'].every((t) => hypText.includes(t)));
  check('Hypnosis names Lily and George', hypText.includes('Lily') && hypText.includes('George'));
  shot('hypnosis');

  await cdp.eval(`location.hash = '#/you'`);
  check('You page renders settings', await waitForText(cdp, 'Practice history'));
  check('You page has a feedback button', (await cdp.eval(`document.querySelectorAll('.settings-block .feedback-btn').length`)) === 1);
  await cdp.eval(`document.querySelector('.theme-seg-btn')?.click()`); // System / Light / Dark segmented control
  const themeButtons = await cdp.eval(`[...document.querySelectorAll('.theme-seg-btn')].map((b) => b.textContent.trim())`);
  check('theme control present', Array.isArray(themeButtons) && themeButtons.length >= 2, JSON.stringify(themeButtons));
  shot('you');

  await cdp.eval(`location.hash = '#/credits'`);
  check('Credits page renders', await waitForText(cdp, 'Credits & licenses') || (await waitForText(cdp, 'Open source')));
  const creditsText = await cdp.eval(`document.querySelector('.page').innerText`);
  check('Credits lists 9 open recordings', (await cdp.eval(`document.querySelectorAll('.credit-entry').length`)) === 9);
  check('Credits lists 16 Yawn originals', (await cdp.eval(`document.querySelectorAll('.credit-table-row:not(.credit-table-head)').length`)) === 16);
  check('Credits note open source + MIT', creditsText.includes('MIT') && creditsText.includes('Forgejo') && creditsText.includes('GitHub'));
  shot('credits');

  // ---------- Playback + foreground service ----------
  await cdp.eval(`location.hash = '#/nsdr'`);
  await waitForText(cdp, '10-Minute Reset');
  await cdp.eval(`[...document.querySelectorAll('.featured .btn--accent')][0].click()`);
  check('player opens and starts playing', await waitFor(cdp, `document.querySelector('.player-play')?.getAttribute('aria-label') === 'Pause'`, 15000));
  await sleep(2500);
  const clock = () => cdp.eval(`document.querySelector('.player-times span')?.textContent || ''`);
  const secs = (label) => {
    const m = /(\d+):(\d\d)/.exec(label || '');
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  let t1 = await clock();
  await sleep(3200);
  let t2 = await clock();
  check('audio clock advances', secs(t2) >= secs(t1) + 3, `${t1} -> ${t2}`);
  shot('player');

  check('PlaybackService is a running foreground service', serviceRunning(), serviceDump().match(/isForeground=\w+/)?.[0] || 'not running');
  const notif = activeNotification();
  check('ongoing playback notification names the track', notif.includes('10-Minute Reset') && notif.includes('yawn_playback'), notif.includes('10-Minute Reset') ? 'title ok' : notif.slice(0, 160));

  // Background audio: HOME, wait, return.
  sh('input', 'keyevent', 'KEYCODE_HOME');
  await sleep(4500);
  check('service still running after HOME', serviceRunning());
  sh('am', 'start', '-n', `${PKG}/.MainActivity`);
  await sleep(1200);
  const t3 = await clock();
  check('audio kept playing in the background', secs(t3) >= secs(t2) + 3, `${t2} -> ${t3}`);
  check('player is still in the playing state after returning', (await cdp.eval(`document.querySelector('.player-play')?.getAttribute('aria-label')`)) === 'Pause');
  shot('player-after-background');

  // Pause, hold, resume.
  await cdp.eval(`document.querySelector('.player-play').click()`);
  await sleep(900);
  const p1 = await clock();
  await sleep(2200);
  const p2 = await clock();
  check('clock holds while paused', p1 === p2, `${p1} -> ${p2}`);
  check('PlaybackService stops when paused', !serviceRunning());
  check('notification goes away when paused', activeNotification() === '', activeNotification().slice(0, 120));
  await cdp.eval(`document.querySelector('.player-play').click()`);
  await sleep(2200);
  const r1 = await clock();
  check('resumes after pause', secs(r1) >= secs(p2), `${p2} -> ${r1}`);
  check('PlaybackService restarts on resume', serviceRunning());

  // Close overlay -> mini player -> pause -> close.
  await cdp.eval(`document.querySelector('.player-close').click()`);
  check('mini player shows', await waitFor(cdp, `!!document.querySelector('.mini-player') && !document.querySelector('.player-overlay')`));
  await cdp.eval(`document.querySelector('.mini-play').click()`);
  await sleep(800);
  check('service stops from mini pause', !serviceRunning());
  await cdp.eval(`document.querySelector('.mini-icon[aria-label="Close player"]').click()`);
  check('mini player closes', await waitFor(cdp, `!document.querySelector('.mini-player')`));

  // A second track plays from bundled assets (clear-focus, George voice).
  await cdp.eval(`location.hash = '#/hypnosis'`);
  await waitForText(cdp, 'Clear Focus');
  await cdp.eval(`document.querySelector('.featured .btn--accent').click()`);
  check('a second track opens', await waitFor(cdp, `document.querySelector('.player-title')?.textContent === 'Clear Focus'`, 10000));
  await sleep(2400);
  check('second track plays (George)', await waitFor(cdp, `document.querySelector('.player-play')?.getAttribute('aria-label') === 'Pause'`, 5000) && secs(await clock()) >= 2, await clock());
  await cdp.eval(`document.querySelector('.player-play').click()`);
  await sleep(300);
  await cdp.eval(`document.querySelector('.player-close').click()`);

  // ---------- Feedback: mailto opens a mail app when present; without one, details are copied ----------
  await cdp.eval(`location.hash = '#/today'`);
  await waitFor(cdp, `document.querySelector('h1')?.textContent.trim() === 'Today'`);
  await cdp.eval(`document.querySelector('.today-tools .feedback-btn').click()`);
  await sleep(1800);
  const topAfterMail = sh('dumpsys', 'activity', 'activities');
  const mailOpened = /topResumedActivity=.*(gm|mail|outlook)/i.test(topAfterMail);
  if (mailOpened) {
    const line = (topAfterMail.match(/topResumedActivity=.*/) || [''])[0];
    check('Send feedback opens the installed mail app via mailto', /gm|mail|outlook/i.test(line), line.slice(0, 110));
    // Bring Yawn back, then disable the mail app to exercise the no-mail-app path.
    sh('am', 'start', '-n', `${PKG}/.MainActivity`);
    await sleep(1200);
    for (const pkg of ['com.google.android.gm', 'com.android.email']) {
      try {
        sh('pm', 'disable-user', '--user', '0', pkg);
      } catch {
        // not installed
      }
    }
    await sleep(700);
    sh('am', 'start', '-n', `${PKG}/.MainActivity`);
    await sleep(800);
    await cdp.eval(`location.hash = '#/today'`);
  } else {
    check('no mail app installed; fallback runs directly', true);
  }
  await waitFor(cdp, `document.querySelector('h1')?.textContent.trim() === 'Today'`);
  await cdp.eval(`document.querySelector('.today-tools .feedback-btn').click()`);
  const gotToast = await waitFor(cdp, `!!document.querySelector('.feedback-toast')`, 6000);
  const toast = await cdp.eval(`document.querySelector('.feedback-toast')?.textContent || ''`);
  check('feedback fallback toast appears when no mail app is available', gotToast && toast.includes('No mail app opened'), toast || 'no toast');
  shot('feedback-toast');
  const copied = await cdp.eval(`(async () => { try { const r = await Capacitor.Plugins.Clipboard.read(); return r.value || ''; } catch (e) { return 'ERR ' + e; } })()`);
  check('native clipboard has the feedback details', copied.startsWith('To: support@borodutch.com\nSubject: Yawn feedback (Android 1.0.0)'), String(copied).slice(0, 100).replace(/\n/g, ' | '));
  check(
    'feedback body has native App/System/Device/Language lines',
    /App: Yawn Android 1\.0\.0 \(1\)/.test(copied) && /System: Android \d/.test(copied) && /Device: .+/.test(copied) && /Language: .+/.test(copied),
    String(copied).split('\n').filter((l) => l.includes(':')).slice(0, 5).join(' / '),
  );
  // Restore the emulator's mail app for the next run.
  for (const pkg of ['com.google.android.gm', 'com.android.email']) {
    try {
      sh('pm', 'enable', pkg);
    } catch {
      // not installed
    }
  }

  // ---------- Other static pages reachable in the bundled app ----------
  await cdp.eval(`location.href = '/privacy.html'`);
  await sleep(800);
  const privacy = await cdp.eval(`document.body.innerText.includes('Privacy policy')`);
  check('bundled privacy page opens', privacy === true);
  await cdp.eval(`history.back()`);
  await sleep(800);

  // ---------- Logcat sanity ----------
  const log = sh('logcat', '-d', '-t', '500');
  const crashes = log.split('\n').filter((l) => l.includes('FATAL EXCEPTION') || (l.includes('AndroidRuntime') && l.includes(PKG)));
  check('no crashes in logcat', crashes.length === 0, crashes.slice(0, 2).join(' | '));

  cdp.close();
  console.log(`[${LABEL}] ${failed === 0 ? 'ALL PASSED' : `${failed} FAILED`}`);
  if (failed) process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error(`[${LABEL}] ERROR`, err.message);
    process.exitCode = 1;
  })
  .finally(() => {
    try {
      execFileSync(ADB, ['-s', SERIAL, 'forward', '--remove', `tcp:${PORT}`]);
    } catch {
      // ignore
    }
  });
