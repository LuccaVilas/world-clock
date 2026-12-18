import { describe, expect, it } from 'vitest';
import { synchroniseClock } from './clockSync';

/** A host clock that advances 20 ms per read and runs 3 minutes fast. */
function fakeHost() {
  let t = 1_000_000 + 180_000;
  return () => (t += 20);
}

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('synchroniseClock', () => {
  it('corrects a host clock that runs 3 minutes fast', async () => {
    const now = fakeHost();
    let serverT = 1_000_000;
    const result = await synchroniseClock({
      endpoint: '/v1/time',
      now,
      fetchImpl: () => Promise.resolve(jsonResponse({ serverTimeMs: (serverT += 40) })),
    });
    expect(result.source).toBe('server');
    expect(Math.abs(result.offsetMs + 180_000)).toBeLessThan(100);
  });

  it('falls back to the host clock when the API is unreachable', async () => {
    const result = await synchroniseClock({
      endpoint: '/v1/time',
      fetchImpl: () => Promise.reject(new TypeError('offline')),
    });
    expect(result).toMatchObject({ source: 'host', offsetMs: 0 });
  });

  it('ignores malformed and failed responses', async () => {
    const responses = [jsonResponse({ nope: 1 }), jsonResponse({}, 500), jsonResponse('x')];
    const result = await synchroniseClock({
      endpoint: '/v1/time',
      samples: 3,
      fetchImpl: () => Promise.resolve(responses.shift() ?? jsonResponse({})),
    });
    expect(result.source).toBe('host');
  });
});
