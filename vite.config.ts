import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json';
import { languages, MEDIA, pages } from './scripts/site.mjs';

// The recordings are on the server, not in git: `npm run dev` and `npm run preview` take them from there.
const proxy = { '/media': { target: MEDIA, changeOrigin: true } };

export default defineConfig({
  plugins: [react(), languages(), pages()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    rollupOptions: {
      output: {
        chunkFileNames: ({ facadeModuleId }) => (facadeModuleId?.startsWith('\0virtual:language/') ? `assets/lang/${facadeModuleId.split('/')[1]}.[hash].js` : 'assets/[name]-[hash].js'),
      },
    },
  },
  server: { host: '127.0.0.1', port: 5173, proxy },
  preview: { host: '127.0.0.1', port: 4173, proxy },
});
