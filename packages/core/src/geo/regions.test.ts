import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { createRegionIndex, toSegments, wrapLongitude, type RegionIndex } from './regions';

// The generated assets the web app ships, so these tests check the data as well as the code.
const DATA = path.resolve(import.meta.dirname, '../../../../apps/web/public/data');
const load = (name: string): unknown => JSON.parse(readFileSync(path.join(DATA, name), 'utf8'));

let index: RegionIndex;
beforeAll(() => {
  index = createRegionIndex(load('timezones.topo.json'), load('countries.topo.json'));
});

// Coordinates of well-known places, and the IANA zone the tz database assigns to them.
const PLACES: [string, number, number, string, string | null][] = [
  ['Buenos Aires', -34.6037, -58.3816, 'America/Argentina/Buenos_Aires', 'AR'],
  ['Córdoba', -31.4201, -64.1888, 'America/Argentina/Cordoba', 'AR'],
  ['São Paulo', -23.5505, -46.6333, 'America/Sao_Paulo', 'BR'],
  ['New York', 40.7128, -74.006, 'America/New_York', 'US'],
  ['London', 51.5074, -0.1278, 'Europe/London', 'GB'],
  ['Madrid', 40.4168, -3.7038, 'Europe/Madrid', 'ES'],
  ['Lisbon', 38.7223, -9.1393, 'Europe/Lisbon', 'PT'],
  ['Kolkata', 22.5726, 88.3639, 'Asia/Kolkata', 'IN'],
  ['Kathmandu', 27.7172, 85.324, 'Asia/Kathmandu', 'NP'],
  ['Suva', -18.1416, 178.4419, 'Pacific/Fiji', 'FJ'],
  ['Anadyr', 64.7337, 177.5089, 'Asia/Anadyr', 'RU'],
  ['Kiritimati', 1.87, -157.43, 'Pacific/Kiritimati', 'KI'],
  ['Mid Atlantic', 0, -30, 'Etc/GMT+2', null],
  ['Pacific, east of the date line', 0, -170, 'Etc/GMT+11', null],
  ['Pacific, west of the date line', 0, 170, 'Etc/GMT-11', null],
];

describe('region index on the shipped data', () => {
  it.each(PLACES)('locates %s', (_name, lat, lon, tzid, iso) => {
    const hit = index.locate(lat, lon);
    expect(hit.zone?.tzid).toBe(tzid);
    expect(hit.country?.iso ?? null).toBe(iso);
  });

  it('snaps a click just off a generalised coast to that country, but not far at sea', () => {
    const lisbon = index.locate(38.7223, -9.1393).country;
    expect(lisbon?.iso).toBe('PT');
    expect(lisbon?.offshoreKm).toBeLessThan(20);
    expect(index.locate(-34.6037, -58.3816).country?.offshoreKm).toBe(0);
    expect(index.locate(38.7, -12).country).toBeNull();
  });

  it('contains only valid IANA identifiers', () => {
    const invalid = index.zones.filter((z) => {
      try {
        new Intl.DateTimeFormat('en', { timeZone: z.tzid });
        return false;
      } catch {
        return true;
      }
    });
    expect(invalid).toEqual([]);
  });

  it('covers the whole planet, poles and the date line included', () => {
    for (let lat = -89.5; lat <= 89.5; lat += 7.25) {
      for (let lon = -179.99; lon < 180; lon += 9.37) {
        expect(index.locate(lat, lon).zone, `${String(lat)}, ${String(lon)}`).not.toBeNull();
      }
    }
  });

  it('groups zones by identical clocks, not by country', () => {
    const group = (lat: number, lon: number) => index.locate(lat, lon).zone?.group;
    // Two Argentine zones with the same rules, and Brazil's, share one group.
    expect(group(-34.6037, -58.3816)).toBe(group(-31.4201, -64.1888));
    expect(group(-34.6037, -58.3816)).toBe(group(-23.5505, -46.6333));
    // Spain and France keep the same clock; Portugal does not.
    expect(group(40.4168, -3.7038)).toBe(group(48.8566, 2.3522));
    expect(group(40.4168, -3.7038)).not.toBe(group(38.7223, -9.1393));
  });

  it('finds neighbouring groups, across the date line too', () => {
    const east = index.locate(0, -179.9).zone?.group ?? -1;
    const west = index.locate(0, 179.9).zone?.group ?? -1;
    expect(east).not.toBe(west);
    expect(index.groupNeighbors(east)).toContain(west);
    expect(index.groupNeighbors(west)).toContain(east);
  });

  it('finds neighbouring countries', () => {
    const argentina = index.locate(-34.6037, -58.3816).country?.index ?? -1;
    const names = index.countryNeighbors(argentina).map((i) => index.countries[i]?.iso);
    expect(names).toEqual(expect.arrayContaining(['CL', 'BO', 'PY', 'BR', 'UY']));
    expect(names).not.toContain('PE');
  });

  it('produces border segments inside the lon/lat domain', () => {
    for (const lines of [index.timeZoneBorders(), index.countryBorders()]) {
      expect(lines.length).toBeGreaterThan(1000);
      expect(lines.length % 4).toBe(0);
      for (let i = 0; i < lines.length; i += 2) {
        expect(Math.abs(lines[i] ?? 0)).toBeLessThanOrEqual(180);
        expect(Math.abs(lines[i + 1] ?? 0)).toBeLessThanOrEqual(90);
      }
    }
  });

  it('draws the date line where the clock jumps a day', () => {
    const lines = index.timeZoneBorders();
    let onDateLine = 0;
    for (let i = 0; i < lines.length; i += 4) {
      if (lines[i] === 180 && lines[i + 2] === 180) onDateLine++;
    }
    expect(onDateLine).toBeGreaterThan(50);
  });

  it.each([
    ['CL', 'Chile'],
    ['ID', 'Indonesia'],
    ['FR', 'metropolitan France, not French Guiana'],
    ['US', 'the contiguous states, not Alaska'],
    ['AR', 'Argentina'],
  ])('puts the label point of %s inside %s', (iso) => {
    const i = index.countries.findIndex((c) => c.iso === iso);
    const p = index.labelPoint('country', i);
    expect(p).not.toBeNull();
    expect(index.locate(p?.latDeg ?? 0, p?.lonDeg ?? 0).country?.iso).toBe(iso);
    if (iso === 'FR') expect(p?.latDeg).toBeGreaterThan(41);
    if (iso === 'US') expect(p?.latDeg).toBeLessThan(50);
  });

  it('wraps longitudes before locating', () => {
    expect(index.locate(-34.6037, -58.3816 + 360).zone?.tzid).toBe(
      'America/Argentina/Buenos_Aires',
    );
  });
});

