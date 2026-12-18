/**
 * Reproducible data pipeline: download pinned sources, verify their hashes, and write
 * optimised assets into apps/web/public. Run with `pnpm data:build`.
 */
import { buildFlags } from './flags.ts';
import { buildGeography } from './geography.ts';
import { loadSources } from './lib/sources.ts';
import { buildPlaces } from './places.ts';
import { buildStars } from './stars.ts';
import { buildTextures } from './textures.ts';

const sources = await loadSources();
await buildStars(sources);
await buildTextures(sources);
await buildGeography(sources);
await buildFlags();
await buildPlaces(sources);
