import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { MAX_RESULTS, type SqlDatabase, searchPlaces } from './places/search';

export interface Bindings {
  /** Comma-separated list of origins allowed to call the API from a browser. */
  ALLOWED_ORIGINS: string;
  /** D1 database with the places tables (see migrations/). */
  DB?: SqlDatabase;
}

export interface AppOptions {
  /** Injectable time source so responses are deterministic under test. */
  now?: () => number;
}

const ErrorSchema = z.object({ error: z.string() }).openapi('Error');

const timeRoute = createRoute({
  method: 'get',
  path: '/time',
  summary: 'Authoritative server time',
  description: 'Used by the client to measure and correct its clock offset. Never cached.',
  responses: {
    200: {
      description: 'Server time',
      content: {
        'application/json': {
          schema: z.object({ serverTimeMs: z.number().int() }).openapi('Time'),
        },
      },
    },
  },
});

const PlaceSchema = z
  .object({
    id: z.number().int().openapi({ description: 'GeoNames id' }),
    name: z.string(),
    country: z.string().length(2).openapi({ description: 'ISO 3166-1 alpha-2' }),
    admin1: z.string().nullable().openapi({ description: 'State, province or region' }),
    lat: z.number(),
    lon: z.number(),
    population: z.number().int(),
    timeZone: z.string().openapi({ description: 'IANA zone recorded by GeoNames' }),
  })
  .openapi('Place');

const searchRoute = createRoute({
  method: 'get',
  path: '/search',
  summary: 'Search cities by name',
  description:
    'Prefix search over the names and Latin-script alternate names of every city with 15 000 ' +
    'or more inhabitants (GeoNames, CC BY 4.0). Accents and case are ignored; exact matches ' +
    'come first, then larger cities.',
  request: {
    query: z.object({
      q: z.string().trim().min(1).max(80).openapi({ example: 'buenos ai' }),
      limit: z.coerce.number().int().min(1).max(MAX_RESULTS).default(8),
    }),
  },
  responses: {
    200: {
      description: 'Matching places',
      content: {
        'application/json': { schema: z.object({ results: z.array(PlaceSchema) }) },
      },
    },
    400: { description: 'Invalid query', content: { 'application/json': { schema: ErrorSchema } } },
    503: {
      description: 'Search data not loaded',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
});

export function createApp({ now = Date.now }: AppOptions = {}) {
  const app = new OpenAPIHono<{ Bindings: Bindings }>({
    defaultHook: (result, c) => {
      if (!result.success) return c.json({ error: 'invalid_request' }, 400);
      return undefined;
    },
  }).basePath('/v1');

  app.use('*', secureHeaders());
  app.use(
    '*',
    cors({
      origin: (origin, c) => {
        const allowed = (c.env as Bindings).ALLOWED_ORIGINS.split(',').map((o) => o.trim());
        return allowed.includes(origin) ? origin : null;
      },
    }),
  );

  app.get('/health', (c) => c.json({ status: 'ok' }));

  // Authoritative time. Never cached: a cached answer would be a wrong answer.
  app.openapi(timeRoute, (c) => {
    c.header('Cache-Control', 'no-store');
    return c.json({ serverTimeMs: now() }, 200);
  });

  app.openapi(searchRoute, async (c) => {
    const db = c.env.DB;
    if (!db) return c.json({ error: 'search_unavailable' }, 503);
    const { q, limit } = c.req.valid('query');
    try {
      const results = await searchPlaces(db, q, limit);
      // Results only change when the data is rebuilt; let browsers and the edge reuse them.
      c.header('Cache-Control', 'public, max-age=3600');
      return c.json({ results }, 200);
    } catch (error) {
      // Missing tables: the local database has not been set up (`pnpm db:setup`).
      if (String(error).includes('no such table')) {
        return c.json({ error: 'search_unavailable' }, 503);
      }
      throw error;
    }
  });

  app.doc31('/openapi.json', {
    openapi: '3.1.0',
    info: { title: 'World Clock API', version: '1.0.0' },
  });

  app.notFound((c) => c.json({ error: 'not_found' }, 404));
  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: 'internal_error' }, 500);
  });

  return app;
}
