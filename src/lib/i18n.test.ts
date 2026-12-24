import { describe, expect, it } from 'vitest';
import ar from '../../i18n/ar.json';
import de from '../../i18n/de.json';
import { language } from '../../scripts/site.mjs';
import { fill, match, t } from './i18n';

describe('match', () => {
  const have = ['en', 'ar', 'de', 'es', 'es-MX', 'fr', 'pt-BR', 'pt-PT', 'uk', 'zh-Hans', 'zh-Hant'];
  it('finds the closest language', () => {
    const cases = { 'de-AT': 'de', es: 'es', 'es-ES': 'es', 'es-AR': 'es-MX', 'es-419': 'es-MX', pt: 'pt-BR', 'pt-AO': 'pt-PT', 'zh-CN': 'zh-Hans', 'zh-TW': 'zh-Hant', 'zh-HK': 'zh-Hant', 'en-GB': 'en', ar: 'ar' };
    for (const [asked, found] of Object.entries(cases)) expect(match([asked], have), asked).toBe(found);
  });
  it('goes through what somebody reads in order', () => {
    expect(match(['ga', 'not a tag', 'uk', 'en'], have)).toBe('uk');
    expect(match(['ga'], have)).toBeUndefined();
    expect(match(['es-AR'], ['en', 'es'])).toBe('es');
  });
});

describe('fill', () => {
  it('takes the plural form of the language', () => {
    const minutes = { one: '{n} минута', few: '{n} минуты', many: '{n} минут', other: '{n} минуты' };
    const say = (n: number) => fill(minutes, { n }, new Intl.PluralRules('ru'));
    expect([1, 3, 5, 11, 21, 22].map(say)).toEqual(['1 минута', '3 минуты', '5 минут', '11 минут', '21 минута', '22 минуты']);
  });
  it('makes do with the English forms', () => {
    expect(fill({ one: '{n} minute', other: '{n} minutes' }, { n: 3 }, new Intl.PluralRules('ar'))).toBe('3 minutes');
  });
  it('says what is in en.json', () => {
    expect(t('unit.sessions', { n: 1 })).toBe('1 session');
    expect(t('player.position', { time: '1:00', total: '2:00' })).toBe('1:00 of 2:00');
    expect(t('unit.sessions', { n: 1200 })).toBe('1,200 sessions');
  });
});

it('the build ships the translations as they are written', () => {
  expect(language('de').texts).toEqual(de);
  expect(language('ar').texts).toEqual(ar);
});
