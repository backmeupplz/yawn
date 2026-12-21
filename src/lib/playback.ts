import { isNativePlatform } from './native';

interface NativePlaybackPlugin {
  start: (opts: { title: string; subtitle: string }) => Promise<void>;
  stop: () => Promise<void>;
}

interface NativePlaybackTrack {
  title: string;
  narrator: string;
  duration: number;
}

type CapacitorWindow = {
  Capacitor?: {
    getPlatform?: () => string;
    Plugins?: Record<string, NativePlaybackPlugin | undefined>;
  };
};

let active = false;

function plugin(): NativePlaybackPlugin | undefined {
  const cap = (window as unknown as CapacitorWindow).Capacitor;
  if (!cap || cap.getPlatform?.() !== 'android') return undefined;
  return cap.Plugins?.Playback;
}

/**
 * Android keeps WebView audio alive in the background through a small
 * foreground service (PlaybackService.java). iOS uses the audio background
 * mode and AVAudioSession, so it needs no JS call.
 */
export function syncNativePlayback(playing: boolean, track: NativePlaybackTrack | null): void {
  if (!isNativePlatform()) return;
  const playback = plugin();
  if (!playback) return;
  if (playing && track) {
    active = true;
    const minutes = Math.max(1, Math.round(track.duration / 60));
    void playback
      .start({ title: track.title, subtitle: `${track.narrator} · ${minutes} min` })
      .catch(() => undefined);
  } else if (active) {
    active = false;
    void playback.stop().catch(() => undefined);
  }
}
