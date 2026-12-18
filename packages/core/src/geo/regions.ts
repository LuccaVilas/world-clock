/**
 * Point location and borders for time zones and countries, from the TopoJSON files built by
 * packages/data. Pure and synchronous, so it runs in a Web Worker or in Node tests alike.
 *
 * Time zones and countries are separate layers on purpose: a political border is not a
 * time-zone boundary, and the two only coincide where a country chose to make them coincide.
 */
import Flatbush from 'flatbush';
import type { GeoJsonProperties, MultiPolygon, Polygon, Position } from 'geojson';
import { feature, mesh, neighbors } from 'topojson-client';
import { nearestSegmentKm } from './geodesic';
import type { GeometryCollection, Topology } from 'topojson-specification';

export interface ZoneProperties {
  /** IANA identifier, e.g. "America/Argentina/Buenos_Aires" or "Etc/GMT+5" at sea. */
  tzid: string;
  /** Zones in the same group keep identical clocks from now on. */
  group: number;
}

export interface CountryProperties {
  /** ISO 3166-1 alpha-2, or null where Natural Earth has none (e.g. Somaliland). */
  iso: string | null;
  a3: string;
  en: string;
  es: string;
}

export interface RegionHit {
  zone: (ZoneProperties & { index: number }) | null;
  /** Null at sea, beyond COASTAL_SNAP_KM from any coast. */
  country: (CountryProperties & { index: number; offshoreKm: number }) | null;
}

/** Flat [lon1, lat1, lon2, lat2, …] segment pairs, in degrees. */
export type SegmentList = Float32Array;

export interface RegionIndex {
  readonly zones: readonly ZoneProperties[];
  readonly countries: readonly CountryProperties[];
  readonly groupCount: number;
  locate(latDeg: number, lonDeg: number): RegionHit;
  /** Groups that share a boundary with the given group, the date line included. */
  groupNeighbors(group: number): number[];
  countryNeighbors(country: number): number[];
  /** Boundaries between zone groups, i.e. where the clock actually changes. */
  timeZoneBorders(): SegmentList;
  /** Land borders between countries (coastlines come from the imagery). */
  countryBorders(): SegmentList;
  /** Distance to the nearest boundary of the point's zone group, km (spherical, ±0.5%). */
  distanceToZoneBorderKm(latDeg: number, lonDeg: number): number | null;
  /**
   * How far the point's zone group extends east and west along its parallel.
   * Null when the group circles the whole parallel (near the poles, or at sea in Antarctica).
   */
  zoneSpanAlongParallel(latDeg: number, lonDeg: number): ParallelSpan | null;
  /** A point well inside the zone's or country's largest part; null for an unknown index. */
  labelPoint(layer: 'zone' | 'country', index: number): { latDeg: number; lonDeg: number } | null;
}

export interface ParallelSpan {
  westLonDeg: number;
  eastLonDeg: number;
  /** Width in degrees of longitude, i.e. compare with 15° for a theoretical hour zone. */
  widthDeg: number;
}

type Area = Polygon | MultiPolygon;
type Rings = Position[][];
/** A lon/lat pair; parts and rings come from topojson, which always gives both. */
type Point = [number, number];

