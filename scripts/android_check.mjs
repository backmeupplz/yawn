// Android emulator QA for Yawn. Drives the WebView through the Chrome
// DevTools Protocol (debug builds expose it) and checks the native bits —
// foreground PlaybackService, notification, background audio, feedback
// fallback + native clipboard — through adb.
//
// Usage: node scripts/android_check.mjs [serial] [label]
import fs from 'node:fs';
import { LABEL, PKG, freshApp, main, openApp, sh, shot, sleep, trySh } from './lib/android.mjs';

const VERSION = JSON.parse(fs.readFileSync('package.json', 'utf8')).version;
let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${LABEL}] ${name}${extra ? ` — ${extra}` : ''}`);
  if (!ok) failed += 1;
};
const shoot = (name) => shot(`scripts/.shots/native/android-${LABEL}-${name}.png`);

const serviceDump = () => trySh('dumpsys', 'activity', 'services', PKG);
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

main(async () => {
  const cdp = await freshApp();

  check('launches to the recordings', await cdp.waitFor(`/^(Start|Resume)$/.test(document.querySelector('.go .start')?.textContent.trim())`, 25000));
  await cdp.waitFor(`!!(window.__YAWN_NATIVE__ && window.__YAWN_NATIVE__.system)`, 8000);
  const info = await cdp.eval(`JSON.stringify(window.__YAWN_NATIVE__ || null)`);
  const native = JSON.parse(info || 'null');
  check(
    'native info injected for feedback',
    native && native.platform === 'Android' && native.version === VERSION && /^Android \d/.test(native.system || '') && !!native.device && !!native.build,
    info,
  );
  check('no service worker in the native app', (await cdp.eval(`'serviceWorker' in navigator ? navigator.serviceWorker.controller === null && !(window.__yawnSW) : true`)) === true);
  await sleep(1200);
  shoot('home');

  // ---------- Navigation ----------
  const section = async (id) => {
    await cdp.eval(`location.hash = '#/${id}'`);
    await cdp.waitFor(`!!document.querySelector('article#${id}')`);
    return cdp.eval(`[...document.querySelectorAll('.list button')].map((b) => b.getAttribute('aria-label'))`);
  };
  const rows = [...(await section('meditation')), ...(await section('hypnosis')), ...(await section('nsdr'))];
  check('it lists all 25 recordings', rows.length === 25, `rows=${rows.length}`);
  check('it lists Yawn originals', ['10-Minute Reset', '20-Minute Deep Rest', 'Clear Focus', '2-Minute Reset', 'Softening Stress', 'Nightfall'].every((t) => rows.some((r) => r.startsWith(`Play ${t}`))));
  check('originals name their AI voice', ['Serena', 'Lily', 'George'].every((v) => rows.some((r) => r.endsWith(`read by ${v}, an AI voice`))));
  check('open recordings name their narrator', rows.some((r) => r.startsWith('Play Yoga Nidra') && r.includes('Amy Carr Hilton')));
  await cdp.click('.ruler button[aria-label="20 minutes"]');
  check('the closest session comes first', await cdp.waitFor(`[...document.querySelectorAll('.near span')].map((s) => s.textContent).join() === '20,25,10,30'`));
  await cdp.click('.ruler button[aria-label="10 minutes"]');
  shoot('nsdr');

  await cdp.eval(`location.hash = '#/timer'`);
  check('Timer page renders', await cdp.waitFor(`!!document.querySelector('.timer-start')`));
  await sleep(1200);
  shoot('timer');
  await cdp.click('.timer-start');
  await sleep(2300);
  const timerText = await cdp.eval(`document.querySelector('.timer-time')?.textContent`);
  check('unguided timer starts and counts down', /^9:5\d$/.test(timerText || '') || timerText === '10:00', `timer=${timerText}`);
  shoot('timer-running');
  await cdp.click('[aria-label="End timer"]');
  await sleep(400);

  await cdp.eval(`location.hash = '#/you'`);
  check('You page renders the week', await cdp.waitFor(`document.querySelectorAll('.days li').length === 7`));
  check('You page has a feedback button', (await cdp.eval(`document.querySelectorAll('.settings .feedback-btn').length`)) === 1);
  const theme = () => cdp.eval(`document.documentElement.dataset.theme`);
  const theme1 = await theme();
  await cdp.click('.theme-toggle');
  await sleep(1200);
  const theme2 = await theme();
  check('the theme button changes the light', theme1 !== theme2, `${theme1} -> ${theme2}`);
  shoot('you');
  await cdp.click('.theme-toggle');

  await cdp.eval(`location.hash = '#/credits'`);
  check('Credits page renders', await cdp.waitFor(`!!document.querySelector('.credits')`));
  const creditsText = await cdp.eval(`document.querySelector('.credits').innerText`);
  check('Credits lists 9 open recordings', (await cdp.eval(`document.querySelectorAll('.credit-entry:not(.credit-entry--yawn)').length`)) === 9);
  check('Credits lists 16 Yawn originals', (await cdp.eval(`document.querySelectorAll('.credit-entry--yawn').length`)) === 16);
  check('Credits note open source + MIT', creditsText.includes('MIT') && creditsText.includes('Forgejo') && creditsText.includes('GitHub'));
  await sleep(800);
  shoot('credits');

  // ---------- Playback + foreground service ----------
  await cdp.eval(`location.hash = '#/nsdr'`);
  await cdp.waitFor(`!!document.querySelector('.list')`);
  await cdp.click('.list [aria-label^="Play 10-Minute Reset"]');
  check('player opens and starts playing', await cdp.waitFor(`document.querySelector('.player-play')?.getAttribute('aria-label') === 'Pause'`, 15000));
  await sleep(2500);
  const clock = () => cdp.eval(`document.querySelector('.player-times .clock')?.textContent || ''`);
  const secs = (label) => {
    const m = /(\d+):(\d\d)/.exec(label || '');
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  let t1 = await clock();
  await sleep(3200);
  let t2 = await clock();
  check('audio clock advances', secs(t2) >= secs(t1) + 3, `${t1} -> ${t2}`);
  shoot('player');

  check('PlaybackService is a running foreground service', serviceRunning(), serviceDump().match(/isForeground=\w+/)?.[0] || 'not running');
  const notif = activeNotification();
  check('ongoing playback notification names the track', notif.includes('10-Minute Reset') && notif.includes('yawn_playback'), notif.includes('10-Minute Reset') ? 'title ok' : notif.slice(0, 160));

  // Background audio: HOME, wait, return.
  sh('input', 'keyevent', 'KEYCODE_HOME');
  await sleep(4500);
  check('service still running after HOME', serviceRunning());
  openApp();
  await sleep(1200);
  const t3 = await clock();
  check('audio kept playing in the background', secs(t3) >= secs(t2) + 3, `${t2} -> ${t3}`);
  check('player is still in the playing state after returning', (await cdp.eval(`document.querySelector('.player-play')?.getAttribute('aria-label')`)) === 'Pause');
  shoot('player-after-background');

  // Pause, hold, resume.
  await cdp.click('.player-play');
  await sleep(900);
  const p1 = await clock();
  await sleep(2200);
  const p2 = await clock();
  check('clock holds while paused', p1 === p2, `${p1} -> ${p2}`);
  check('PlaybackService stops when paused', !serviceRunning());
  check('notification goes away when paused', activeNotification() === '', activeNotification().slice(0, 120));
  await cdp.click('.player-play');
  await sleep(2200);
  const r1 = await clock();
  check('resumes after pause', secs(r1) >= secs(p2), `${p2} -> ${r1}`);
  check('PlaybackService restarts on resume', serviceRunning());

  // Close the player -> mini player -> pause -> close.
  await cdp.click('.player-close');
  check('mini player shows', await cdp.waitFor(`!!document.querySelector('.mini-player') && !document.querySelector('.player[open]')`));
  await cdp.click('.mini-play');
  await sleep(800);
  check('service stops from mini pause', !serviceRunning());
  await cdp.click('.mini-icon[aria-label="Close player"]');
  check('mini player closes', await cdp.waitFor(`!document.querySelector('.mini-player')`));

  // A second track plays from bundled assets (clear-focus, George voice).
  await section('hypnosis');
  await cdp.click('.list [aria-label^="Play Clear Focus"]');
  check('a second track opens', await cdp.waitFor(`document.querySelector('.player-title')?.textContent === 'Clear Focus'`, 10000));
  await sleep(3400);
  check('second track plays (George)', await cdp.waitFor(`document.querySelector('.player-play')?.getAttribute('aria-label') === 'Pause'`, 5000) && secs(await clock()) >= 2, await clock());
  await cdp.click('.player-play');
  await sleep(300);
  await cdp.click('.player-close');

  // ---------- Feedback: mailto opens a mail app when present; without one, details are copied ----------
  // The button is in the header on a tablet and under the big one on a phone.
  const sendFeedback = async () => {
    await cdp.eval(`location.hash = '#/today'`);
    await cdp.waitFor(`window.scrollY === 0 && !!document.querySelector('.go .start')`);
    await cdp.eval(`[...document.querySelectorAll('.feedback-btn')].find((b) => b.checkVisibility()).click()`);
  };
  await cdp.eval(`document.querySelector('.mini-icon[aria-label="Close player"]')?.click()`);
  await sleep(400);
  await sendFeedback();
  // A mail app can take seconds to start, and Yawn can't read the clipboard while another app is in front.
  let topAfterMail = '', mailOpened = false;
  for (let i = 0; i < 8 && !mailOpened; i += 1) {
    await sleep(1000);
    topAfterMail = sh('dumpsys', 'activity', 'activities');
    mailOpened = /topResumedActivity=.*(gm|mail|outlook)/i.test(topAfterMail);
  }
  if (mailOpened) {
    const line = (topAfterMail.match(/topResumedActivity=.*/) || [''])[0];
    check('Send feedback opens the installed mail app via mailto', /gm|mail|outlook/i.test(line), line.slice(0, 110));
    // Bring Yawn back, then disable the mail app to exercise the no-mail-app path.
    openApp();
    await sleep(1200);
    for (const pkg of ['com.google.android.gm', 'com.android.email']) {
      trySh('pm', 'disable-user', '--user', '0', pkg);
    }
    await sleep(700);
    openApp();
    await sleep(800);
  } else {
    check('no mail app installed; fallback runs directly', true);
  }
  await sendFeedback();
  const gotToast = await cdp.waitFor(`!!document.querySelector('.feedback-toast')`, 6000);
  const toast = await cdp.eval(`document.querySelector('.feedback-toast')?.textContent || ''`);
  check('feedback fallback toast appears when no mail app is available', gotToast && toast.includes('No mail app opened'), toast || 'no toast');
  shoot('feedback-toast');
  const copied = await cdp.eval(`(async () => { try { const r = await Capacitor.Plugins.Clipboard.read(); return r.value || ''; } catch (e) { return 'ERR ' + e; } })()`);
  check('native clipboard has the feedback details', copied.startsWith(`To: support@borodutch.com\nSubject: Yawn feedback (Android ${VERSION})`), String(copied).slice(0, 100).replace(/\n/g, ' | '));
  check(
    'feedback body has native App/System/Device/Language lines',
    copied.includes(`App: Yawn Android ${VERSION} (`) && /System: Android \d/.test(copied) && /Device: .+/.test(copied) && /Language: .+/.test(copied),
    String(copied).split('\n').filter((l) => l.includes(':')).slice(0, 5).join(' / '),
  );
  // Restore the emulator's mail app for the next run.
  for (const pkg of ['com.google.android.gm', 'com.android.email']) {
    trySh('pm', 'enable', pkg);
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
});
