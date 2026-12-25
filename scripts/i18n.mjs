// The words of all three clients come from i18n/<lang>.json. This checks every language against English and writes the apps' resources.
//   node scripts/i18n.mjs            check and write
//   node scripts/i18n.mjs --check    check only, and that what is written is up to date
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
export const LANGUAGES = ['en', 'ar', 'de', 'es', 'es-MX', 'fr', 'hi', 'id', 'it', 'ja', 'ko', 'nl', 'pl', 'pt-BR', 'pt-PT', 'ru', 'sv', 'th', 'tr', 'uk', 'vi', 'zh-Hans', 'zh-Hant'];
const ANDROID = { 'es-MX': 'b+es+419', id: 'in', 'pt-BR': 'pt', 'pt-PT': 'pt-rPT', 'zh-Hans': 'zh', 'zh-Hant': 'b+zh+Hant' };
const ORDER = ['zero', 'one', 'two', 'few', 'many', 'other'];
const NUMBERS = new Set(['n', 'h', 'm']);

const read = (lang) => JSON.parse(fs.readFileSync(path.join(ROOT, `i18n/${lang}.json`), 'utf8'));
const holes = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
const forms = (value) => (typeof value === 'string' ? [value] : Object.values(value));

/** What is wrong with a language, one line each. */
export function problems(lang, en, own) {
  const out = [];
  const plurals = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;
  for (const key of Object.keys(en)) {
    const value = own[key];
    if (value === undefined) {
      out.push(`${lang} ${key}: missing`);
      continue;
    }
    if ((typeof value === 'string') !== (typeof en[key] === 'string')) {
      out.push(`${lang} ${key}: ${typeof en[key] === 'string' ? 'takes no' : 'needs'} plural forms`);
      continue;
    }
    if (typeof value !== 'string') for (const c of plurals) if (!value[c]) out.push(`${lang} ${key}: no "${c}" form`);
    const want = new Set(forms(en[key]).flatMap(holes));
    for (const text of forms(value)) {
      if (!text.trim()) out.push(`${lang} ${key}: empty`);
      const got = new Set(holes(text));
      // A form for exactly one may leave the number out ("your latest answer").
      for (const h of want) if (!got.has(h) && !(h === 'n' && typeof value !== 'string' && text !== value.other)) out.push(`${lang} ${key}: {${h}} is missing`);
      for (const h of got) if (!want.has(h)) out.push(`${lang} ${key}: {${h}} is not in the English`);
    }
  }
  for (const key of Object.keys(own)) if (!(key in en)) out.push(`${lang} ${key}: not in the English`);
  return out;
}

/** {name} -> %1$s or %1$d; the numbers follow the English order, so every language can use its own. */
function printf(text, order, ios) {
  const out = order.length ? text.replace(/%/g, '%%') : text;
  return out.replace(/\{(\w+)\}/g, (_, h) => `%${order.indexOf(h) + 1}$${NUMBERS.has(h) ? (ios ? 'lld' : 'd') : ios ? '@' : 's'}`);
}
const xml = (text) =>
  text.replace(/\\/g, '\\\\').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/^([@?])/, '\\$1');
const name = (key) => key.replace(/\./g, '_');

function android(all, lang) {
  const lines = Object.entries(all[lang]).map(([key, value]) => {
    const order = [...new Set(forms(all.en[key]).flatMap(holes))];
    if (typeof value === 'string') return `    <string name="${name(key)}">${xml(printf(value, order))}</string>`;
    const items = ORDER.filter((c) => value[c]).map((c) => `        <item quantity="${c}">${xml(printf(value[c], order))}</item>`);
    return `    <plurals name="${name(key)}">\n${items.join('\n')}\n    </plurals>`;
  });
  const app = lang === 'en' ? '    <string name="app_name" translatable="false">Yawn</string>\n' : '';
  return `<?xml version="1.0" encoding="utf-8"?>\n<!-- Written by scripts/i18n.mjs from i18n/${lang}.json -->\n<resources>\n${app}${lines.join('\n')}\n</resources>\n`;
}

function ios(all) {
  const strings = {};
  for (const key of Object.keys(all.en)) {
    const order = [...new Set(forms(all.en[key]).flatMap(holes))];
    const unit = (value) => ({ stringUnit: { state: 'translated', value: printf(value, order, true) } });
    strings[key] = {
      extractionState: 'manual',
      localizations: Object.fromEntries(
        LANGUAGES.filter((l) => all[l]?.[key]).map((l) => {
          const value = all[l][key];
          return [l, typeof value === 'string' ? unit(value) : { variations: { plural: Object.fromEntries(ORDER.filter((c) => value[c]).map((c) => [c, unit(value[c])])) } }];
        }),
      ),
    };
  }
  return `${JSON.stringify({ sourceLanguage: 'en', strings, version: '1.0' }, null, 2)}\n`;
}

/** Why iOS asks for Apple Health, in the words that stand next to the switch. The App Store wants a reason to read too, although Yawn never asks for that. */
const purpose = (all) => {
  const localizations = Object.fromEntries(LANGUAGES.filter((l) => all[l]).map((l) => [l, { stringUnit: { state: 'translated', value: all[l]['health.note'].replaceAll('{app}', all[l]['health.apple']) } }]));
  return `${JSON.stringify({ sourceLanguage: 'en', strings: Object.fromEntries(['NSHealthShareUsageDescription', 'NSHealthUpdateUsageDescription'].map((key) => [key, { extractionState: 'manual', localizations }])), version: '1.0' }, null, 2)}\n`;
};

if (process.argv[1] === import.meta.filename) {
  const check = process.argv.includes('--check');
  const all = Object.fromEntries(LANGUAGES.filter((l) => fs.existsSync(path.join(ROOT, `i18n/${l}.json`))).map((l) => [l, read(l)]));
  const bad = Object.keys(all).flatMap((l) => problems(l, all.en, all[l]));
  const missing = LANGUAGES.filter((l) => !all[l]);
  if (missing.length) console.log(`No translation yet: ${missing.join(' ')}`);
  const write = (file, text) => {
    const full = path.join(ROOT, file);
    if (check) {
      if (!fs.existsSync(full) || fs.readFileSync(full, 'utf8') !== text) bad.push(`${file} is out of date: run node scripts/i18n.mjs`);
      return;
    }
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, text);
  };
  for (const l of Object.keys(all)) write(`android/app/src/main/res/values${l === 'en' ? '' : `-${ANDROID[l] ?? l}`}/strings.xml`, android(all, l));
  write('ios/Yawn/Localizable.xcstrings', ios(all));
  write('ios/Yawn/InfoPlist.xcstrings', purpose(all));
  console.log(bad.length ? bad.join('\n') : `${Object.keys(all).length} languages, ${Object.keys(all.en).length} texts ok`);
  process.exitCode = bad.length ? 1 : 0;
}