/** Even-odd ray casting in the lon/lat plane, valid because no ring crosses ±180°. */
function inRing(ring: Position[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi = 0, yi = 0] = ring[i] ?? [];
    const [xj = 0, yj = 0] = ring[j] ?? [];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inPolygon(rings: Rings, x: number, y: number): boolean {
  const [outer, ...holes] = rings;
  if (!outer || !inRing(outer, x, y)) return false;
  return !holes.some((hole) => inRing(hole, x, y));
}

/** Spatial index over the polygon parts of a layer; returns the owning feature's index. */
class PolygonLayer {
  private readonly parts: { owner: number; rings: Rings }[] = [];
  private readonly index: Flatbush | null;

  constructor(areas: readonly (Area | null)[]) {
    areas.forEach((area, owner) => {
      if (!area) return;
      const polygons = area.type === 'Polygon' ? [area.coordinates] : area.coordinates;
      for (const rings of polygons) this.parts.push({ owner, rings });
    });
    if (this.parts.length === 0) {
      this.index = null;
      return;
    }
    const index = new Flatbush(this.parts.length);
    for (const { rings } of this.parts) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const [x = 0, y = 0] of rings[0] ?? []) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
      index.add(minX, minY, maxX, maxY);
    }
    index.finish();
    this.index = index;
  }

  locate(lon: number, lat: number): number {
    if (!this.index) return -1;
    for (const candidate of this.index.search(lon, lat, lon, lat)) {
      const part = this.parts[candidate];
      if (part && inPolygon(part.rings, lon, lat)) return part.owner;
    }
    return -1;
  }

  /**
   * The feature whose outline passes closest to the point, if within maxKm. Distances use a
   * local equirectangular approximation, accurate to well under 1% at these ranges.
   */
  nearest(lon: number, lat: number, maxKm: number): { owner: number; km: number } | null {
    if (!this.index) return null;
    const kmPerDegLat = 111.2;
    const kmPerDegLon = Math.max(1e-6, kmPerDegLat * Math.cos((lat * Math.PI) / 180));
    const dLat = maxKm / kmPerDegLat;
    const dLon = Math.min(180, maxKm / kmPerDegLon);
    let best: { owner: number; km: number } | null = null;
    for (const candidate of this.index.search(lon - dLon, lat - dLat, lon + dLon, lat + dLat)) {
      const part = this.parts[candidate];
      if (!part) continue;
      for (const ring of part.rings) {
        for (let i = 1; i < ring.length; i++) {
          const [x0 = 0, y0 = 0] = ring[i - 1] ?? [];
          const [x1 = 0, y1 = 0] = ring[i] ?? [];
          // Work in km around the query point.
          const ax = (x0 - lon) * kmPerDegLon;
          const ay = (y0 - lat) * kmPerDegLat;
          const bx = (x1 - lon) * kmPerDegLon;
          const by = (y1 - lat) * kmPerDegLat;
          const dx = bx - ax;
          const dy = by - ay;
          const len2 = dx * dx + dy * dy;
          const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
          const km = Math.hypot(ax + t * dx, ay + t * dy);
          if (km <= maxKm && (!best || km < best.km)) best = { owner: part.owner, km };
        }
      }
    }
    return best;
  }

  /**
   * A point well inside the owner's largest part, for the camera to fly to: the centre of a
   * country's or zone's bounding box can fall in the sea (Chile, Indonesia) or in a neighbour.
   * A coarse grid search for the inside point farthest from the outline (a cheap
   * pole-of-inaccessibility), good to a few percent of the part's size.
   */
  labelPoint(owner: number): { lonDeg: number; latDeg: number } | null {
    let largest: Rings | null = null;
    let largestArea = 0;
    for (const part of this.parts) {
      if (part.owner !== owner) continue;
      const area = sphericalRingArea(part.rings[0] as Position[]);
      if (area > largestArea) {
        largest = part.rings;
        largestArea = area;
      }
    }
    if (!largest) return null;
    const outer = largest[0] as Position[];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const position of outer) {
      const [x, y] = position as Point;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
    const kx = Math.cos((((minY + maxY) / 2) * Math.PI) / 180);
    const N = 24;
    let best: { lonDeg: number; latDeg: number; d: number } | null = null;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const x = minX + ((i + 0.5) / N) * (maxX - minX);
        const y = minY + ((j + 0.5) / N) * (maxY - minY);
        if (!inPolygon(largest, x, y)) continue;
        const d = distanceToRings(largest, x, y, kx);
        if (!best || d > best.d) best = { lonDeg: x, latDeg: y, d };
      }
    }
    // Slivers thinner than a grid cell: fall back to any vertex of the outline.
    if (!best) {
      const [x, y] = outer[0] as Point;
      return { lonDeg: x, latDeg: y };
    }
    return { lonDeg: best.lonDeg, latDeg: best.latDeg };
  }
}

