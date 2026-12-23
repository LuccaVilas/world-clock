/**
 * Country flags from flag-icons (MIT): copies the 4:3 SVG of every ISO 3166-1 alpha-2 code
 * to apps/web/public/flags. Only the flag of the selected place is ever downloaded.
 */
import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { REPO_ROOT } from './lib/sources.ts';

const OUT = path.join(REPO_ROOT, 'apps/web/public/flags');

export async function buildFlags(): Promise<void> {
  const require = createRequire(import.meta.url);
  const dir = path.join(path.dirname(require.resolve('flag-icons/package.json')), 'flags/4x3');
  await mkdir(OUT, { recursive: true });
  const files = (await readdir(dir)).filter((f) => /^[a-z]{2}\.svg$/.test(f));
  await Promise.all(files.map((f) => copyFile(path.join(dir, f), path.join(OUT, f))));
  console.log(`✓ flags: ${String(files.length)}`);
}
