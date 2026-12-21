// Captures Play Store screenshots from an Android emulator (debug build, CDP-driven).
// Usage: node scripts/android-store-shots.mjs <serial> <label> <outDir>
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ANDROID_HOME = process.env.ANDROID_HOME || '/opt/homebrew/share/android-commandlinetools';
const ADB = path.join(ANDROID_HOME, 'platform-tools', 'adb');
const SERIAL = process.argv[2] || 'emulator-5554';
const LABEL = process.argv[3] || 'phone';
const OUT = path.resolve(process.argv[4] || '/tmp/yawn-android-shots');
const PKG = 'com.borodutch.yawn';
const PORT = 9222 + (Number(process.env.CDP_PORT_OFFSET) || 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const adb = (...args) => execFileSync(ADB, ['-s', SERIAL, ...args], { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'ignore'] });
const sh = (...args) => adb('shell', ...args);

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
}

async function connect() {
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
      // retry
    }
    await sleep(500);
  }
  throw new Error('CDP endpoint not found');
}

async function waitFor(cdp, expr, timeout = 15000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try {
      if (await cdp.eval(expr)) return true;
    } catch {
      // navigating
    }
    await sleep(200);
  }
  return false;
}

async function shot(name) {
  const raw = execFileSync(ADB, ['-s', SERIAL, 'exec-out', 'screencap', '-p'], { timeout: 60000, maxBuffer: 64 * 1024 * 1024 });
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const start = raw.indexOf(png);
  const file = path.join(OUT, name);
  fs.writeFileSync(file, start > 0 ? raw.subarray(start) : raw);
  console.log('wrote', file);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  try {
    adb('forward', '--remove', `tcp:${PORT}`);
  } catch {
    // none
  }
  sh('input', 'keyevent', 'KEYCODE_WAKEUP');
  sh('wm', 'dismiss-keyguard');
  sh('am', 'force-stop', PKG);
  sh('pm', 'clear', PKG);
  sh('pm', 'grant', PKG, 'android.permission.POST_NOTIFICATIONS');
  // System UI demo mode for a clean status bar.
  sh('settings', 'put', 'global', 'sysui_demo_allowed', '1');
  for (const args of [
    ['am', 'broadcast', '-a', 'com.android.systemui.demo', '-e', 'command', 'enter'],
    ['am', 'broadcast', '-a', 'com.android.systemui.demo', '-e', 'command', 'clock', '-e', 'hhmm', '0941'],
    ['am', 'broadcast', '-a', 'com.android.systemui.demo', '-e', 'command', 'battery', '-e', 'level', '100', '-e', 'plugged', 'false'],
    ['am', 'broadcast', '-a', 'com.android.systemui.demo', '-e', 'command', 'network', '-e', 'wifi', 'show', '-e', 'level', '4', '-e', 'mobile', 'hide', '-e', 'airplane', 'hide'],
    ['am', 'broadcast', '-a', 'com.android.systemui.demo', '-e', 'command', 'notifications', '-e', 'visible', 'false'],
  ]) {
    sh(...args);
  }
  await sleep(700);
  sh('am', 'start', '-n', `${PKG}/.MainActivity`);
  await sleep(1500);
  const cdp = await connect();

  await waitFor(cdp, `document.body?.innerText.includes('Today')`, 25000);
  // Always capture in the light theme, even when the emulator's system UI is dark.
  await cdp.eval(`localStorage.setItem('yawn.v1.theme', '"light"'); location.reload();`);
  await sleep(900);
  await waitFor(cdp, `document.querySelector('h1')?.textContent.trim() === 'Today'`, 15000);
  await waitFor(cdp, `document.documentElement.dataset.theme === 'light'`, 8000);
  await sleep(700);
  await shot('01-today.png');

  await cdp.eval(`location.hash = '#/nsdr'`);
  await waitFor(cdp, `document.body.innerText.includes('10-Minute Reset')`);
  await sleep(700);
  await shot('02-nsdr.png');

  await cdp.eval(`document.querySelector('.featured .btn--accent').click()`);
  await waitFor(cdp, `document.querySelector('.player-play')?.getAttribute('aria-label') === 'Pause'`);
  await sleep(2800);
  await shot('03-player.png');
  await cdp.eval(`document.querySelector('.player-play').click()`);
  await sleep(500);
  await cdp.eval(`document.querySelector('.player-close').click()`);
  await sleep(500);
  await cdp.eval(`document.querySelector('.mini-icon[aria-label="Close player"]')?.click()`);
  await sleep(400);

  await cdp.eval(`location.hash = '#/hypnosis'`);
  await waitFor(cdp, `document.body.innerText.includes('Clear Focus')`);
  await sleep(700);
  await shot('04-hypnosis.png');

  await cdp.eval(`location.hash = '#/meditation'`);
  await waitFor(cdp, `!!document.querySelector('.page--pillar.pillar-meditation')`);
  await cdp.eval(`[...document.querySelectorAll('.tab')].find((b) => b.textContent.trim() === 'Timer').click()`);
  await waitFor(cdp, `!!document.querySelector('.timer-idle')`);
  await sleep(700);
  await shot('05-timer.png');

  cdp.ws.close();
  // Leave demo mode so the emulator's status bar is normal again.
  sh('am', 'broadcast', '-a', 'com.android.systemui.demo', '-e', 'command', 'exit');
  try {
    adb('forward', '--remove', `tcp:${PORT}`);
  } catch {
    // ignore
  }
  console.log(`[${LABEL}] captured 5 screenshots into ${OUT}`);
}

main().catch((err) => {
  console.error(`[${LABEL}] ERROR`, err.message);
  process.exitCode = 1;
});
