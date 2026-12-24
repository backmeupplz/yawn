import { createElement, Fragment, type ReactNode } from 'react';
import languages from 'virtual:languages';
import type en from '../../i18n/en.json';
import { readStore, writeStore } from '../hooks/useStoredState';

export type Key = keyof typeof en;
type Text = string | Partial<Record<Intl.LDMLPluralRule, string>>;

const KEY = 'yawn.v1.language';
/** The languages this build speaks. */
export const LANGUAGES = Object.keys(languages);

/** The first of the languages somebody reads that Yawn speaks. */
export function match(wanted: readonly string[], have = LANGUAGES): string | undefined {
  for (const tag of wanted) {
    let locale: Intl.Locale;
    try {
      locale = new Intl.Locale(tag).maximize();
    } catch {
      continue;
    }
    const { language, script, region } = locale;
    // Spanish and Portuguese are written one way in Europe and another way overseas, Chinese in two scripts.
    const own = { es: region === 'ES' ? 'es' : 'es-MX', pt: region === 'BR' ? 'pt-BR' : 'pt-PT', zh: `zh-${script}` }[language as string];
    const found = [tag, own, language].find((l) => l && have.includes(l)) ?? have.find((l) => l.split('-')[0] === language);
    if (found) return found;
  }
}

// Which one: picked in Settings, or in the address, or what the browser asks for.
const { pathname = '/', search = '', hash = '' } = globalThis.location ?? {};
const inAddress = LANGUAGES.find((l) => l === pathname.split('/')[1]);
const picked = readStore<string>(KEY, '');
export const lang = (LANGUAGES.includes(picked) && picked) || inAddress || match(navigator.languages) || 'en';
export const rtl = lang === 'ar';

/** The address of a page in a language. English has the short ones. */
const address = (path: string, l: string) => (l === 'en' ? path : `/${l}${path}`);
export const to = (path: string) => address(path, lang);
/** What page an address leads to, in whatever language. */
export const pageOf = (path: string) => path.split('/')[LANGUAGES.includes(path.split('/')[1]) ? 2 : 1] ?? '';

/** Dates and numbers follow the region of the browser, all with the digits the clock has. */
export const locale = `${navigator.languages.find((l) => match([l]) === lang) ?? lang}-u-nu-latn`;

if (globalThis.location) {
  document.documentElement.lang = lang;
  document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  const here = to(`/${pageOf(pathname)}`);
  if (here !== pathname) history.replaceState(null, '', here + search + hash);
}

/** Loads the page again in another language, which is simpler than every word on it changing. */
export function speak(next: string) {
  writeStore(KEY, next);
  window.location.assign(address(`/${pageOf(window.location.pathname)}`, next));
}

const { texts, sessions } = (await languages[lang]().catch(() => languages.en())).default;
export { sessions };

const rules = new Intl.PluralRules(lang), numbers = new Intl.NumberFormat(locale);

/** A text with its {holes} filled in. `n` chooses the plural form. */
export function fill(text: Text, values: Record<string, string | number> = {}, plural = rules): string {
  const form = typeof text === 'string' ? text : (text[plural.select(Number(values.n))] ?? text.other ?? '');
  return form.replace(/\{(\w+)\}/g, (hole, name) => {
    const value = values[name];
    return typeof value === 'number' ? numbers.format(value) : (value ?? hole);
  });
}
export const t = (key: Key, values?: Record<string, string | number>) => fill(texts[key], values);

/** The same with links in the holes. */
export const rich = (key: Key, nodes: Record<string, ReactNode>): ReactNode =>
  t(key)
    .split(/\{(\w+)\}/)
    .map((part, i) => createElement(Fragment, { key: i }, i % 2 ? nodes[part] : part));
