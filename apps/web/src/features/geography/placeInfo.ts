import {
  apparentSolarTimeMinutes,
  dayPhase,
  nextTransition,
  solarElevation,
  sunTimesOnLocalDay,
  type DayPhase,
  type SunTimes,
  type ZoneTransition,
} from '@world-clock/core';

export interface PlaceSky {
  phase: DayPhase;
  sunElevationDeg: number;
  sun: SunTimes;
  /** Minutes after local apparent (sundial) midnight. */
  solarTimeMinutes: number;
  nextChange: ZoneTransition | null;
}

/** Everything the panel shows about the Sun and the clock at a place, at one instant. */
export function placeSky(
  latDeg: number,
  lonDeg: number,
  timeZone: string,
  nowMs: number,
): PlaceSky {
  const observer = { latDeg, lonDeg };
  const sunElevationDeg = solarElevation(nowMs, observer);
  return {
    phase: dayPhase(sunElevationDeg),
    sunElevationDeg,
    sun: sunTimesOnLocalDay(observer, timeZone, nowMs),
    solarTimeMinutes: apparentSolarTimeMinutes(nowMs, lonDeg),
    nextChange: nextTransition(timeZone, nowMs),
  };
}
