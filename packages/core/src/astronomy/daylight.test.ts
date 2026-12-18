import { Body, MakeTime, Observer, SearchRiseSet } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import {
  SUNRISE_ALTITUDE_DEG,
  apparentSolarTimeMinutes,
  dayPhase,
  solarCrossings,
  solarTransit,
} from './daylight';
import { solarElevation } from './sun';

const DAY = 86_400_000;

const places = [
  { name: 'Buenos Aires', latDeg: -34.6037, lonDeg: -58.3816 },
  { name: 'New Delhi', latDeg: 28.6139, lonDeg: 77.209 },
  { name: 'Quito', latDeg: -0.1807, lonDeg: -78.4678 },
  { name: 'Reykjavík', latDeg: 64.1466, lonDeg: -21.9426 },
  { name: 'Sydney', latDeg: -33.8688, lonDeg: 151.2093 },
];
const dates = [Date.UTC(2026, 2, 20), Date.UTC(2026, 5, 21), Date.UTC(2026, 11, 17)];

function reference(place: (typeof places)[number], direction: 1 | -1, fromMs: number) {
  const observer = new Observer(place.latDeg, place.lonDeg, 0);
  const found = SearchRiseSet(Body.Sun, observer, direction, MakeTime(new Date(fromMs)), 1);
  return found ? found.date.getTime() : null;
}

describe('solarCrossings', () => {
  // astronomy-engine's rise/set search is an independent implementation, itself
  // checked against the US Naval Observatory.
  for (const place of places) {
    for (const from of dates) {
      it(`matches astronomy-engine within 1 minute in ${place.name} on ${new Date(from).toISOString().slice(0, 10)}`, () => {
        const crossings = solarCrossings(place, from, from + DAY);
        const rise = crossings.find((c) => c.kind === 'rise');
        const set = crossings.find((c) => c.kind === 'set');
        const refRise = reference(place, 1, from);
        const refSet = reference(place, -1, from);
        if (refRise !== null && refRise < from + DAY) {
          expect(Math.abs((rise?.instantMs ?? 0) - refRise)).toBeLessThan(60_000);
        }
        if (refSet !== null && refSet < from + DAY) {
          expect(Math.abs((set?.instantMs ?? 0) - refSet)).toBeLessThan(60_000);
        }
      });
    }
  }

  const tromso = { latDeg: 69.6492, lonDeg: 18.9553 };

  it('finds no sunrise during the polar night (Tromsø, December)', () => {
    const from = Date.UTC(2026, 11, 20);
    expect(solarCrossings(tromso, from, from + DAY)).toEqual([]);
    expect(solarElevation(from + DAY / 2, tromso)).toBeLessThan(SUNRISE_ALTITUDE_DEG);
  });

  it('finds no sunset under the midnight sun (Tromsø, June)', () => {
    const from = Date.UTC(2026, 5, 21);
    expect(solarCrossings(tromso, from, from + DAY)).toEqual([]);
    expect(solarElevation(from, tromso)).toBeGreaterThan(SUNRISE_ALTITUDE_DEG);
  });

  it('supports twilight altitudes', () => {
    const ba = places[0];
    if (!ba) throw new Error('fixture');
    const from = Date.UTC(2026, 11, 17, 12);
    const [civilDusk] = solarCrossings(ba, from, from + DAY / 2, -6);
    const [sunset] = solarCrossings(ba, from, from + DAY / 2);
    expect(civilDusk?.kind).toBe('set');
    expect(civilDusk && sunset && civilDusk.instantMs > sunset.instantMs).toBe(true);
  });
});

describe('solarTransit', () => {
  it('is the moment of highest elevation', () => {
    const delhi = places[1];
    if (!delhi) throw new Error('fixture');
    const noon = solarTransit(delhi, Date.UTC(2026, 11, 17, 7));
    const peak = solarElevation(noon, delhi);
    expect(peak).toBeGreaterThan(solarElevation(noon - 5 * 60_000, delhi));
    expect(peak).toBeGreaterThan(solarElevation(noon + 5 * 60_000, delhi));
  });

  it('reads 12:00 on a sundial', () => {
    const quito = places[2];
    if (!quito) throw new Error('fixture');
    const noon = solarTransit(quito, Date.UTC(2026, 2, 20, 17));
    expect(apparentSolarTimeMinutes(noon, quito.lonDeg)).toBeCloseTo(720, 0);
  });
});

describe('apparentSolarTimeMinutes', () => {
  it('runs behind clock time in western Spain', () => {
    // 14:00 CEST in Madrid (12:00 UTC) on 2026-07-15 is still before solar noon.
    const solar = apparentSolarTimeMinutes(Date.UTC(2026, 6, 15, 12), -3.7038);
    expect(solar).toBeGreaterThan(11 * 60);
    expect(solar).toBeLessThan(12 * 60);
  });

  it('is always within a day', () => {
    for (let lon = -180; lon <= 180; lon += 15) {
      const m = apparentSolarTimeMinutes(Date.UTC(2026, 0, 1, 23, 59), lon);
      expect(m).toBeGreaterThanOrEqual(0);
      expect(m).toBeLessThan(1440);
    }
  });
});

describe('dayPhase', () => {
  it.each([
    [10, 'day'],
    [-0.5, 'day'],
    [-3, 'civil-twilight'],
    [-9, 'nautical-twilight'],
    [-15, 'astronomical-twilight'],
    [-30, 'night'],
  ] as const)('classifies %f° as %s', (elevation, phase) => {
    expect(dayPhase(elevation)).toBe(phase);
  });
});
