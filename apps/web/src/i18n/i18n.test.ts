import { describe, expect, it } from 'vitest';
import { initialLanguage, interpolate, translate } from './i18n';
import { catalogues } from './messages';

describe('i18n', () => {
  it('has the same keys in every language, none empty', () => {
    const keys = Object.keys(catalogues.es).sort();
    expect(Object.keys(catalogues.en).sort()).toEqual(keys);
    for (const catalogue of Object.values(catalogues)) {
      expect(Object.values(catalogue).every((v) => v.trim().length > 0)).toBe(true);
    }
  });

  it('uses the same placeholders in every language', () => {
    const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const key of Object.keys(catalogues.es) as (keyof typeof catalogues.es)[]) {
      expect(placeholders(catalogues.en[key]), key).toEqual(placeholders(catalogues.es[key]));
    }
  });

  it('picks the saved language, else Spanish for any Spanish locale, else English', () => {
    expect(initialLanguage('en', ['es-AR'])).toBe('en');
    expect(initialLanguage(null, ['es-AR', 'en'])).toBe('es');
    expect(initialLanguage(null, ['pt-BR', 'ES'])).toBe('es');
    expect(initialLanguage(null, ['fr-FR'])).toBe('en');
    expect(initialLanguage('xx', [])).toBe('en');
  });

  it('fills placeholders and leaves unknown ones visible', () => {
    expect(interpolate('{a} y {b}', { a: 1 })).toBe('1 y {b}');
    expect(translate('en', 'place.ahead', { amount: '3 h' })).toBe('3 h ahead of you');
  });
});
