// Captures Play Store screenshots from an Android emulator (debug build, CDP-driven).
// Usage: node scripts/android-store-shots.mjs <serial> <label> <outDir>
import path from 'node:path';
import { LABEL, freshApp, main, sh, shot, sleep } from './lib/android.mjs';

const OUT = path.resolve(process.argv[4] || 'scripts/.shots/store');
const shoot = (name) => shot(path.join(OUT, name));

function cleanStatusBar() {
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
}

main(async () => {
  const cdp = await freshApp(cleanStatusBar);

  await cdp.waitFor(`!!document.querySelector('.go .start')`, 25000);
  // Always capture in the light theme, even when the emulator's system UI is dark.
  await cdp.eval(`localStorage.setItem('yawn.v1.theme', '"light"'); location.reload();`);
  await sleep(900);
  await cdp.waitFor(`!!document.querySelector('.stage.live')`, 15000);
  await cdp.waitFor(`document.documentElement.dataset.theme === 'light'`, 8000);
  await sleep(1500);
  shoot('01-today.png');

  const section = async (id) => {
    await cdp.eval(`location.hash = '#/${id}'`);
    await cdp.waitFor(`!!document.querySelector('article#${id}')`);
    await sleep(1200);
  };
  await section('meditation');
  shoot('02-meditation.png');

  await section('nsdr');
  await cdp.click('.list [aria-label^="Play 10-Minute Reset"]');
  await cdp.waitFor(`document.querySelector('.player-play')?.getAttribute('aria-label') === 'Pause'`);
  await sleep(2800);
  shoot('03-player.png');
  await cdp.click('.player-play');
  await sleep(500);
  await cdp.click('.player-close');
  await sleep(500);
  await cdp.eval(`document.querySelector('.mini-icon[aria-label="Close player"]')?.click()`);
  await sleep(400);

  await section('hypnosis');
  shoot('04-hypnosis.png');

  await cdp.eval(`location.hash = '#/timer'`);
  await cdp.waitFor(`!!document.querySelector('.timer-start')`);
  await sleep(1200);
  shoot('05-timer.png');

  cdp.close();
  // Leave demo mode so the emulator's status bar is normal again.
  sh('am', 'broadcast', '-a', 'com.android.systemui.demo', '-e', 'command', 'exit');
  console.log(`[${LABEL}] captured 5 screenshots into ${OUT}`);
});
