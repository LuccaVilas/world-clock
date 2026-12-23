/** `pnpm db:setup` step: only the city seed, without rebuilding textures and geometry. */
import { loadSources } from './lib/sources.ts';
import { buildPlaces } from './places.ts';

await buildPlaces(await loadSources());
