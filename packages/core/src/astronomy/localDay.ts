import { localDayBounds } from '../time/zone';
import { SUNRISE_ALTITUDE_DEG, solarCrossings, solarTransit } from './daylight';
import { type GeoPoint, solarElevation } from './sun';

export interface SunTimes {
  /** First sunrise of the local day, or null if the Sun does not rise that day. */
  sunriseMs: number | null;
  /** First sunset of the local day, or null if the Sun does not set that day. */
  sunsetMs: number | null;
  /** Set when there is neither: the Sun stays up (midnight sun) or down (polar night). */
  polar: 'day' | 'night' | null;
}

/**
 * Sunrise and sunset on the observer's local calendar day, in the given zone. Uses the
 * standard −0.833° altitude (refraction and the solar radius).
 */
export function sunTimesOnLocalDay(
  observer: GeoPoint,
  timeZone: string,
  instantMs: number,
): SunTimes {
  const { startMs, endMs } = localDayBounds(timeZone, instantMs);
  const crossings = solarCrossings(observer, startMs, endMs);
  const sunriseMs = crossings.find((c) => c.kind === 'rise')?.instantMs ?? null;
  const sunsetMs = crossings.find((c) => c.kind === 'set')?.instantMs ?? null;
  let polar: SunTimes['polar'] = null;
  if (crossings.length === 0) {
    const noon = solarTransit(observer, (startMs + endMs) / 2);
    polar = solarElevation(noon, observer) > SUNRISE_ALTITUDE_DEG ? 'day' : 'night';
  }
  return { sunriseMs, sunsetMs, polar };
}
