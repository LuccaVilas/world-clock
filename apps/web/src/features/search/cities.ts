import { apiUrl } from '../../app/api';

/** A city from the API (GeoNames), as returned by GET /v1/search. */
export interface City {
  id: number;
  name: string;
  country: string;
  admin1: string | null;
  lat: number;
  lon: number;
  population: number;
  timeZone: string;
}

export type CityStatus = 'idle' | 'loading' | 'ready' | 'unavailable';

const cache = new Map<string, City[]>();

/**
 * Cities whose name starts with the query. Answers are cached for the visit; a failure
 * (API down, database not set up) is reported as such, never as "no results".
 */
export async function fetchCities(query: string, signal?: AbortSignal): Promise<City[]> {
  const key = query.trim().toLowerCase();
  const cached = cache.get(key);
  if (cached) return cached;
  const res = await fetch(apiUrl(`/v1/search?q=${encodeURIComponent(key)}&limit=6`), {
    signal: signal ?? null,
  });
  if (!res.ok) throw new Error(`search: HTTP ${String(res.status)}`);
  const body = (await res.json()) as { results: City[] };
  cache.set(key, body.results);
  return body.results;
}

export function clearCityCache(): void {
  cache.clear();
}
