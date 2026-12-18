import { normalizeName } from '@world-clock/core';

export interface Place {
  id: number;
  name: string;
  /** ISO 3166-1 alpha-2. */
  country: string;
  admin1: string | null;
  lat: number;
  lon: number;
  population: number;
  timeZone: string;
}

/** The subset of Cloudflare's D1 API this module uses, so tests can run on node:sqlite. */
export interface SqlDatabase {
  prepare(sql: string): {
    bind(...values: unknown[]): { all(): Promise<{ results: unknown[] }> };
  };
}

interface Row {
  id: number;
  name: string;
  country: string;
  admin1: string | null;
  lat: number;
  lon: number;
  population: number;
  time_zone: string;
}

export const MAX_RESULTS = 20;

// Prefix match on any name of the place; exact matches first, then the most populous.
const SEARCH = `
SELECT p.id, p.name, p.country, p.admin1, p.lat, p.lon, p.population, p.time_zone,
       MAX(n.key = ?1) AS exact
FROM place_names n
JOIN places p ON p.id = n.place_id
WHERE n.key >= ?1 AND n.key < ?2
GROUP BY p.id
ORDER BY exact DESC, p.population DESC
LIMIT ?3`;

export async function searchPlaces(db: SqlDatabase, query: string, limit = 8): Promise<Place[]> {
  const key = normalizeName(query);
  if (key.length === 0) return [];
  const { results } = await db
    .prepare(SEARCH)
    .bind(key, `${key}\uffff`, Math.min(MAX_RESULTS, Math.max(1, limit)))
    .all();
  // The query's column list fixes the row shape.
  return (results as Row[]).map((r) => ({
    id: r.id,
    name: r.name,
    country: r.country,
    admin1: r.admin1,
    lat: r.lat,
    lon: r.lon,
    population: r.population,
    timeZone: r.time_zone,
  }));
}
