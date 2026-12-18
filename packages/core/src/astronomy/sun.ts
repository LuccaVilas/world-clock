import { angularDistanceDeg } from '../geo/vector';
import { RAD, cosDeg, normalizeDegrees, normalizeLongitude, sinDeg } from './angles';
import { julianCenturiesTT } from './julian';
import { gastDegrees, meanObliquity, nutation } from './sidereal';

export interface GeoPoint {
  latDeg: number;
  lonDeg: number;
}

export interface EquatorialPosition {
  /** Apparent right ascension, degrees [0, 360). */
  rightAscensionDeg: number;
  /** Apparent declination, degrees. */
  declinationDeg: number;
}

export interface SunPosition extends EquatorialPosition {
  /** Apparent ecliptic longitude, degrees. */
  apparentLongitudeDeg: number;
  /** Sun–Earth distance in astronomical units. */
  distanceAu: number;
  /** Apparent minus mean solar time, minutes. */
  equationOfTimeMinutes: number;
}

/**
 * Apparent position of the Sun for a given time in Julian centuries TT
 * (Meeus, Astronomical Algorithms, ch. 25, "low accuracy": better than 0.01°).
 */
export function sunPositionAt(T: number): SunPosition {
  const L0 = normalizeDegrees(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * sinDeg(M) +
    (0.019993 - 0.000101 * T) * sinDeg(2 * M) +
    0.000289 * sinDeg(3 * M);
  const trueLongitude = L0 + C;
  const trueAnomaly = M + C;
  const distanceAu = (1.000001018 * (1 - e * e)) / (1 + e * cosDeg(trueAnomaly));

  const omega = 125.04 - 1934.136 * T;
  const lambda = trueLongitude - 0.00569 - 0.00478 * sinDeg(omega);
  const epsilon = meanObliquity(T) + 0.00256 * cosDeg(omega);

  const rightAscensionDeg = normalizeDegrees(
    Math.atan2(cosDeg(epsilon) * sinDeg(lambda), cosDeg(lambda)) * RAD,
  );
  const declinationDeg = Math.asin(sinDeg(epsilon) * sinDeg(lambda)) * RAD;

  // Equation of time (Meeus 28.1), using the precise nutation in longitude.
  const nut = nutation(T);
  const eotDeg = normalizeLongitude(
    L0 - 0.0057183 - rightAscensionDeg + nut.longitudeDeg * cosDeg(epsilon),
  );

  return {
    apparentLongitudeDeg: normalizeDegrees(lambda),
    rightAscensionDeg,
    declinationDeg,
    distanceAu,
    equationOfTimeMinutes: eotDeg * 4,
  };
}

/** Apparent position of the Sun at an instant (epoch ms, UTC). */
export function sunPosition(instantMs: number): SunPosition {
  return sunPositionAt(julianCenturiesTT(instantMs));
}

/**
 * Point on Earth where a body is at the zenith, given its apparent equatorial
 * coordinates: latitude = declination, longitude = right ascension − GAST.
 */
export function subPoint(position: EquatorialPosition, instantMs: number): GeoPoint {
  return {
    latDeg: position.declinationDeg,
    lonDeg: normalizeLongitude(position.rightAscensionDeg - gastDegrees(instantMs)),
  };
}

/** Point on Earth where the Sun is directly overhead. */
export function subsolarPoint(instantMs: number): GeoPoint {
  return subPoint(sunPosition(instantMs), instantMs);
}

/**
 * Geometric elevation of a body above the horizon (no refraction), degrees.
 * `sub` is the body's sub-point at the same instant.
 */
export function elevationFromSubPoint(sub: GeoPoint, observer: GeoPoint): number {
  // Elevation is the complement of the zenith distance, i.e. of the angle to the sub-point.
  return 90 - angularDistanceDeg(sub, observer);
}

/** Geometric elevation of the Sun's centre for an observer, degrees. */
export function solarElevation(instantMs: number, observer: GeoPoint): number {
  return elevationFromSubPoint(subsolarPoint(instantMs), observer);
}
