// Test-only helpers that compute reference values with astronomy-engine, an independent
// implementation validated against NASA JPL Horizons. Not exported from the package.
import type { Body } from 'astronomy-engine';
import {
  GeoVector,
  MakeTime,
  RotateVector,
  Rotation_EQJ_EQD,
  SiderealTime,
} from 'astronomy-engine';
import { RAD, normalizeDegrees, normalizeLongitude } from './angles';

export function referenceEquatorial(body: Body, instantMs: number) {
  const time = MakeTime(new Date(instantMs));
  const v = RotateVector(Rotation_EQJ_EQD(time), GeoVector(body, time, true));
  const r = Math.hypot(v.x, v.y, v.z);
  const ra = normalizeDegrees(Math.atan2(v.y, v.x) * RAD);
  const dec = Math.asin(v.z / r) * RAD;
  const gast = SiderealTime(time) * 15;
  return { ra, dec, sub: { latDeg: dec, lonDeg: normalizeLongitude(ra - gast) }, gast };
}

/** Smallest absolute difference between two angles, degrees. */
export function angleDiff(a: number, b: number): number {
  return Math.abs(normalizeLongitude(a - b));
}
