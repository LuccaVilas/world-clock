/**
 * Reproducible data pipeline: download pinned sources, verify their hashes, and write
 * optimised assets into apps/web/public. Run with `pnpm data:build`.
 */
import { loadSources } from './lib/sources.ts';
import { buildStars } from './stars.ts';
import { buildTextures } from './textures.ts';

const sources = await loadSources();
await buildStars(sources);
await buildTextures(sources);
