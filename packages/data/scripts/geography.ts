/**
 * Time-zone and country geometry for the globe.
 *
 * Outputs (apps/web/public/data):
 * - timezones.topo.json: every IANA zone (land and sea) from timezone-boundary-builder,
 *   simplified to about 1 km (0.01°), each tagged with the group of zones that keep identical
 *   clocks from now on ("timezones-now" in the same release).
 * - countries.topo.json: Natural Earth 1:50m admin-0 polygons, which are political borders
 *   and are kept apart from the time-zone data on purpose.
 * - regions.png: an equirectangular ID map (R = zone group + 1, G = country + 1, 0 = none)
 *   that lets the Earth shader highlight a selection without triangulating polygons.
 */
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { PACKAGE_ROOT, REPO_ROOT, fetchSource, sourceById, type Source } from './lib/sources.ts';

const run = promisify(execFile);
const OUT = path.join(REPO_ROOT, 'apps/web/public/data');
const MAPSHAPER = path.join(PACKAGE_ROOT, 'node_modules/.bin/mapshaper');

/**
 * Simplification tolerance in degrees (planar), about 1.1 km at the equator. Planar on purpose:
 * a metric tolerance collapses the narrow polar wedges of the 15° sea zones near the poles.
 */
const SIMPLIFY_DEGREES = 0.01;
/** TopoJSON quantization: 400 000 steps over 360° is better than 0.001° (~100 m). */
const QUANTIZATION = 400_000;
export const REGION_MAP_WIDTH = 4096;
export const REGION_MAP_HEIGHT = 2048;

type Position = [number, number];
type Geometry =
  | { type: 'Polygon'; coordinates: Position[][] }
  | { type: 'MultiPolygon'; coordinates: Position[][][] };
interface Feature<P> {
  type: 'Feature';
  properties: P;
  geometry: Geometry | null;
}
interface FeatureCollection<P> {
  type: 'FeatureCollection';
  features: Feature<P>[];
}

export interface ZoneProps {
  tzid: string;
  group: number;
}
export interface CountryProps {
  iso: string | null;
  a3: string;
  en: string;
  es: string;
}

async function mapshaper(args: string[]): Promise<void> {
  await run(MAPSHAPER, ['-quiet', ...args], { maxBuffer: 64 * 1024 * 1024 });
}

async function readCollection<P>(file: string): Promise<FeatureCollection<P>> {
  return JSON.parse(await readFile(file, 'utf8')) as FeatureCollection<P>;
}

/** Equirectangular SVG path for one feature, with every ring in a single even-odd path. */
function svgPath(geometry: Geometry, width: number, height: number): string {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const x = (lon: number) => (((lon + 180) / 360) * width).toFixed(2);
  const y = (lat: number) => (((90 - lat) / 180) * height).toFixed(2);
  return polygons
    .flatMap((rings) =>
      rings.map((ring) => 'M' + ring.map(([lon, lat]) => `${x(lon)},${y(lat)}`).join('L') + 'Z'),
    )
    .join('');
}

/**
 * Rasterises features into one channel, with value = id(feature). Anti-aliasing is off
 * (crispEdges) because a blended edge pixel would name a region that is not there.
 */
async function rasterise<P>(
  collection: FeatureCollection<P>,
  id: (props: P) => number,
): Promise<Buffer> {
  const w = REGION_MAP_WIDTH;
  const h = REGION_MAP_HEIGHT;
  const paths = collection.features
    .filter((f) => f.geometry !== null)
    .map((f) => {
      const value = id(f.properties);
      if (value < 1 || value > 255) throw new Error(`Region id ${String(value)} out of range`);
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- filtered above
      return `<path fill="rgb(${String(value)},0,0)" d="${svgPath(f.geometry!, w, h)}"/>`;
    });
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(w)}" height="${String(h)}" ` +
    `shape-rendering="crispEdges" fill-rule="evenodd"><rect width="100%" height="100%" ` +
    `fill="black"/>${paths.join('')}</svg>`;
  return sharp(Buffer.from(svg)).extractChannel(0).raw().toBuffer();
}

