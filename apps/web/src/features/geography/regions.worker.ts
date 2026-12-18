/**
 * Geography runs off the main thread: parsing ~1 MB of TopoJSON, building the spatial index
 * and answering point queries never blocks rendering or input.
 */
import { createRegionIndex, type RegionIndex } from '@world-clock/core';
import { expose, transfer } from 'comlink';

let index: Promise<RegionIndex> | null = null;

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
  async borders() {
    const idx = await getIndex();
    const timeZones = idx.timeZoneBorders();
    const countries = idx.countryBorders();
    return transfer({ timeZones, countries }, [timeZones.buffer, countries.buffer]);
  },
};

export type RegionsApi = typeof api;

expose(api);
