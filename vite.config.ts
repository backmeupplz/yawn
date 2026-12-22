import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json';
import { ADDRESSES } from './src/data/addresses';

const SITE = 'https://useyawn.com/';
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** A page for every address, with its own title and description for search engines and shared links, and the sitemap. */
const pages = (): Plugin => ({
  name: 'pages',
  enforce: 'post',
  generateBundle(_, bundle) {
    const home = bundle['index.html'];
    if (home?.type !== 'asset') throw new Error('index.html is not built yet');
    const html = String(home.source);
    for (const [path, { title, description }] of Object.entries(ADDRESSES)) {
      let page = html.replace(/<title>[^<]*/, `<title>${escape(title)}`).replaceAll(`"${SITE}"`, `"${SITE}${path}"`);
      const say = (name: string, text: string) => {
        page = page.replace(new RegExp(`((?:name|property)="${name}"\\s+content=")[^"]*`), (_all, start) => start + escape(text));
      };
      for (const name of ['og:title', 'twitter:title']) say(name, title);
      if (description) for (const name of ['description', 'og:description', 'twitter:description']) say(name, description);
      this.emitFile({ type: 'asset', fileName: `${path}.html`, source: page });
    }
    const urls = ['', ...Object.keys(ADDRESSES).filter((path) => path !== 'you')];
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((path) => `  <url><loc>${SITE}${path}</loc></url>\n`).join('')}</urlset>\n`,
    });
  },
});

export default defineConfig({
  plugins: [react(), pages()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
});
