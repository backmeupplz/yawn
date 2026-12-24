// Joins catalogue/sessions.json with i18n/sessions/<lang>.json into what the clients read: catalogue/v1/<lang>.json (SPEC.md).
//   node scripts/catalogue.mjs [out folder]      the web build and the apps' bundled snapshots use the same files
import fs from 'node:fs';
import path from 'node:path';
import { LANGUAGES } from './i18n.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (file) => (fs.existsSync(path.join(ROOT, file)) ? JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')) : {});

export function catalogue(lang) {
  const en = read('i18n/sessions/en.json'), own = read(`i18n/sessions/${lang}.json`);
  const sessions = read('catalogue/sessions.json').map(({ audio, chapters, model, ...session }) => {
    if (!en[session.id]) throw new Error(`${session.id} has no words in i18n/sessions/en.json`);
    const words = { ...en[session.id], ...own[session.id] };
    if ((words.chapters ?? []).length !== chapters.length) words.chapters = en[session.id].chapters;
    words.chapters ??= [];
    if (words.chapters.length !== chapters.length) throw new Error(`${session.id}: chapters and their names do not match`);
    return {
      ...session,
      audio: { url: `https://useyawn.com/media/${audio.file}`, bytes: audio.bytes, sha256: audio.sha256 },
      title: words.title,
      short: words.short,
      hook: words.hook,
      description: words.description,
      when: words.when,
      chapters: chapters.map((t, i) => ({ t, label: words.chapters[i] })),
      note: words.note ?? null,
    };
  });
  return { version: 1, sessions };
}

if (process.argv[1] === import.meta.filename) {
  const out = path.resolve(process.argv[2] ?? path.join(ROOT, 'public/catalogue/v1'));
  fs.mkdirSync(out, { recursive: true });
  for (const lang of LANGUAGES) fs.writeFileSync(path.join(out, `${lang}.json`), JSON.stringify(catalogue(lang)));
  console.log(`${LANGUAGES.length} languages, ${catalogue('en').sessions.length} sessions -> ${out}`);
}
