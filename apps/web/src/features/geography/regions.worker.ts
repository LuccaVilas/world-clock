/**
 * Geography runs off the main thread: parsing ~1 MB of TopoJSON, building the spatial index
 * and answering point queries never blocks rendering or input.
 */
import { createRegionIndex, type RegionIndex } from '@world-clock/core';
import { expose, transfer } from 'comlink';
import { createLocalSearch } from '../search/localSearch';

let index: Promise<RegionIndex> | null = null;
let localSearch: ReturnType<typeof createLocalSearch> | null = null;

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${String(res.status)}`);
  return res.json();
}

function getIndex(): Promise<RegionIndex> {
  index ??= Promise.all([
    fetchJson('/data/timezones.topo.json'),
    fetchJson('/data/countries.topo.json'),
  ]).then(([zones, countries]) => createRegionIndex(zones, countries));
  return index;
}

const api = {
  async summary() {
    const idx = await getIndex();
    return { zones: idx.zones, countries: idx.countries, groupCount: idx.groupCount };
  },
  async locate(latDeg: number, lonDeg: number) {
    const idx = await getIndex();
    const hit = idx.locate(latDeg, lonDeg);
    return {
      ...hit,
      groupNeighbors: hit.zone ? idx.groupNeighbors(hit.zone.group) : [],
      countryNeighbors: hit.country ? idx.countryNeighbors(hit.country.index) : [],
    };
  },
  /** Slower measurements for the place panel, asked for separately from the hit itself. */
  async measure(latDeg: number, lonDeg: number) {
    const idx = await getIndex();
    return {
      zoneBorderKm: idx.distanceToZoneBorderKm(latDeg, lonDeg),
      span: idx.zoneSpanAlongParallel(latDeg, lonDeg),
    };
  },
  /** Countries and zones whose names match, for the search bar. */
  async searchRegions(query: string, limit?: number) {
    const idx = await getIndex();
    localSearch ??= createLocalSearch(idx.countries, idx.zones);
    return localSearch(query, limit);
  },
  async labelPoint(layer: 'zone' | 'country', i: number) {
    const idx = await getIndex();
    return idx.labelPoint(layer, i);
  },
  /**
   * Label point of an IANA zone by name, and the name the map uses for it. Browsers may report
   * a legacy alias ("America/Cordoba"); aliases keep the city, so the city part is tried next.
   * Null if the map has no polygon for it (Etc/UTC).
   */
  async zoneLabelPoint(tzid: string) {
    const idx = await getIndex();
    const city = tzid.split('/').at(-1);
    let i = idx.zones.findIndex((z) => z.tzid === tzid);
    if (i < 0 && city) i = idx.zones.findIndex((z) => z.tzid.split('/').at(-1) === city);
    const zone = idx.zones[i];
    const point = zone ? idx.labelPoint('zone', i) : null;
    return zone && point ? { ...point, tzid: zone.tzid } : null;
  },
  async borders() {
    const idx = await getIndex();
    const timeZones = idx.timeZoneBorders();
    const countries = idx.countryBorders();
    return transfer({ timeZones, countries }, [timeZones.buffer, countries.buffer]);
  },
};

export type RegionsApi = typeof api;

expose(api);
