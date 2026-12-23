import { describe, expect, it } from 'vitest';
import { normalizeName } from './normalize';

describe('normalizeName', () => {
  it.each([
    ['São Paulo', 'sao paulo'],
    ['Saint-Étienne', 'saint etienne'],
    ['  Nueva   York ', 'nueva york'],
    ["N'Djamena", 'n djamena'],
    ['Zürich', 'zurich'],
    ['Москва', 'москва'],
    ['', ''],
  ])('%s → %s', (input, expected) => {
    expect(normalizeName(input)).toBe(expected);
  });
});