/** Ring area in squared degrees, scaled by the cosine of its mean latitude: enough to compare parts. */
function sphericalRingArea(ring: Position[]): number {
  let sum = 0;
  let latSum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i] as Point;
    const [xj, yj] = ring[j] as Point;
    sum += (xj - xi) * (yi + yj);
    latSum += yi;
  }
  const meanLat = latSum / ring.length;
  return Math.abs(sum / 2) * Math.cos((meanLat * Math.PI) / 180);
}

/** Smallest planar distance from (x, y) to any edge, with longitudes scaled by kx. */
function distanceToRings(rings: Rings, x: number, y: number, kx: number): number {
  let best = Infinity;
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const [x0, y0] = ring[i - 1] as Point;
      const [x1, y1] = ring[i] as Point;
      const ax = (x0 - x) * kx;
      const ay = y0 - y;
      const dx = (x1 - x0) * kx;
      const dy = y1 - y0;
      const len2 = dx * dx + dy * dy;
      const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    }
  }
  return best;
}

/**
 * Natural Earth 1:50m coastlines are generalised by a few kilometres, so a click on a coastal
 * city can land just offshore. Within this distance the nearest country is reported instead.
 */
export const COASTAL_SNAP_KM = 20;

/** Wraps a longitude into [−180, 180). */
export function wrapLongitude(lonDeg: number): number {
  return ((((lonDeg + 180) % 360) + 360) % 360) - 180;
}

/**
 * Turns lines into segment pairs, splitting long edges so that, once draped on the sphere,
 * they follow the same lon/lat path the polygons use (e.g. the meridians of sea zones).
 */
export function toSegments(lines: Position[][], maxStepDeg = 1): SegmentList {
  const out: number[] = [];
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const [x0 = 0, y0 = 0] = line[i - 1] ?? [];
      const [x1 = 0, y1 = 0] = line[i] ?? [];
      const steps = Math.max(
        1,
        Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / maxStepDeg),
      );
      for (let s = 0; s < steps; s++) {
        const a = s / steps;
        const b = (s + 1) / steps;
        out.push(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b);
      }
    }
  }
  return Float32Array.from(out);
}

type ZonesTopology = Topology<{ zones: GeometryCollection<ZoneProperties> }>;
type CountriesTopology = Topology<{ countries: GeometryCollection<CountryProperties> }>;

function areasOf<P extends GeoJsonProperties>(
  topology: Topology,
  object: GeometryCollection<P>,
): { props: P[]; areas: (Area | null)[] } {
  const collection = feature(topology, object);
  return {
    props: collection.features.map((f) => f.properties),
    areas: collection.features.map((f) =>
      f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon' ? f.geometry : null,
    ),
  };
}

const DATE_LINE_EPS = 1e-4;

const groupOf = (geometry: { properties?: unknown }) =>
  (geometry.properties as ZoneProperties | undefined)?.group;

