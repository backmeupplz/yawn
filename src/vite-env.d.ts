/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface Window {
  __YAWN_NATIVE__?: Omit<import('./lib/feedback').FeedbackAbout, 'language'>;
}
