import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/instrument-serif/400.css';
import '@fontsource-variable/dm-sans/wght.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// The native apps bundle the same files locally and inject window.__YAWN_NATIVE__,
// so the web service worker is only registered in a browser.
if ('serviceWorker' in navigator && import.meta.env.PROD && !window.__YAWN_NATIVE__) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline support is a progressive enhancement.
    });
  });
}