export function createRegionIndex(zonesTopology: unknown, countriesTopology: unknown): RegionIndex {
  const zt = zonesTopology as ZonesTopology;
  const ct = countriesTopology as CountriesTopology;
  const zonesObject = zt.objects.zones;
  const countriesObject = ct.objects.countries;

  const zoneData = areasOf(zt, zonesObject);
  const countryData = areasOf(ct, countriesObject);
  const zoneLayer = new PolygonLayer(zoneData.areas);
  const countryLayer = new PolygonLayer(countryData.areas);
  const zones = zoneData.props;
  const countries = countryData.props;
  const groupCount = zones.reduce((max, z) => Math.max(max, z.group + 1), 0);

  const groupAt = (lat: number, lon: number) => zones[zoneLayer.locate(lon, lat)]?.group ?? -1;

  // The ±180° meridian is the outer edge of the data, so TopoJSON cannot see that the two
  // sides touch. Find where the clock jumps across it (the International Date Line at sea).
  const dateLine: Position[][] = [];
  const dateLinePairs = new Set<string>();
  {
    let run: Position[] | null = null;
    for (let lat = -89.75; lat <= 89.75; lat += 0.25) {
      const east = groupAt(lat, 180 - DATE_LINE_EPS);
      const west = groupAt(lat, -180 + DATE_LINE_EPS);
      if (east >= 0 && west >= 0 && east !== west) {
        dateLinePairs.add(`${String(Math.min(east, west))}:${String(Math.max(east, west))}`);
        run ??= [[180, lat - 0.125]];
        run.push([180, lat + 0.125]);
      } else if (run) {
        dateLine.push(run);
        run = null;
      }
    }
    if (run) dateLine.push(run);
  }

  const groupAdjacency = Array.from({ length: groupCount }, () => new Set<number>());
  neighbors(zonesObject.geometries).forEach((list, i) => {
    const a = zones[i]?.group;
    if (a === undefined) return;
    for (const j of list) {
      const b = zones[j]?.group;
      if (b !== undefined && b !== a) {
        groupAdjacency[a]?.add(b);
        groupAdjacency[b]?.add(a);
      }
    }
  });
  for (const pair of dateLinePairs) {
    const [a = 0, b = 0] = pair.split(':').map(Number);
    groupAdjacency[a]?.add(b);
    groupAdjacency[b]?.add(a);
  }
  const countryAdjacency = neighbors(countriesObject.geometries);

  let zoneBorders: SegmentList | null = null;
  const timeZoneBorders = () => {
    zoneBorders ??= toSegments([
      ...mesh(zt, zonesObject, (a, b) => a !== b && groupOf(a) !== groupOf(b)).coordinates,
      ...dateLine,
    ]);
    return zoneBorders;
  };

  // Walks along the parallel until the group changes, then bisects to ~100 m.
  const edge = (lat: number, lon: number, group: number, direction: 1 | -1) => {
    const STEP = 0.1;
    let inside = 0;
    for (let d = STEP; d <= 360; d += STEP) {
      if (groupAt(lat, wrapLongitude(lon + direction * d)) !== group) {
        let lo = inside;
        let hi = d;
        while (hi - lo > 1e-3) {
          const mid = (lo + hi) / 2;
          if (groupAt(lat, wrapLongitude(lon + direction * mid)) === group) lo = mid;
          else hi = mid;
        }
        return lo;
      }
      inside = d;
    }
    return null;
  };

  return {
    zones,
    countries,
    groupCount,
    locate(latDeg, lonDeg) {
      const lon = wrapLongitude(lonDeg);
      const lat = Math.max(-90, Math.min(90, latDeg));
      const z = zoneLayer.locate(lon, lat);
      const inside = countryLayer.locate(lon, lat);
      const snap =
        inside >= 0 ? { owner: inside, km: 0 } : countryLayer.nearest(lon, lat, COASTAL_SNAP_KM);
      const zone = zones[z];
      const country = snap ? countries[snap.owner] : undefined;
      return {
        zone: zone ? { ...zone, index: z } : null,
        country: snap && country ? { ...country, index: snap.owner, offshoreKm: snap.km } : null,
      };
    },
    groupNeighbors: (group) => [...(groupAdjacency[group] ?? [])].sort((a, b) => a - b),
    countryNeighbors: (country) => [...(countryAdjacency[country] ?? [])].sort((a, b) => a - b),
    timeZoneBorders: () => timeZoneBorders().slice(),
    distanceToZoneBorderKm(latDeg, lonDeg) {
      const segments = timeZoneBorders();
      return segments.length === 0 ? null : nearestSegmentKm({ latDeg, lonDeg }, segments);
    },
    zoneSpanAlongParallel(latDeg, lonDeg) {
      const lon = wrapLongitude(lonDeg);
      const group = groupAt(latDeg, lon);
      if (group < 0) return null;
      const east = edge(latDeg, lon, group, 1);
      const west = edge(latDeg, lon, group, -1);
      if (east === null || west === null) return null;
      return {
        westLonDeg: wrapLongitude(lon - west),
        eastLonDeg: wrapLongitude(lon + east),
        widthDeg: east + west,
      };
    },
    labelPoint: (layer, index) => (layer === 'zone' ? zoneLayer : countryLayer).labelPoint(index),
    countryBorders() {
      return toSegments(mesh(ct, countriesObject, (a, b) => a !== b).coordinates);
    },
  };
}
