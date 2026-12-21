/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface Window {
  __YAWN_NATIVE__?: {
    platform?: string;
    version?: string;
    build?: string;
    system?: string;
    device?: string;
  };
}
