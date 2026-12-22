import type { Track } from '../types';

export const minutesOf = (seconds: number) => Math.max(1, Math.round(seconds / 60));
export const spoken = (minutes: number) => (minutes === 1 ? '1 minute' : `${minutes} minutes`);

/** The name next to its minutes on a ruler or a list, where "10-Minute Reset" would say 10 twice. */
export const rulerName = (track: Track) => track.shortTitle.replace(/^\d+-Min(ute)? /, '');

export const readBy = (track: Track) => (track.source === 'open' ? `with ${track.narrator}` : `read by ${track.voiceName}, an AI voice`);
