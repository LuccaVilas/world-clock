// Time
export type { Clock, ClockSample } from './time/clock';
export {
  bestClockOffset,
  createFixedClock,
  createSystemClock,
  estimateClockOffset,
} from './time/clock';
export { getTemporal } from './time/temporal';
export type { LocalDateTime, ZoneSnapshot, ZoneTransition } from './time/zone';
export {
  calendarDayDifference,
  formatUtcOffset,
  isValidTimeZone,
  localDayBounds,
  nextTransition,
  offsetDifferenceMinutes,
  offsetMinutesAt,
  standardOffsetMinutes,
  zoneSnapshot,
} from './time/zone';

// Astronomy
export { normalizeDegrees, normalizeLongitude } from './astronomy/angles';
export type { DayPhase, SolarCrossing } from './astronomy/daylight';
export {
  SUNRISE_ALTITUDE_DEG,
  TWILIGHT,
  apparentSolarTimeMinutes,
  dayPhase,
  solarCrossings,
  solarTransit,
} from './astronomy/daylight';
export type { SunTimes } from './astronomy/localDay';
export { sunTimesOnLocalDay } from './astronomy/localDay';
export { DELTA_T_SECONDS, julianCenturiesTT, julianDay } from './astronomy/julian';
export type { MoonState } from './astronomy/moon';
export { moonState } from './astronomy/moon';
export { gastDegrees, gmstDegrees } from './astronomy/sidereal';
export type { EquatorialPosition, GeoPoint, SunPosition } from './astronomy/sun';
export {
  elevationFromSubPoint,
  solarElevation,
  subPoint,
  subsolarPoint,
  sunPosition,
  sunPositionAt,
} from './astronomy/sun';

// Geo
export type { Vec3 } from './geo/vector';
export { angularDistanceDeg, toUnitVector } from './geo/vector';
export type { GeodesicResult } from './geo/geodesic';
export {
  MEAN_RADIUS_KM,
  geodesicInverse,
  nearestSegmentKm,
  parallelDegreeKm,
} from './geo/geodesic';
export type {
  CountryProperties,
  ParallelSpan,
  RegionHit,
  RegionIndex,
  SegmentList,
  ZoneProperties,
} from './geo/regions';
export { COASTAL_SNAP_KM, createRegionIndex, toSegments, wrapLongitude } from './geo/regions';
export { normalizeName } from './text/normalize';
