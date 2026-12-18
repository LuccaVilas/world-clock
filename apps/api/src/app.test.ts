import { describe, expect, it } from 'vitest';
import { createApp } from './app';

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
