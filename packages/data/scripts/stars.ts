import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { REPO_ROOT, fetchSource, sourceById, type Source } from './lib/sources.ts';

interface StarFeature {
  properties: { mag: number; bv: string };
  geometry: { coordinates: [number, number] };
}

/**
 * Packs the star catalogue as a flat Float32Array: [raDeg, decDeg, magnitude, colourIndex] per
 * star. d3-celestial stores right ascension as a longitude in [−180, 180); it is converted
 * back to [0, 360).
 */
export async function buildStars(sources: Source[]): Promise<void> {
  const file = await fetchSource(sourceById(sources, 'stars'));
  const { features } = JSON.parse(await readFile(file, 'utf8')) as { features: StarFeature[] };
  const data = new Float32Array(features.length * 4);
  features.forEach((f, i) => {
    const [lon, dec] = f.geometry.coordinates;
    const bv = Number.parseFloat(f.properties.bv);
    data.set([(lon + 360) % 360, dec, f.properties.mag, Number.isFinite(bv) ? bv : 0.6], i * 4);
  });
  const out = path.join(REPO_ROOT, 'apps/web/public/data/stars.bin');
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, Buffer.from(data.buffer));
  console.log(`✓ stars.bin  ${features.length} stars, ${data.byteLength} bytes`);
}
