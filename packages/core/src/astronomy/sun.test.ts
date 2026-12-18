import { Body } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { JD_J2000 } from './julian';
import { angleDiff, referenceEquatorial } from './reference';
import { elevationFromSubPoint, subsolarPoint, sunPosition, sunPositionAt } from './sun';

describe('sunPositionAt', () => {
  // Meeus example 25.a, 1992 October 13.0 TD (JDE 2448908.5).
  const T = (2448908.5 - JD_J2000) / 36525;
  const p = sunPositionAt(T);

  it('matches the apparent longitude (199.90895°)', () => {
    expect(p.apparentLongitudeDeg).toBeCloseTo(199.90895, 3);
  });

  it('matches right ascension 13h13m31.4s and declination −7°47′01″', () => {
    expect(p.rightAscensionDeg).toBeCloseTo(198.38083, 3);
    expect(p.declinationDeg).toBeCloseTo(-7.78507, 3);
  });

  it('matches the radius vector (0.99766 AU)', () => {
    expect(p.distanceAu).toBeCloseTo(0.99766, 4);
  });

  // Meeus example 28.a: E = +13m42.6s on the same date.
  it('matches the equation of time (+13.71 min)', () => {
    expect(p.equationOfTimeMinutes).toBeCloseTo(13.71, 1);
  });
});

describe('sunPosition against astronomy-engine', () => {
  it('stays within 0.01° in right ascension and declination from 1990 to 2060', () => {
    for (let i = 0; i < 500; i++) {
      const t = Date.UTC(1990, 0, 1) + i * 4.43e9;
      const ours = sunPosition(t);
      const ref = referenceEquatorial(Body.Sun, t);
      expect(angleDiff(ours.rightAscensionDeg, ref.ra)).toBeLessThan(0.01);
      expect(Math.abs(ours.declinationDeg - ref.dec)).toBeLessThan(0.01);
    }
  });
});

describe('subsolarPoint', () => {
  it('lies over the Tropic of Capricorn at the December solstice', () => {
    // 2026 December solstice: 21 December 20:50 UTC.
    expect(subsolarPoint(Date.UTC(2026, 11, 21, 20, 50)).latDeg).toBeCloseTo(-23.44, 1);
  });

  it('follows the Sun westward at 15° per hour', () => {
    const a = subsolarPoint(Date.UTC(2026, 11, 17, 12));
    const b = subsolarPoint(Date.UTC(2026, 11, 17, 13));
    expect(angleDiff(a.lonDeg - 15, b.lonDeg)).toBeLessThan(0.01);
  });

  it('agrees with astronomy-engine within 0.015°', () => {
    for (let i = 0; i < 200; i++) {
      const t = Date.UTC(2020, 0, 1) + i * 1.58e9;
      const ours = subsolarPoint(t);
      const ref = referenceEquatorial(Body.Sun, t).sub;
      expect(Math.abs(ours.latDeg - ref.latDeg)).toBeLessThan(0.015);
      expect(angleDiff(ours.lonDeg, ref.lonDeg)).toBeLessThan(0.015);
    }
  });
});

describe('elevationFromSubPoint', () => {
  it('is 90° at the sub-point and −90° at its antipode', () => {
    const sub = { latDeg: 10, lonDeg: 20 };
    expect(elevationFromSubPoint(sub, sub)).toBeCloseTo(90, 6);
    expect(elevationFromSubPoint(sub, { latDeg: -10, lonDeg: -160 })).toBeCloseTo(-90, 6);
  });
});
