// Drives the debug build on an emulator: adb for the system, the Chrome DevTools Protocol for the WebView.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const PKG = 'com.borodutch.yawn';
export const SERIAL = process.argv[2] || 'emulator-5554';
export const LABEL = process.argv[3] || 'phone';
const ADB = path.join(process.env.ANDROID_HOME || '/opt/homebrew/share/android-commandlinetools', 'platform-tools', 'adb');
const PORT = 9222 + (Number(process.env.CDP_PORT_OFFSET) || 0);

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const adb = (...args) => execFileSync(ADB, ['-s', SERIAL, ...args], { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'ignore'] });
export const sh = (...args) => adb('shell', ...args);
/** For what may already be done or not be installed. */
export const trySh = (...args) => {
  try {
    return sh(...args);
  } catch {
    return '';
  }
};

export function shot(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // Foldables print a "[Warning] Multiple displays..." line before the PNG when no display id is given; skip to the PNG header.
  const raw = execFileSync(ADB, ['-s', SERIAL, 'exec-out', 'screencap', '-p'], { timeout: 60000, maxBuffer: 64 * 1024 * 1024 });
  fs.writeFileSync(file, raw.subarray(Math.max(0, raw.indexOf(Buffer.from('\x89PNG', 'latin1')))));
}

/** Starts the app with nothing stored. `prepare` runs after the reset and before the start. */
export async function freshApp(prepare = () => {}) {
  sh('input', 'keyevent', 'KEYCODE_WAKEUP');
  sh('wm', 'dismiss-keyguard');
  sh('am', 'force-stop', PKG);
  sh('pm', 'clear', PKG);
  sh('pm', 'grant', PKG, 'android.permission.POST_NOTIFICATIONS');
  prepare();
  await sleep(500);
  openApp();
  await sleep(1500);
  return connect();
}
export const openApp = () => sh('am', 'start', '-n', `${PKG}/.MainActivity`);

async function connect() {
  for (let i = 0; i < 40; i += 1) {
    try {
      adb('forward', `tcp:${PORT}`, `localabstract:webview_devtools_remote_${sh('pidof', PKG).trim()}`);
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
      await new Promise((resolve, reject) => {
        ws.addEventListener('open', resolve, { once: true });
        ws.addEventListener('error', reject, { once: true });
      });
      return devtools(ws);
    } catch {
      await sleep(500); // not ready yet
    }
  }
  throw new Error('WebView DevTools endpoint did not come up (is this a debug build?)');
}

function devtools(ws) {
  let last = 0;
  const pending = new Map();
  ws.addEventListener('message', ({ data }) => {
    const { id, error, result } = JSON.parse(data);
    const call = pending.get(id);
    pending.delete(id);
    if (error) call?.reject(new Error(error.message));
    else call?.resolve(result);
  });
  const evaluate = async (expression) => {
    const res = await new Promise((resolve, reject) => {
      pending.set((last += 1), { resolve, reject });
      ws.send(JSON.stringify({ id: last, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
    });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    return res.result?.value;
  };
  const waitFor = async (expression, timeout = 15000) => {
    for (const end = Date.now() + timeout; Date.now() < end; await sleep(200)) {
      if (await evaluate(expression).catch(() => false)) return true; // it throws while the page navigates
    }
    return false;
  };
  return { eval: evaluate, waitFor, click: (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`), close: () => ws.close() };
}

export function main(body) {
  body()
    .catch((err) => {
      console.error(`[${LABEL}] ERROR`, err.message);
      process.exitCode = 1;
    })
    .finally(() => {
      try {
        adb('forward', '--remove', `tcp:${PORT}`);
      } catch {
        // It never came up.
      }
    });
}
