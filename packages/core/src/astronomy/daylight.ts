import { normalizeDegrees, normalizeLongitude } from './angles';
import { type GeoPoint, solarElevation, subsolarPoint, sunPosition } from './sun';

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

/**
 * Altitude of the Sun's centre at sunrise and sunset: −50′, i.e. 34′ of standard
 * atmospheric refraction plus 16′ of solar semi-diameter (US Naval Observatory convention).
 */
export const SUNRISE_ALTITUDE_DEG = -0.8333;

/** Twilight limits, by the Sun's geometric elevation. */
export const TWILIGHT = { civil: -6, nautical: -12, astronomical: -18 } as const;

export type DayPhase =
  'day' | 'civil-twilight' | 'nautical-twilight' | 'astronomical-twilight' | 'night';

/** Classifies a solar elevation (degrees) into day, the three twilights, or night. */
export function dayPhase(elevationDeg: number): DayPhase {
  if (elevationDeg >= SUNRISE_ALTITUDE_DEG) return 'day';
  if (elevationDeg >= TWILIGHT.civil) return 'civil-twilight';
  if (elevationDeg >= TWILIGHT.nautical) return 'nautical-twilight';
  if (elevationDeg >= TWILIGHT.astronomical) return 'astronomical-twilight';
  return 'night';
}

export interface SolarCrossing {
  kind: 'rise' | 'set';
  instantMs: number;
}

/**
 * Every instant in [fromMs, toMs) at which the Sun's centre crosses `altitudeDeg`,
 * found by 10-minute sampling and bisection to one second. Works at any latitude,
 * including days with no crossing (polar day or night) and days with several.
 */
export function solarCrossings(
  observer: GeoPoint,
  fromMs: number,
  toMs: number,
  altitudeDeg = SUNRISE_ALTITUDE_DEG,
): SolarCrossing[] {
  const f = (t: number) => solarElevation(t, observer) - altitudeDeg;
  const step = 10 * MS_PER_MINUTE;
  const result: SolarCrossing[] = [];
  let t0 = fromMs;
  let v0 = f(t0);
  while (t0 < toMs) {
    const t1 = Math.min(t0 + step, toMs);
    const v1 = f(t1);
    if ((v0 < 0 && v1 >= 0) || (v0 >= 0 && v1 < 0)) {
      let lo = t0;
      let hi = t1;
      while (hi - lo > 1000) {
        const mid = (lo + hi) / 2;
        if (f(mid) < 0 === v0 < 0) lo = mid;
        else hi = mid;
      }
      result.push({ kind: v0 < 0 ? 'rise' : 'set', instantMs: Math.round((lo + hi) / 2) });
    }
    t0 = t1;
    v0 = v1;
  }
  return result;
}

/**
 * Instant of solar transit (local apparent noon) nearest to `nearMs`: the moment
 * the subsolar point crosses the observer's meridian.
 */
export function solarTransit(observer: GeoPoint, nearMs: number): number {
  let t = nearMs;
  for (let i = 0; i < 4; i++) {
    // The subsolar point moves west by ~360° per day.
    const delta = normalizeLongitude(subsolarPoint(t).lonDeg - observer.lonDeg);
    t += (delta / 360) * MS_PER_DAY;
  }
  return Math.round(t);
}

/**
 * Apparent (sundial) solar time at a longitude, in minutes after local solar midnight,
 * [0, 1440). Differs from clock time by the zone's offset from the meridian and by the
 * equation of time.
 */
export function apparentSolarTimeMinutes(instantMs: number, lonDeg: number): number {
  const utcMinutes = (((instantMs % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY) / MS_PER_MINUTE;
  const eot = sunPosition(instantMs).equationOfTimeMinutes;
  return (normalizeDegrees((utcMinutes + lonDeg * 4 + eot) / 4) * 4) % 1440;
}