describe('helpers', () => {
  it('wraps longitudes into [-180, 180)', () => {
    expect(wrapLongitude(190)).toBe(-170);
    expect(wrapLongitude(-190)).toBe(170);
    expect(wrapLongitude(180)).toBe(-180);
    expect(wrapLongitude(0)).toBe(0);
  });

  it('splits long edges into short segments', () => {
    const segments = toSegments([
      [
        [0, 0],
        [3, 0],
      ],
    ]);
    expect(Array.from(segments)).toEqual([0, 0, 1, 0, 1, 0, 2, 0, 2, 0, 3, 0]);
  });

  it('handles empty layers', () => {
    const empty = {
      type: 'Topology',
      objects: {
        zones: { type: 'GeometryCollection', geometries: [] },
        countries: { type: 'GeometryCollection', geometries: [] },
      },
      arcs: [],
    };
    const idx = createRegionIndex(empty, empty);
    expect(idx.locate(0, 0)).toEqual({ zone: null, country: null });
    expect(idx.timeZoneBorders()).toHaveLength(0);
    expect(idx.groupCount).toBe(0);
  });
});

describe('region index on a synthetic topology', () => {
  // Two squares sharing the meridian x = 10; A has a hole. Arcs are absolute (no transform).
  const topology = (name: string, props: [object, object]) => ({
    type: 'Topology',
    arcs: [
      [
        [10, 0],
        [10, 10],
      ], // 0: shared edge, upwards
      [
        [10, 10],
        [0, 10],
        [0, 0],
        [10, 0],
      ], // 1: rest of A
      [
        [10, 10],
        [20, 10],
        [20, 0],
        [10, 0],
      ], // 2: rest of B
      [
        [4, 4],
        [6, 4],
        [6, 6],
        [4, 6],
        [4, 4],
      ], // 3: hole in A
    ],
    objects: {
      [name]: {
        type: 'GeometryCollection',
        geometries: [
          { type: 'Polygon', arcs: [[0, 1], [3]], properties: props[0] },
          { type: 'Polygon', arcs: [[2, 0]], properties: props[1] },
        ],
      },
    },
  });
  const idx = createRegionIndex(
    topology('zones', [
      { tzid: 'Etc/GMT-1', group: 0 },
      { tzid: 'Etc/GMT-2', group: 1 },
    ]),
    topology('countries', [
      { iso: 'AA', a3: 'AAA', en: 'A', es: 'A' },
      { iso: null, a3: 'BBB', en: 'B', es: 'B' },
    ]),
  );

  it('locates inside each polygon and respects holes', () => {
    expect(idx.locate(2, 2).zone?.tzid).toBe('Etc/GMT-1');
    expect(idx.locate(2, 15).zone?.tzid).toBe('Etc/GMT-2');
    expect(idx.locate(5, 5).zone).toBeNull();
    expect(idx.locate(2, 15).country?.iso).toBeNull();
  });

  it('snaps to a nearby outline from inside a hole or just outside', () => {
    // 5,5 is ~111 km from the hole's edge: too far to snap.
    expect(idx.locate(5, 5).country).toBeNull();
    const near = idx.locate(-0.1, 5).country;
    expect(near?.a3).toBe('AAA');
    expect(near?.offshoreKm).toBeGreaterThan(10);
    expect(idx.locate(-1, 5).country).toBeNull();
  });

  it('clamps latitudes and reports adjacency', () => {
    expect(idx.locate(95, 5).zone).toBeNull();
    expect(idx.groupNeighbors(0)).toEqual([1]);
    expect(idx.groupNeighbors(99)).toEqual([]);
    expect(idx.countryNeighbors(1)).toEqual([0]);
    expect(idx.countryNeighbors(99)).toEqual([]);
    expect(idx.timeZoneBorders().length).toBeGreaterThan(0);
  });

  it('puts label points inside the polygon and away from holes', () => {
    const a = idx.labelPoint('country', 0);
    expect(a).not.toBeNull();
    expect(idx.locate(a?.latDeg ?? 0, a?.lonDeg ?? 0).country?.a3).toBe('AAA');
    expect(idx.locate(a?.latDeg ?? 0, a?.lonDeg ?? 0).zone?.tzid).toBe('Etc/GMT-1');
    const b = idx.labelPoint('zone', 1);
    expect(b?.lonDeg).toBeCloseTo(15, 0);
    expect(b?.latDeg).toBeCloseTo(5, 0);
    expect(idx.labelPoint('zone', 99)).toBeNull();
  });

  it('labels the largest part, and falls back to a vertex for slivers', () => {
    const square = (x0: number, y0: number, size: number) => [
      [x0, y0],
      [x0 + size, y0],
      [x0 + size, y0 + size],
      [x0, y0 + size],
      [x0, y0],
    ];
    const topology = {
      type: 'Topology',
      // A 10° frame only 0.001° wide (outer ring and hole), a 2° square and a 0.5° square.
      arcs: [
        square(0, 0, 10),
        square(0.001, 0.001, 9.998).reverse(),
        square(40, 0, 2),
        square(50, 0, 0.5),
      ],
      objects: {
        zones: {
          type: 'GeometryCollection',
          geometries: [
            { type: 'Polygon', arcs: [[0], [1]], properties: { tzid: 'Etc/GMT-1', group: 0 } },
            {
              type: 'MultiPolygon',
              arcs: [[[3]], [[2]]],
              properties: { tzid: 'Etc/GMT-2', group: 1 },
            },
          ],
        },
      },
    };
    const none = {
      type: 'Topology',
      arcs: [],
      objects: { countries: { type: 'GeometryCollection', geometries: [] } },
    };
    const s = createRegionIndex(topology, none);
    // Every grid point falls in the hole, so the first vertex of the outline is used.
    expect(s.labelPoint('zone', 0)).toEqual({ lonDeg: 0, latDeg: 0 });
    // The 2° square outweighs the 0.5° one, whatever their order.
    const p = s.labelPoint('zone', 1);
    expect(p?.lonDeg).toBeGreaterThan(40);
    expect(p?.lonDeg).toBeLessThan(42);
  });
});