export async function buildGeography(sources: Source[]): Promise<void> {
  await mkdir(OUT, { recursive: true });
  const tmp = await mkdtemp(path.join(tmpdir(), 'wc-geo-'));
  const zonesZip = await fetchSource(sourceById(sources, 'timezones'));
  const groupsZip = await fetchSource(sourceById(sources, 'timezones-now'));
  const countriesFile = await fetchSource(sourceById(sources, 'countries'));

  // 1. Groups of zones whose clocks agree from now on; their index becomes the group id.
  const groupsFile = path.join(tmp, 'groups.json');
  await mapshaper([
    '-i', groupsZip, 'name=groups',
    '-each', 'group=this.id',
    '-filter-fields', 'group',
    '-o', groupsFile, 'format=geojson',
  ]); // prettier-ignore

  // 2. Every IANA zone, simplified, tagged with the group it overlaps most.
  const zonesFile = path.join(tmp, 'zones.json');
  await mapshaper([
    '-i', zonesZip, 'name=zones',
    '-simplify', 'planar', `interval=${String(SIMPLIFY_DEGREES)}`, 'keep-shapes',
    '-join', groupsFile, 'largest-overlap', 'fields=group',
    '-o', zonesFile, 'format=geojson', 'precision=0.0001',
  ]); // prettier-ignore
  const zones = await readCollection<ZoneProps>(zonesFile);
  const missing = zones.features.filter((f) => typeof f.properties.group !== 'number');
  if (missing.length > 0) {
    throw new Error(`Zones without a group: ${missing.map((f) => f.properties.tzid).join(', ')}`);
  }
  await mapshaper([
    '-i', zonesFile, 'name=zones',
    '-o', path.join(OUT, 'timezones.topo.json'), 'format=topojson',
    `quantization=${String(QUANTIZATION)}`,
  ]); // prettier-ignore

  // 3. Countries. "-99" is Natural Earth's marker for "no ISO code" (e.g. Somaliland).
  const countriesTmp = path.join(tmp, 'countries.json');
  await mapshaper([
    '-i', countriesFile, 'name=countries',
    '-each', 'iso = ISO_A2_EH === "-99" ? null : ISO_A2_EH, a3 = ADM0_A3, en = NAME_EN, es = NAME_ES',
    '-filter-fields', 'iso,a3,en,es',
    '-sort', 'a3',
    '-o', countriesTmp, 'format=geojson', 'precision=0.0001',
  ]); // prettier-ignore
  const countries = await readCollection<CountryProps>(countriesTmp);
  await mapshaper([
    '-i', countriesTmp, 'name=countries',
    '-o', path.join(OUT, 'countries.topo.json'), 'format=topojson',
    `quantization=${String(QUANTIZATION)}`,
  ]); // prettier-ignore

  // 4. Region ID map. Country ids follow the order of countries.topo.json.
  const countryIndex = new Map(countries.features.map((f, i) => [f.properties, i]));
  const zoneChannel = await rasterise(zones, (p) => p.group + 1);
  const countryChannel = await rasterise(countries, (p) => (countryIndex.get(p) ?? -2) + 1);
  const rgb = Buffer.alloc(REGION_MAP_WIDTH * REGION_MAP_HEIGHT * 3);
  for (let i = 0; i < zoneChannel.length; i++) {
    rgb[i * 3] = zoneChannel[i] ?? 0;
    rgb[i * 3 + 1] = countryChannel[i] ?? 0;
  }
  await sharp(rgb, { raw: { width: REGION_MAP_WIDTH, height: REGION_MAP_HEIGHT, channels: 3 } })
    .png({ compressionLevel: 9, palette: false })
    .toFile(path.join(OUT, 'regions.png'));

  await writeFile(
    path.join(OUT, 'geography.meta.json'),
    JSON.stringify(
      {
        sources: {
          timezones: sourceById(sources, 'timezones').url,
          countries: sourceById(sources, 'countries').url,
        },
        simplifyDegrees: SIMPLIFY_DEGREES,
        zoneCount: zones.features.length,
        groupCount: new Set(zones.features.map((f) => f.properties.group)).size,
        countryCount: countries.features.length,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(
    `✓ geography: ${String(zones.features.length)} zones, ${String(countries.features.length)} countries`,
  );
}
