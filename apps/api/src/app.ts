import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';

export interface Bindings {
  /** Comma-separated list of origins allowed to call the API from a browser. */
  ALLOWED_ORIGINS: string;
}

export interface AppOptions {
  /** Injectable time source so responses are deterministic under test. */
  now?: () => number;
}

export function createApp({ now = Date.now }: AppOptions = {}) {
  const app = new Hono<{ Bindings: Bindings }>().basePath('/v1');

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
  app.get('/time', (c) => {
    c.header('Cache-Control', 'no-store');
    return c.json({ serverTimeMs: now() });
  });

  app.notFound((c) => c.json({ error: 'not_found' }, 404));
  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: 'internal_error' }, 500);
  });

  return app;
}