describe('distances on the shipped data', () => {
  it('measures the distance to the nearest zone boundary', () => {
    // Mid-ocean nautical zones are 15° wide bands bounded by meridians at 7.5° + n·15°.
    // At 40°N 135°W, far from any island, the nearest boundary is a meridian 7.5° away:
    // asin(cos 40° · sin 7.5°) of arc on the sphere.
    const expected =
      Math.asin(Math.cos((40 * Math.PI) / 180) * Math.sin((7.5 * Math.PI) / 180)) * 6371.0088;
    const km = index.distanceToZoneBorderKm(40, -135) ?? 0;
    expect(Math.abs(km - expected)).toBeLessThan(2);
  });

  it('measures a sea zone as exactly 15° wide along its parallel', () => {
    const span = index.zoneSpanAlongParallel(40, -135);
    expect(span?.widthDeg).toBeCloseTo(15, 2);
    expect(span?.westLonDeg).toBeCloseTo(-142.5, 2);
    expect(span?.eastLonDeg).toBeCloseTo(-127.5, 2);
  });

  it('finds wide land zones much wider than 15°', () => {
    // China keeps a single clock across far more than one theoretical 15° zone.
    const span = index.zoneSpanAlongParallel(39.9042, 116.4074);
    expect(span?.widthDeg).toBeGreaterThan(15);
  });

  it('returns null on an empty index', () => {
    const empty = {
      type: 'Topology',
      objects: {
        zones: { type: 'GeometryCollection', geometries: [] },
        countries: { type: 'GeometryCollection', geometries: [] },
      },
      arcs: [],
    };
    const idx = createRegionIndex(empty, empty);
    expect(idx.distanceToZoneBorderKm(0, 0)).toBeNull();
    expect(idx.zoneSpanAlongParallel(0, 0)).toBeNull();
  });
});
