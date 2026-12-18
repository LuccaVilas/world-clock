import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import { SEED, createTestDb } from './places/testDb';

const env = { ALLOWED_ORIGINS: 'https://worldclock.example' };

describe('GET /v1/time', () => {
  it('returns the injected server time and is never cached', async () => {
    const app = createApp({ now: () => 1_766_000_000_000 });
    const res = await app.request('/v1/time', {}, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ serverTimeMs: 1_766_000_000_000 });
  });
});

describe('CORS', () => {
  it('allows configured origins', async () => {
    const res = await createApp().request(
      '/v1/health',
      { headers: { Origin: 'https://worldclock.example' } },
      env,
    );
    expect(res.headers.get('access-control-allow-origin')).toBe('https://worldclock.example');
  });

  it('does not allow unknown origins', async () => {
    const res = await createApp().request(
      '/v1/health',
      { headers: { Origin: 'https://evil.example' } },
      env,
    );
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });
});

describe('errors', () => {
  it('answers unknown routes with a JSON 404', async () => {
    const res = await createApp().request('/v1/nope', {}, env);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'not_found' });
  });
});

describe('GET /v1/search', () => {
  const withDb = { ...env, DB: createTestDb(SEED) };

  it('returns matching places with their time zone', async () => {
    const res = await createApp().request('/v1/search?q=nueva%20york', {}, withDb);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('max-age');
    const body = await res.json<{ results: { name: string; timeZone: string }[] }>();
    expect(body.results[0]).toMatchObject({ name: 'New York City', timeZone: 'America/New_York' });
  });

  it('rejects an empty or oversized query', async () => {
    const empty = await createApp().request('/v1/search?q=%20', {}, withDb);
    expect(empty.status).toBe(400);
    const long = await createApp().request(`/v1/search?q=${'a'.repeat(81)}`, {}, withDb);
    expect(long.status).toBe(400);
    const limit = await createApp().request('/v1/search?q=a&limit=999', {}, withDb);
    expect(limit.status).toBe(400);
  });

  it('answers 503 when the search data is missing', async () => {
    const noDb = await createApp().request('/v1/search?q=lon', {}, env);
    expect(noDb.status).toBe(503);
    const noTables = await createApp().request(
      '/v1/search?q=lon',
      {},
      {
        ...env,
        DB: {
          prepare: () => ({
            bind: () => ({
              all: () => Promise.reject(new Error('D1_ERROR: no such table: places')),
            }),
          }),
        },
      },
    );
    expect(noTables.status).toBe(503);
  });

  it('describes itself in OpenAPI 3.1', async () => {
    const res = await createApp().request('/v1/openapi.json', {}, env);
    const doc = await res.json<{ openapi: string; paths: Record<string, unknown> }>();
    expect(doc.openapi).toBe('3.1.0');
    expect(Object.keys(doc.paths)).toEqual(expect.arrayContaining(['/v1/time', '/v1/search']));
  });
});
