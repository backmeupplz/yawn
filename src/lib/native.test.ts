import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const deviceInfo = {
  platform: 'ios',
  model: 'iPhone18,1',
  osVersion: '27.2',
};
const appInfo = { version: '1.0.0', build: '1' };

vi.mock('@capacitor/device', () => ({ Device: { getInfo: vi.fn(async () => ({ ...deviceInfo })) } }));
vi.mock('@capacitor/app', () => ({ App: { getInfo: vi.fn(async () => ({ ...appInfo })) } }));
vi.mock('@capacitor/clipboard', () => ({ Clipboard: { write: vi.fn(async () => undefined) } }));

import { bootstrapNativeInfo, copyText, isNativePlatform } from './native';

function stubWindow(capacitor?: { platform: string; native: boolean }) {
  const classes: string[] = [];
  (globalThis as unknown as { window: unknown }).window = {
    Capacitor: capacitor
      ? { isNativePlatform: () => capacitor.native, getPlatform: () => capacitor.platform }
      : undefined,
    __YAWN_NATIVE__: undefined,
  };
  (globalThis as unknown as { document: unknown }).document = {
    documentElement: { classList: { add: (...names: string[]) => classes.push(...names) } },
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      maxTouchPoints: 5,
      userAgent: 'Mozilla/5.0',
      clipboard: { writeText: vi.fn(async () => undefined) },
    },
  });
  (globalThis as unknown as { __APP_VERSION__: string }).__APP_VERSION__ = '1.0.0';
  return classes;
}

describe('native bootstrap', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is a no-op in a browser', async () => {
    stubWindow(undefined);
    expect(isNativePlatform()).toBe(false);
    await bootstrapNativeInfo();
    expect(window.__YAWN_NATIVE__).toBeUndefined();
  });

  it('fills iPhone details on iOS', async () => {
    const classes = stubWindow({ platform: 'ios', native: true });
    expect(isNativePlatform()).toBe(true);
    await bootstrapNativeInfo();
    expect(window.__YAWN_NATIVE__).toEqual({
      platform: 'iPhone',
      version: '1.0.0',
      build: '1',
      system: 'iOS 27.2',
      device: 'iPhone18,1',
    });
    expect(classes).toEqual(['native', 'native-ios']);
  });

  it('reports iPad with iPadOS', async () => {
    stubWindow({ platform: 'ios', native: true });
    deviceInfo.model = 'iPad17,4';
    await bootstrapNativeInfo();
    expect(window.__YAWN_NATIVE__).toMatchObject({ platform: 'iPad', system: 'iPadOS 27.2', device: 'iPad17,4' });
  });

  it('reports Android details', async () => {
    stubWindow({ platform: 'android', native: true });
    deviceInfo.platform = 'android';
    deviceInfo.model = 'Pixel 9';
    deviceInfo.osVersion = '16';
    await bootstrapNativeInfo();
    expect(window.__YAWN_NATIVE__).toEqual({
      platform: 'Android',
      version: '1.0.0',
      build: '1',
      system: 'Android 16',
      device: 'Pixel 9',
    });
  });

  it('sets an immediate fallback before plugins resolve', async () => {
    stubWindow({ platform: 'ios', native: true });
    deviceInfo.platform = 'ios';
    deviceInfo.model = 'iPhone18,1';
    deviceInfo.osVersion = '27.2';
    const pending = bootstrapNativeInfo();
    // Synchronously available before any await.
    expect(window.__YAWN_NATIVE__).toEqual({ platform: 'iPhone', version: '1.0.0' });
    await pending;
    expect(window.__YAWN_NATIVE__?.device).toBe('iPhone18,1');
  });

  it('copyText falls back to the Capacitor clipboard when the web API rejects', async () => {
    stubWindow({ platform: 'android', native: true });
    (navigator as unknown as { clipboard: { writeText: () => Promise<void> } }).clipboard.writeText = vi.fn(async () => {
      throw new Error('denied');
    });
    const { Clipboard } = await import('@capacitor/clipboard');
    expect(await copyText('hello')).toBe(true);
    expect(Clipboard.write).toHaveBeenCalledWith({ string: 'hello' });
  });
});
