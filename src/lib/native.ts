/**
 * Native (Capacitor) helpers. The web app never loads Capacitor's bridge, so
 * every function here is a harmless no-op in a browser.
 */
interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    SystemBars?: { setStyle: (options: { style: 'DARK' | 'LIGHT' }) => Promise<void> };
    /** PlaybackPlugin.java */
    Playback?: { start: (options: { title: string; subtitle: string }) => Promise<void>; stop: () => Promise<void> };
  };
}

export const capacitor = () => (window as { Capacitor?: CapacitorGlobal }).Capacitor;

export const isNativePlatform = (): boolean => Boolean(capacitor()?.isNativePlatform?.());

/**
 * Fills window.__YAWN_NATIVE__ with the same App / System / Device details the
 * other Borodutch apps put in feedback emails, and marks the document so CSS
 * can apply native safe-area rules. Runs once before React renders.
 */
export async function bootstrapNativeInfo(): Promise<void> {
  if (!isNativePlatform()) return;
  const ios = capacitor()?.getPlatform?.() === 'ios';
  document.documentElement.classList.add('native', ios ? 'native-ios' : 'native-android');
  // Immediate fallback so a feedback tap before the plugins resolve still
  // reports the app instead of "Web"; the full details replace this below.
  window.__YAWN_NATIVE__ = { platform: ios ? 'iPhone' : 'Android', version: __APP_VERSION__ };

  try {
    const [{ Device }, { App }] = await Promise.all([import('@capacitor/device'), import('@capacitor/app')]);
    const [{ model, osVersion }, app] = await Promise.all([Device.getInfo(), App.getInfo()]);
    const ipad = ios && (/iPad/i.test(model) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)));
    const system = ipad ? 'iPadOS' : ios ? 'iOS' : 'Android';
    window.__YAWN_NATIVE__ = {
      platform: ipad ? 'iPad' : ios ? 'iPhone' : 'Android',
      version: app.version || __APP_VERSION__,
      build: app.build,
      system: `${system} ${osVersion}`,
      device: model,
    };
  } catch {
    // The fallback above is enough.
  }
}

/** The phone's own clock and battery sign: light on a dark wall, dark on a light one. */
export function setSystemBars(dark: boolean): void {
  capacitor()?.Plugins?.SystemBars?.setStyle({ style: dark ? 'DARK' : 'LIGHT' }).catch(() => undefined);
}

/** Writes text to the clipboard, falling back to Capacitor's native clipboard. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // WKWebView and some Android WebViews reject the async clipboard API without a fresh gesture.
  }
  if (!isNativePlatform()) return false;
  try {
    const { Clipboard } = await import('@capacitor/clipboard');
    await Clipboard.write({ string: text });
    return true;
  } catch {
    return false;
  }
}
