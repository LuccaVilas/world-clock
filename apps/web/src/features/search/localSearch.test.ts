import { describe, expect, it } from 'vitest';
import { createLocalSearch, matchRank } from './localSearch';

const search = createLocalSearch(
  [
    { iso: 'AR', a3: 'ARG', en: 'Argentina', es: 'Argentina' },
    { iso: 'DE', a3: 'DEU', en: 'Germany', es: 'Alemania' },
    { iso: 'US', a3: 'USA', en: 'United States of America', es: 'Estados Unidos' },
    { iso: null, a3: 'SOL', en: 'Somaliland', es: 'Somalilandia' },
  ],
  [
    { tzid: 'America/Argentina/Buenos_Aires', group: 0 },
    { tzid: 'America/Argentina/Cordoba', group: 0 },
    { tzid: 'Europe/Berlin', group: 1 },
    { tzid: 'Etc/GMT+3', group: 0 },
  ],
);

describe('local search', () => {
  it('ranks exact, then prefix, then word prefix', () => {
    expect(matchRank('argentina', 'argentina')).toBe(0);
    expect(matchRank('argentina', 'arg')).toBe(1);
    expect(matchRank('estados unidos', 'uni')).toBe(2);
    expect(matchRank('germany', 'many')).toBeNull();
  });

  it('finds countries by Spanish or English name and by code, ignoring accents', () => {
    expect(search('alemania').countries.map((c) => c.iso)).toEqual(['DE']);
    expect(search('GERMANY').countries.map((c) => c.iso)).toEqual(['DE']);
    expect(search('usa').countries.map((c) => c.iso)).toEqual(['US']);
    expect(search('Unidos').countries.map((c) => c.iso)).toEqual(['US']);
    expect(search('somali').countries.map((c) => c.en)).toEqual(['Somaliland']);
  });

  it('finds zones by any part of the IANA name and skips the Etc/ sea zones', () => {
    expect(search('córdoba').zones.map((z) => z.tzid)).toEqual(['America/Argentina/Cordoba']);
    expect(search('buenos').zones.map((z) => z.tzid)).toEqual(['America/Argentina/Buenos_Aires']);
    expect(search('argentina').zones).toHaveLength(2);
    expect(search('gmt').zones).toEqual([]);
  });

  it('returns nothing for an empty query and respects the limit', () => {
    expect(search('  ')).toEqual({ countries: [], zones: [] });
    expect(search('a', 1).countries).toHaveLength(1);
  });
});
