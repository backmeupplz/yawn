/**
 * Native (Capacitor) helpers. The web app never loads Capacitor's bridge, so
 * every function here is a harmless no-op in a browser.
 */
type CapacitorGlobal = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: { SystemBars?: { setStyle: (options: { style: 'DARK' | 'LIGHT' }) => Promise<void> } };
};

function cap(): CapacitorGlobal | undefined {
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

export function isNativePlatform(): boolean {
  try {
    return Boolean(cap()?.isNativePlatform?.());
  } catch {
    return false;
  }
}

/**
 * Fills window.__YAWN_NATIVE__ with the same App / System / Device details the
 * other Borodutch apps put in feedback emails, and marks the document so CSS
 * can apply native safe-area rules. Runs once before React renders.
 */
export async function bootstrapNativeInfo(): Promise<void> {
  const bridge = cap();
  if (!bridge?.isNativePlatform?.()) return;
  const nativePlatform = bridge.getPlatform?.() || 'native';
  document.documentElement.classList.add('native', `native-${nativePlatform}`);
  // Immediate fallback so a feedback tap before the plugins resolve still
  // reports the app instead of "Web"; the full details replace this below.
  window.__YAWN_NATIVE__ = {
    platform: nativePlatform === 'ios' ? 'iPhone' : nativePlatform === 'android' ? 'Android' : 'Native',
    version: __APP_VERSION__,
  };

  try {
    const [{ Device }, { App }] = await Promise.all([import('@capacitor/device'), import('@capacitor/app')]);
    const [info, app] = await Promise.all([Device.getInfo(), App.getInfo()]);
    const model = info.model || '';
    const osVersion = info.osVersion || '';
    const version = app.version || __APP_VERSION__;
    const build = app.build ? String(app.build) : '';

    if (info.platform === 'ios') {
      const ipad = /iPad/i.test(model) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
      window.__YAWN_NATIVE__ = {
        platform: ipad ? 'iPad' : 'iPhone',
        version,
        build,
        system: `${ipad ? 'iPadOS' : 'iOS'} ${osVersion}`.trim(),
        device: model,
      };
    } else {
      window.__YAWN_NATIVE__ = {
        platform: 'Android',
        version,
        build,
        system: `Android ${osVersion}`.trim(),
        device: model,
      };
    }
  } catch {
    window.__YAWN_NATIVE__ = {
      platform: nativePlatform === 'ios' ? 'iPhone' : 'Android',
      version: __APP_VERSION__,
    };
  }
}

/** The phone's own clock and battery sign: light on a dark wall, dark on a light one. */
export function setSystemBars(dark: boolean): void {
  cap()?.Plugins?.SystemBars?.setStyle({ style: dark ? 'DARK' : 'LIGHT' }).catch(() => undefined);
}

/** Writes text to the clipboard, falling back to Capacitor's native clipboard. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // WKWebView and some Android WebViews reject the async clipboard API without a fresh gesture.
  }
  if (isNativePlatform()) {
    try {
      const { Clipboard } = await import('@capacitor/clipboard');
      await Clipboard.write({ string: text });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
