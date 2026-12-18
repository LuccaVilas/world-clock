import { describe, expect, it } from 'vitest';
import { searchPlaces } from './search';
import { SEED, createTestDb } from './testDb';

const db = createTestDb(SEED);

describe('searchPlaces', () => {
  it('finds by prefix, ignoring case and accents', async () => {
    expect((await searchPlaces(db, 'Buenos A')).map((p) => p.name)).toEqual(['Buenos Aires']);
    expect((await searchPlaces(db, 'SÃO pa')).map((p) => p.name)).toEqual(['São Paulo']);
  });

  it('finds Spanish names among the alternates', async () => {
    expect((await searchPlaces(db, 'nueva y'))[0]?.name).toBe('New York City');
    expect((await searchPlaces(db, 'londres'))[0]?.country).toBe('GB');
  });

  it('ranks exact matches first, then by population', async () => {
    const results = await searchPlaces(db, 'london');
    expect(results.map((p) => p.country)).toEqual(['GB', 'CA']);
    expect(results[0]).toMatchObject({ timeZone: 'Europe/London', admin1: 'England' });
  });

  it('returns one row per place even when several names match', async () => {
    expect(await searchPlaces(db, 'new york')).toHaveLength(1);
  });

  it('returns nothing for an empty query and clamps the limit', async () => {
    expect(await searchPlaces(db, '  ¿? ')).toEqual([]);
    expect(await searchPlaces(db, 'l', 1)).toHaveLength(1);
  });
});
