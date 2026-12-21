import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/instrument-serif/400.css';
import '@fontsource-variable/dm-sans/wght.css';
import './styles.css';
import App from './App';
import { bootstrapNativeInfo, isNativePlatform } from './lib/native';

const native = isNativePlatform();
if (native) void bootstrapNativeInfo();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// The native apps serve the same files locally inside a WebView, so the web
// service worker is only registered in a browser.
if ('serviceWorker' in navigator && import.meta.env.PROD && !native) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline support is a progressive enhancement.
    });
  });
}
