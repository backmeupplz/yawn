// What the build makes of i18n/ and catalogue/: the words of each language, a page for every address, and the service worker.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { addresses } from '../src/data/addresses';
import { catalogue } from './catalogue.mjs';
import { LANGUAGES } from './i18n.mjs';

const SITE = 'https://useyawn.com/';
/** Where the recordings are while developing. MEDIA=http://... is another copy. */
export const MEDIA = process.env.MEDIA ?? SITE;
const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const read = (lang) => JSON.parse(fs.readFileSync(`i18n/${lang}.json`, 'utf8'));

/** PSEUDO=1 stands in for translations, to see whether the layout holds: "de" is 40% longer, "ar" is right to left. */
const PSEUDO = !!process.env.PSEUDO;
const SPOKEN = PSEUDO ? ['en', 'de', 'ar'] : LANGUAGES.filter((lang) => fs.existsSync(`i18n/${lang}.json`));
function pseudo(value, lang) {
  if (!PSEUDO || lang === 'en' || value === null || typeof value === 'number' || typeof value === 'boolean') return value;
  if (typeof value === 'object') {
    const kept = ['id', 'pillar', 'source', 'language', 'audio', 'voice', 'license'];
    return (Array.isArray(value) ? value.map((v) => pseudo(v, lang)) : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, kept.includes(k) ? v : pseudo(v, lang)])));
  }
  const text = String(value);
  if (lang === 'de') return text + text.replace(/\{\w+\}|[^\p{L} ]/gu, '').slice(0, Math.ceil(text.length * 0.4)).trimEnd();
  return text.replace(/\{\w+\}|[a-z]/gi, (c) => (c.length > 1 ? c : 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'[c.toLowerCase().charCodeAt(0) - 97]));
}

export const language = (lang) => ({
  texts: pseudo({ ...read('en'), ...(PSEUDO ? {} : read(lang)) }, lang),
  sessions: pseudo(catalogue(lang).sessions, lang),
});

/** The words of each language as a module of its own, so a page only loads one. */
export const languages = () => ({
  name: 'languages',
  resolveId: (id) => (id === 'virtual:languages' || id.startsWith('virtual:language/') ? `\0${id}` : undefined),
  load(id) {
    if (id === '\0virtual:languages') return `export default {${SPOKEN.map((l) => `${JSON.stringify(l)}: () => import('virtual:language/${l}')`)}}`;
    const lang = id.split('\0virtual:language/')[1];
    if (!lang) return;
    for (const file of ['catalogue/sessions.json', ...['en', lang].flatMap((l) => [`i18n/${l}.json`, `i18n/sessions/${l}.json`])]) if (fs.existsSync(file)) this.addWatchFile(fs.realpathSync(file));
    return `export default ${JSON.stringify(language(lang))}`;
  },
});

/** A page for every address in every language, with its own title and description for search engines and shared links; the sitemap,
 *  the catalogue the apps read, and the service worker, which knows exactly what this build is made of. *  @returns {import('vite').Plugin} */
export const pages = () => ({
  name: 'pages',
  enforce: 'post',
  generateBundle(_, bundle) {
    const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });
    const home = bundle['index.html'];
    if (home?.type !== 'asset') throw new Error('index.html is not built yet');
    const words = Object.fromEntries(
      Object.values(bundle).flatMap((file) => {
        const lang = file.type === 'chunk' && file.facadeModuleId?.split('\0virtual:language/')[1];
        return lang ? [[lang, `/${file.fileName}`]] : [];
      }),
    );
    const html = String(home.source);
    const link = (lang, path) => `${SITE}${lang === 'en' ? '' : `${lang}/`}${path}`;
    const urls = [];

    for (const lang of SPOKEN) {
      const { texts, sessions } = language(lang), t = (key) => texts[key];
      const { language: code, region } = new Intl.Locale(lang).maximize();
      const all = { '': { title: t('seo.title'), description: t('seo.description'), share: t('seo.share') }, ...addresses(t, sessions) };
      for (const [path, { title, description, share = description }] of Object.entries(all)) {
        const others = SPOKEN.length > 1 ? [...SPOKEN, 'x-default'].map((l) => `<link rel="alternate" hreflang="${l}" href="${link(l === 'x-default' ? 'en' : l, path)}" />`) : [];
        let page = html
          .replace('<html lang="en"', `<html lang="${lang}"${lang === 'ar' ? ' dir="rtl"' : ''}`)
          .replace(/<title>[^<]*/, `<title>${escape(title)}`)
          .replace(/<noscript>[^<]*/, `<noscript>${escape(t('seo.noscript'))}`)
          .replaceAll(`"${SITE}"`, `"${link(lang, path)}"`)
          .replace('</title>', () => `</title>\n    ${[...others, `<link rel="modulepreload" crossorigin href="${words[lang]}" />`].join('\n    ')}`);
        for (const [name, text] of [
          ['og:locale', `${code}_${region}`],
          ['og:title', title], ['twitter:title', title],
          ['description', description], ['og:description', share], ['twitter:description', share],
          ['og:image:alt', t('seo.picture')], ['twitter:image:alt', t('seo.picture')],
        ]) if (text) page = page.replace(new RegExp(`((?:name|property)="${name}"\\s+content=")[^"]*`), (_all, start) => start + escape(text));
        if (lang === 'en' && !path) home.source = page;
        else emit(`${lang === 'en' ? '' : `${lang}/`}${path || 'index'}.html`, page);
        if (path !== 'you') urls.push(link(lang, path));
      }
    }
    emit('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${url}</loc></url>\n`).join('')}</urlset>\n`);

    for (const lang of LANGUAGES) emit(`catalogue/v1/${lang}.json`, JSON.stringify(catalogue(lang)));

    const files = ['index.html', 'privacy.html', 'support.html', 'manifest.webmanifest', 'favicon.svg', 'fonts/yawn-sans.woff2', 'icons/icon-192.png'];
    const own = Object.keys(bundle).filter((name) => name.startsWith('assets/') && (!name.startsWith('assets/lang/') || `/${name}` === words.en));
    const entry = Object.values(bundle).find((file) => file.type === 'chunk' && file.isEntry).fileName;
    const build = {
      files: [entry, ...own.filter((name) => name !== entry), ...files].map((name) => `/${name}`),
      languages: words,
      sounds: ['rain', 'ocean', 'hum'].map((name) => `/audio/ambient/${name}.mp3`).concat('/audio/bells/bell-soft.mp3', '/audio/bells/bell-double.mp3'),
    };
    const parts = crypto.createHash('sha256').update(JSON.stringify(build)).update(String(home.source));
    for (const name of files.slice(1)) parts.update(fs.readFileSync(`public/${name}`));
    emit('sw.js', fs.readFileSync('src/sw.js', 'utf8').replace('self.BUILD', JSON.stringify({ id: parts.digest('hex').slice(0, 10), ...build })));
  },
});
