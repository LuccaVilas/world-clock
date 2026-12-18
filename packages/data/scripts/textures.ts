import { execFile } from 'node:child_process';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { REPO_ROOT, fetchSource, sourceById, type Source } from './lib/sources.ts';

const run = promisify(execFile);
const OUT = path.join(REPO_ROOT, 'apps/web/public/textures');

/** Sizes shipped for each texture: a small one for the first paint, a large one after. */
const SIZES = [1024, 4096] as const;

async function extract(tarball: string, member: string): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'wc-'));
  await run('tar', ['-xzf', tarball, '-C', dir, member]);
  return path.join(dir, member);
}

export async function buildTextures(sources: Source[]): Promise<void> {
  await mkdir(OUT, { recursive: true });
  const earth = sourceById(sources, 'earth-textures');
  const tarball = await fetchSource(earth);
  const files = earth.files ?? {};
  const member = (key: string) => {
    const value = files[key];
    if (!value) throw new Error(`earth-textures has no "${key}" file`);
    return extract(tarball, value);
  };

  const day = await member('day');
  for (const width of SIZES) {
    await sharp(day)
      .resize(width, width / 2)
      .webp({ quality: 82 })
      .toFile(path.join(OUT, `earth-day-${width}.webp`));
  }

  // The source night map has a blue land tint; keep only the warm city lights as one channel:
  // lights = max(R − 0.45·B, 0), stretched to the full range.
  const night = await member('night');
  const { data, info } = await sharp(night).raw().toBuffer({ resolveWithObject: true });
  const lights = Buffer.alloc(info.width * info.height);
  let max = 0;
  for (let i = 0, j = 0; i < data.length; i += info.channels, j++) {
    const v = Math.max((data[i] ?? 0) - 0.45 * (data[i + 2] ?? 0), 0);
    lights[j] = v;
    if (v > max) max = v;
  }
  const scale = max > 0 ? 255 / max : 1;
  for (let j = 0; j < lights.length; j++) lights[j] = Math.min(255, (lights[j] ?? 0) * scale);
  for (const width of SIZES) {
    await sharp(lights, { raw: { width: info.width, height: info.height, channels: 1 } })
      .resize(width, width / 2)
      .webp({ quality: 85 })
      .toFile(path.join(OUT, `earth-lights-${width}.webp`));
  }

  const water = await member('water');
  await sharp(water)
    .greyscale()
    .resize(2048, 1024)
    .webp({ quality: 85 })
    .toFile(path.join(OUT, 'earth-water-2048.webp'));

  const moon = await fetchSource(sourceById(sources, 'moon-texture'));
  await sharp(moon).webp({ quality: 85 }).toFile(path.join(OUT, 'moon-1024.webp'));

  console.log('✓ textures');
}
