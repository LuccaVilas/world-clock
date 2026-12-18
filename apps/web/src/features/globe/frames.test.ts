import { subsolarPoint } from '@world-clock/core';
import { Euler, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import {
  computeSkyState,
  earthLocalToGeographic,
  equatorialToScene,
  geographicToEarthLocal,
} from './frames';

const DAY = 86_400_000;
const SIDEREAL_DAY = 86_164_090.5;

/** Where a geographic point ends up in the scene once the Earth is rotated. */
function earthPointInScene(latDeg: number, lonDeg: number, rotation: number) {
  return geographicToEarthLocal(latDeg, lonDeg).applyEuler(new Euler(0, rotation, 0));
}

describe('scene frame', () => {
  it('puts the celestial pole up and the equinox on +X', () => {
    expect(equatorialToScene(0, 90).y).toBeCloseTo(1);
    expect(equatorialToScene(0, 0).x).toBeCloseTo(1);
    expect(equatorialToScene(90, 0).z).toBeCloseTo(-1);
  });

  it('turns the subsolar point exactly towards the Sun', () => {
    for (const iso of ['2026-12-17T21:00:00Z', '2026-06-21T08:00:00Z', '2027-03-20T15:30:00Z']) {
      const t = Date.parse(iso);
      const sky = computeSkyState(t);
      const sub = subsolarPoint(t);
      const p = earthPointInScene(sub.latDeg, sub.lonDeg, sky.earthRotationRad);
      expect(p.angleTo(sky.sunDirection)).toBeLessThan(0.0005);
    }
  });

  it('turns the sublunar point towards the Moon', () => {
    const t = Date.parse('2026-12-17T21:00:00Z');
    const sky = computeSkyState(t);
    const p = earthPointInScene(
      sky.moon.sublunar.latDeg,
      sky.moon.sublunar.lonDeg,
      sky.earthRotationRad,
    );
    expect(p.angleTo(sky.moonDirection)).toBeLessThan(0.0005);
  });
});

describe('24 hours of simulation', () => {
  const t0 = Date.parse('2026-12-17T21:00:00Z');

  it('completes one rotation relative to the stars in a sidereal day', () => {
    const a = computeSkyState(t0).earthRotationRad;
    const b = computeSkyState(t0 + SIDEREAL_DAY).earthRotationRad;
    expect(Math.cos(a - b)).toBeCloseTo(1, 6);
  });

  it('faces the Sun the same way again after a solar day, within the Sun’s daily drift', () => {
    const lit = (t: number) => {
      const sky = computeSkyState(t);
      return new Vector3()
        .copy(sky.sunDirection)
        .applyEuler(new Euler(0, -sky.earthRotationRad, 0));
    };
    // The equation of time changes by under 30 s per day: < 0.13° of rotation.
    expect(lit(t0).angleTo(lit(t0 + DAY)) * (180 / Math.PI)).toBeLessThan(0.5);
  });

  it('keeps the Moon on its own course, about 13° per day against the stars', () => {
    const a = computeSkyState(t0).moonDirection;
    const b = computeSkyState(t0 + DAY).moonDirection;
    const degrees = a.angleTo(b) * (180 / Math.PI);
    expect(degrees).toBeGreaterThan(10);
    expect(degrees).toBeLessThan(16);
  });
});

describe('geographic round trip', () => {
  it.each([
    [0, 0],
    [-34.6037, -58.3816],
    [51.5, -0.12],
    [-18.14, 178.44],
    [64.73, -177.5],
    [89.9, 45],
  ])('recovers %f, %f from the Earth-local vector', (lat, lon) => {
    const v = geographicToEarthLocal(lat, lon).multiplyScalar(1.7);
    const back = earthLocalToGeographic(v);
    expect(back.latDeg).toBeCloseTo(lat, 9);
    expect(back.lonDeg).toBeCloseTo(lon, 9);
  });
});
