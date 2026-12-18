import { describe, expect, it } from 'vitest';
import { synchroniseClock, synchroniseClockOnce } from './clockSync';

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

  it('falls back to the host clock after a single failed request', async () => {
    let calls = 0;
    const result = await synchroniseClock({
      endpoint: '/v1/time',
      fetchImpl: () => {
        calls++;
        return Promise.reject(new TypeError('offline'));
      },
    });
    expect(result).toMatchObject({ source: 'host', offsetMs: 0 });
    expect(calls).toBe(1);
  });

  it('stops at the first bad response when nothing has worked yet', async () => {
    for (const bad of [jsonResponse({ nope: 1 }), jsonResponse({}, 502), jsonResponse('x')]) {
      let calls = 0;
      const result = await synchroniseClock({
        endpoint: '/v1/time',
        fetchImpl: () => {
          calls++;
          return Promise.resolve(bad.clone());
        },
      });
      expect(result.source).toBe('host');
      expect(calls).toBe(1);
    }
  });

  it('keeps the good samples when a later one fails', async () => {
    const now = fakeHost();
    const responses = [jsonResponse({ serverTimeMs: 1_000_000 }), jsonResponse({}, 500)];
    const result = await synchroniseClock({
      endpoint: '/v1/time',
      samples: 4,
      now,
      fetchImpl: () =>
        responses.length > 0
          ? Promise.resolve(responses.shift() ?? jsonResponse({}))
          : Promise.reject(new TypeError('offline')),
    });
    expect(result.source).toBe('server');
  });

  it('synchronises once per page, however many callers', async () => {
    let calls = 0;
    const options = {
      endpoint: '/v1/time',
      samples: 1,
      fetchImpl: () => {
        calls++;
        return Promise.resolve(jsonResponse({ serverTimeMs: 1 }));
      },
    };
    const [a, b] = await Promise.all([
      synchroniseClockOnce(options),
      synchroniseClockOnce(options),
    ]);
    expect(a).toBe(b);
    expect(calls).toBe(1);
  });
});
