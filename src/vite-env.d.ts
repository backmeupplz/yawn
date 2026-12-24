/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

/** Written by scripts/site.mjs from i18n/ and catalogue/. What a language has not said yet, it says in English. */
declare module 'virtual:languages' {
  interface Language {
    texts: Record<keyof typeof import('../i18n/en.json'), string | Partial<Record<Intl.LDMLPluralRule, string>>>;
    sessions: import('./types').Track[];
  }
  const languages: Record<string, () => Promise<{ default: Language }>>;
  export default languages;
}
