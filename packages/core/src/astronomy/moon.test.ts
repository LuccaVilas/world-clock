import { MakeTime, SearchMoonPhase } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { angularDistanceDeg } from '../geo/vector';
import { moonState } from './moon';
import { subsolarPoint } from './sun';

const DAY = 86_400_000;
const phaseAt = (deg: number, from: number) => {
  const found = SearchMoonPhase(deg, MakeTime(new Date(from)), 40);
  if (!found) throw new Error('phase not found');
  return found.date.getTime();
};

describe('moonState', () => {
  const start = Date.UTC(2026, 0, 1);

  it('is fully lit at full moon and dark at new moon', () => {
    expect(moonState(phaseAt(180, start)).illuminatedFraction).toBeGreaterThan(0.99);
    expect(moonState(phaseAt(0, start)).illuminatedFraction).toBeLessThan(0.01);
  });

  it('is waxing before full moon and waning after it', () => {
    const full = phaseAt(180, start);
    expect(moonState(full - DAY).waxing).toBe(true);
    expect(moonState(full + DAY).waxing).toBe(false);
  });

  it('stays within the Moon’s known distance and declination limits over a year', () => {
    for (let t = start; t < start + 365 * DAY; t += DAY / 2) {
      const m = moonState(t);
      expect(m.distanceKm).toBeGreaterThan(356_000);
      expect(m.distanceKm).toBeLessThan(407_000);
      expect(Math.abs(m.declinationDeg)).toBeLessThan(29);
    }
  });

  it('is computed independently of the Sun: their angle matches the phase', () => {
    for (let t = start; t < start + 60 * DAY; t += 3 * DAY) {
      const m = moonState(t);
      const elongation = angularDistanceDeg(m.sublunar, subsolarPoint(t));
      // Illuminated fraction ≈ (1 − cos elongation) / 2, up to parallax and the Sun's distance.
      expect((1 - Math.cos((elongation * Math.PI) / 180)) / 2).toBeCloseTo(
        m.illuminatedFraction,
        1,
      );
    }
  });
});
