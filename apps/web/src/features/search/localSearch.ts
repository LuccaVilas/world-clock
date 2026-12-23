import { type CountryProperties, type ZoneProperties, normalizeName } from '@world-clock/core';

/** How well a normalised name matches a normalised query: lower is better, null is no match. */
export function matchRank(name: string, key: string): number | null {
  if (name === key) return 0;
  if (name.startsWith(key)) return 1;
  if (name.includes(` ${key}`)) return 2;
  return null;
}

export interface CountryMatch {
  kind: 'country';
  index: number;
  iso: string | null;
  en: string;
  es: string;
}

export interface ZoneMatch {
  kind: 'zone';
  index: number;
  tzid: string;
}

interface Entry<T> {
  names: string[];
  value: T;
}

/**
 * Name search over the countries and IANA zones already loaded for the map, so these work
 * without the API (offline, or before the city database is set up).
 */
export function createLocalSearch(
  countries: readonly CountryProperties[],
  zones: readonly ZoneProperties[],
) {
  const countryEntries: Entry<CountryMatch>[] = countries.map((c, index) => ({
    names: [c.en, c.es, c.iso ?? '', c.a3].map(normalizeName).filter(Boolean),
    value: { kind: 'country', index, iso: c.iso, en: c.en, es: c.es },
  }));
  // Etc/GMT±n zones cover the open sea and have inverted signs: not something to search for.
  const zoneEntries: Entry<ZoneMatch>[] = zones.flatMap((z, index) =>
    z.tzid.startsWith('Etc/')
      ? []
      : [
          {
            names: [normalizeName(z.tzid), normalizeName(z.tzid.split('/').at(-1) ?? '')],
            value: { kind: 'zone' as const, index, tzid: z.tzid },
          },
        ],
  );

  function rank<T>(entries: Entry<T>[], key: string, limit: number): T[] {
    const hits: { rank: number; name: string; value: T }[] = [];
    for (const entry of entries) {
      let best: number | null = null;
      for (const name of entry.names) {
        const r = matchRank(name, key);
        if (r !== null && (best === null || r < best)) best = r;
      }
      if (best !== null) hits.push({ rank: best, name: entry.names[0] ?? '', value: entry.value });
    }
    hits.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
    return hits.slice(0, limit).map((h) => h.value);
  }

  return (query: string, limit = 4) => {
    const key = normalizeName(query);
    if (key.length === 0) return { countries: [], zones: [] };
    return { countries: rank(countryEntries, key, limit), zones: rank(zoneEntries, key, limit) };
  };
}
