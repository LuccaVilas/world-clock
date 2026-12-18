import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export interface Source {
  id: string;
  url: string;
  sha256: string;
  license: string;
  attribution: string;
  interim: boolean;
  /**
   * False for sources republished in place (GeoNames updates its dumps daily): the hash is
   * not checked but recorded next to the output, so every build says what it was made from.
   */
  pinned?: boolean;
  files?: Record<string, string>;
}

export const PACKAGE_ROOT = path.resolve(import.meta.dirname, '../..');
export const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../..');
const CACHE = path.join(PACKAGE_ROOT, '.cache');

export async function loadSources(): Promise<Source[]> {
  const raw = await readFile(path.join(PACKAGE_ROOT, 'sources.json'), 'utf8');
  return (JSON.parse(raw) as { sources: Source[] }).sources;
}

export function sourceById(sources: Source[], id: string): Source {
  const found = sources.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown source "${id}" in sources.json`);
  return found;
}

const sha256 = (data: Buffer) => createHash('sha256').update(data).digest('hex');

/**
 * Downloads a source once into the local cache and verifies its SHA-256.
 * A mismatch aborts the build: upstream changed and the pin must be reviewed.
 */
export async function fetchSource(source: Source): Promise<string> {
  await mkdir(CACHE, { recursive: true });
  const file = path.join(CACHE, `${source.id}${path.extname(new URL(source.url).pathname)}`);
  if (!existsSync(file)) {
    console.log(`↓ ${source.id}  ${source.url}`);
    const res = await fetch(source.url);
    if (!res.ok) throw new Error(`Download of ${source.id} failed: HTTP ${res.status}`);
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
  }
  const digest = sha256(await readFile(file));
  if (source.pinned === false) {
    console.log(`  ${source.id} (unpinned) sha256 ${digest}`);
    return file;
  }
  if (digest !== source.sha256) {
    throw new Error(`SHA-256 mismatch for ${source.id}: expected ${source.sha256}, got ${digest}`);
  }
  return file;
}

/** SHA-256 of a downloaded source, for build records. */
export async function sourceDigest(file: string): Promise<string> {
  return sha256(await readFile(file));
}
