import { zoneSnapshot } from '@world-clock/core';
import { regions } from '../geography/regions';
import { type City, fetchCities } from '../search/cities';
import { cityFromTimeZone } from '../hud/format';
import type { Home } from './home';

/**
 * Picks the city that a device time zone is named after. Browsers may report legacy names
 * ("America/Buenos_Aires", "Asia/Calcutta"), so a candidate is accepted if it keeps the same
 * clock right now, not only if its IANA name is identical.
 */
export function pickZoneCity(timeZone: string, candidates: readonly City[], now: number) {
  const offset = zoneSnapshot(timeZone, now).offsetMinutes;
  const same = candidates.find((c) => c.timeZone === timeZone);
  return (
    same ??
    candidates.find((c) => {
      try {
        return zoneSnapshot(c.timeZone, now).offsetMinutes === offset;
      } catch {
        return false;
      }
    }) ??
    null
  );
}

/**
 * A home for the device's time zone: its namesake city from the API if found, else a point
 * inside the zone on the map, labelled as the zone (not as a city), else null.
 */
export async function homeFromTimeZone(
  timeZone: string,
  now: number,
  zoneLabel: (city: string) => string,
): Promise<Home | null> {
  const city = cityFromTimeZone(timeZone);
  try {
    const match = pickZoneCity(timeZone, await fetchCities(city), now);
    // The city's own zone is the canonical name the map uses ("America/Argentina/Cordoba"
    // where the device may say "America/Cordoba"); both keep the same clock.
    if (match) {
      return { label: match.name, latDeg: match.lat, lonDeg: match.lon, timeZone: match.timeZone };
    }
  } catch {
    // API unavailable: fall back to the map.
  }
  const point = await regions().zoneLabelPoint(timeZone);
  return point
    ? { label: zoneLabel(city), latDeg: point.latDeg, lonDeg: point.lonDeg, timeZone: point.tzid }
    : null;
}
