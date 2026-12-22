import { capacitor } from './native';
import { minutesOf } from './tracks';
import type { Track } from '../types';

let active = false;

/**
 * Android keeps WebView audio alive in the background through a small
 * foreground service (PlaybackService.java). iOS uses the audio background
 * mode and AVAudioSession, so it needs no JS call.
 */
export function syncNativePlayback(playing: boolean, track: Track | undefined): void {
  const bridge = capacitor();
  const playback = bridge?.getPlatform?.() === 'android' ? bridge.Plugins?.Playback : undefined;
  if (!playback) return;
  if (playing && track) {
    active = true;
    playback.start({ title: track.title, subtitle: `${track.narrator} · ${minutesOf(track.duration)} min` }).catch(() => {});
  } else if (active) {
    active = false;
    playback.stop().catch(() => {});
  }
}
