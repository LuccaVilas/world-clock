import { cosDeg, normalizeDegrees, sinDeg } from './angles';
import { JD_J2000, julianCenturiesTT, julianDay } from './julian';

export interface Nutation {
  /** Nutation in longitude, degrees. */
  longitudeDeg: number;
  /** Nutation in obliquity, degrees. */
  obliquityDeg: number;
}

/**
 * Low-precision nutation (Meeus, Astronomical Algorithms, ch. 22). Accurate to 0.5″ in
 * longitude and 0.1″ in obliquity, ample for apparent sidereal time and solar position.
 */
export function nutation(T: number): Nutation {
  const omega = 125.04452 - 1934.136261 * T;
  const L = 280.4665 + 36000.7698 * T;
  const Lp = 218.3165 + 481267.8813 * T;
  const dPsi =
    -17.2 * sinDeg(omega) - 1.32 * sinDeg(2 * L) - 0.23 * sinDeg(2 * Lp) + 0.21 * sinDeg(2 * omega);
  const dEps =
    9.2 * cosDeg(omega) + 0.57 * cosDeg(2 * L) + 0.1 * cosDeg(2 * Lp) - 0.09 * cosDeg(2 * omega);
  return { longitudeDeg: dPsi / 3600, obliquityDeg: dEps / 3600 };
}

/** Mean obliquity of the ecliptic in degrees (Meeus 22.2). */
export function meanObliquity(T: number): number {
  const seconds = 21.448 - 46.815 * T - 0.00059 * T * T + 0.001813 * T * T * T;
  return 23 + 26 / 60 + seconds / 3600;
}

/** Greenwich Mean Sidereal Time in degrees, [0, 360) (Meeus 12.4). */
export function gmstDegrees(instantMs: number): number {
  const jd = julianDay(instantMs);
  const T = (jd - JD_J2000) / 36_525;
  return normalizeDegrees(
    280.46061837 +
      360.98564736629 * (jd - JD_J2000) +
      0.000387933 * T * T -
      (T * T * T) / 38_710_000,
  );
}

/**
 * Greenwich Apparent Sidereal Time in degrees: GMST corrected by the equation of the
 * equinoxes. This is the angle that turns the Earth under the Sun and the stars.
 */
export function gastDegrees(instantMs: number): number {
  const T = julianCenturiesTT(instantMs);
  const { longitudeDeg, obliquityDeg } = nutation(T);
  const epsilon = meanObliquity(T) + obliquityDeg;
  return normalizeDegrees(gmstDegrees(instantMs) + longitudeDeg * cosDeg(epsilon));
}
