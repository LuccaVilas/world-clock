import { Body } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { angleDiff, referenceEquatorial } from './reference';
import { gastDegrees, gmstDegrees } from './sidereal';

describe('gmstDegrees', () => {
  // Meeus, Astronomical Algorithms (2nd ed.), example 12.a: 13h10m46.3668s.
  it('matches Meeus example 12.a (1987-04-10 00:00 UT)', () => {
    expect(gmstDegrees(Date.UTC(1987, 3, 10, 0, 0, 0))).toBeCloseTo(197.693195, 5);
  });

  // Meeus example 12.b: 128.7378734°.
  it('matches Meeus example 12.b (1987-04-10 19:21:00 UT)', () => {
    expect(gmstDegrees(Date.UTC(1987, 3, 10, 19, 21, 0))).toBeCloseTo(128.7378734, 5);
  });
});

describe('gastDegrees', () => {
  // Meeus example 12.a, apparent sidereal time: 13h10m46.1351s.
  it('matches Meeus example 12.a apparent sidereal time', () => {
    expect(gastDegrees(Date.UTC(1987, 3, 10, 0, 0, 0))).toBeCloseTo(197.69223, 4);
  });

  it('agrees with astronomy-engine within 0.001° from 1990 to 2060', () => {
    for (let i = 0; i < 300; i++) {
      const t = Date.UTC(1990, 0, 1) + i * 8.5e9;
      expect(angleDiff(gastDegrees(t), referenceEquatorial(Body.Sun, t).gast)).toBeLessThan(0.001);
    }
  });
});
