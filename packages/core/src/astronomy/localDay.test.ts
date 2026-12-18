import { describe, expect, it } from 'vitest';
import { localDayBounds } from '../time/zone';
import { sunTimesOnLocalDay } from './localDay';

const BUENOS_AIRES = { latDeg: -34.6037, lonDeg: -58.3816 };
const LONGYEARBYEN = { latDeg: 78.2232, lonDeg: 15.6267 };

describe('sunTimesOnLocalDay', () => {
  it('finds sunrise and sunset inside the local day, sunrise first', () => {
    const t = Date.parse('2026-12-18T15:00:00Z');
    const { startMs, endMs } = localDayBounds('America/Argentina/Buenos_Aires', t);
    const s = sunTimesOnLocalDay(BUENOS_AIRES, 'America/Argentina/Buenos_Aires', t);
    expect(s.polar).toBeNull();
    expect(s.sunriseMs).not.toBeNull();
    expect(s.sunsetMs).not.toBeNull();
    expect(s.sunriseMs ?? 0).toBeGreaterThanOrEqual(startMs);
    expect(s.sunsetMs ?? 0).toBeLessThan(endMs);
    expect(s.sunriseMs ?? 0).toBeLessThan(s.sunsetMs ?? 0);
    // Near the December solstice the day in Buenos Aires lasts a little over 14 h.
    const hours = ((s.sunsetMs ?? 0) - (s.sunriseMs ?? 0)) / 3_600_000;
    expect(hours).toBeGreaterThan(14);
    expect(hours).toBeLessThan(14.6);
  });

  it('reports polar night in Svalbard in December and midnight sun in June', () => {
    const winter = sunTimesOnLocalDay(
      LONGYEARBYEN,
      'Arctic/Longyearbyen',
      Date.parse('2026-12-18T12:00:00Z'),
    );
    expect(winter).toEqual({ sunriseMs: null, sunsetMs: null, polar: 'night' });
    const summer = sunTimesOnLocalDay(
      LONGYEARBYEN,
      'Arctic/Longyearbyen',
      Date.parse('2026-06-21T12:00:00Z'),
    );
    expect(summer).toEqual({ sunriseMs: null, sunsetMs: null, polar: 'day' });
  });
});

describe('localDayBounds', () => {
  it('spans 23 h on a spring-forward day', () => {
    // New York moves clocks forward on 8 March 2026.
    const { startMs, endMs } = localDayBounds(
      'America/New_York',
      Date.parse('2026-03-08T15:00:00Z'),
    );
    expect((endMs - startMs) / 3_600_000).toBe(23);
  });
});
