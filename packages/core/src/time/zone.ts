import { getTemporal } from './temporal';

const NS_PER_MINUTE = 60_000_000_000;

export interface LocalDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** ISO day of week, 1 = Monday … 7 = Sunday. */
  dayOfWeek: number;
}

export interface ZoneTransition {
  instantMs: number;
  offsetBeforeMinutes: number;
  offsetAfterMinutes: number;
}

export interface ZoneSnapshot {
  timeZone: string;
  instantMs: number;
  offsetMinutes: number;
  /** The zone's standard (non-DST) offset for the local year. */
  standardOffsetMinutes: number;
  isDaylightSaving: boolean;
  local: LocalDateTime;
  /** Next offset change, or `null` when the zone has none scheduled. */
  nextTransition: ZoneTransition | null;
}

function zoned(timeZone: string, instantMs: number) {
  // Temporal only accepts whole milliseconds.
  return getTemporal()
    .Instant.fromEpochMilliseconds(Math.floor(instantMs))
    .toZonedDateTimeISO(timeZone);
}

/** Whether `timeZone` is an IANA identifier known to the runtime. */
export function isValidTimeZone(timeZone: string): boolean {
  try {
    zoned(timeZone, 0);
    return true;
  } catch {
    return false;
  }
}

/** Offset from UTC in minutes at a given instant (e.g. +330 for India, −180 for Argentina). */
export function offsetMinutesAt(timeZone: string, instantMs: number): number {
  return zoned(timeZone, instantMs).offsetNanoseconds / NS_PER_MINUTE;
}

/**
 * Standard offset for the local year containing `instantMs`.
 *
 * IANA data does not expose a "standard offset" through `Temporal`, so it is derived as the
 * smaller of the offsets in mid-January and mid-July. This matches the civil meaning of
 * "summer time" everywhere, including the Southern Hemisphere. Zones that changed their
 * standard offset during that year report the smaller of the two.
 */
export function standardOffsetMinutes(timeZone: string, instantMs: number): number {
  const { year } = zoned(timeZone, instantMs);
  const T = getTemporal();
  const at = (month: number) =>
    T.ZonedDateTime.from({ timeZone, year, month, day: 15, hour: 12 }).offsetNanoseconds /
    NS_PER_MINUTE;
  return Math.min(at(1), at(7));
}

/** Next scheduled offset change after `instantMs`, or `null` if there is none. */
export function nextTransition(timeZone: string, instantMs: number): ZoneTransition | null {
  const now = zoned(timeZone, instantMs);
  const next = now.getTimeZoneTransition('next');
  if (!next) return null;
  const transitionMs = next.epochMilliseconds;
  return {
    instantMs: transitionMs,
    offsetBeforeMinutes: offsetMinutesAt(timeZone, transitionMs - 1),
    offsetAfterMinutes: next.offsetNanoseconds / NS_PER_MINUTE,
  };
}

/** Everything the interface needs to describe a zone at one instant. */
export function zoneSnapshot(timeZone: string, instantMs: number): ZoneSnapshot {
  const z = zoned(timeZone, instantMs);
  const offsetMinutes = z.offsetNanoseconds / NS_PER_MINUTE;
  const standard = standardOffsetMinutes(timeZone, instantMs);
  return {
    timeZone,
    instantMs,
    offsetMinutes,
    standardOffsetMinutes: standard,
    isDaylightSaving: offsetMinutes > standard,
    local: {
      year: z.year,
      month: z.month,
      day: z.day,
      hour: z.hour,
      minute: z.minute,
      second: z.second,
      dayOfWeek: z.dayOfWeek,
    },
    nextTransition: nextTransition(timeZone, instantMs),
  };
}

/** How many minutes `to` is ahead of `from` at a given instant. */
export function offsetDifferenceMinutes(from: string, to: string, instantMs: number): number {
  return offsetMinutesAt(to, instantMs) - offsetMinutesAt(from, instantMs);
}

/**
 * Calendar-day difference between two zones at an instant: 1 when it is already
 * "tomorrow" in `to`, −1 when it is still "yesterday", 0 otherwise.
 */
export function calendarDayDifference(from: string, to: string, instantMs: number): number {
  const a = zoned(from, instantMs).toPlainDate();
  const b = zoned(to, instantMs).toPlainDate();
  return getTemporal().PlainDate.compare(b, a);
}

/**
 * Human-readable UTC offset: "UTC", "UTC+5:30", "UTC−3".
 * Uses the typographic minus sign (U+2212).
 */
export function formatUtcOffset(offsetMinutes: number): string {
  if (offsetMinutes === 0) return 'UTC';
  const sign = offsetMinutes > 0 ? '+' : '\u2212';
  const abs = Math.abs(offsetMinutes);
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  return `UTC${sign}${hours}${minutes ? `:${String(minutes).padStart(2, '0')}` : ''}`;
}

/** The local calendar day containing `instantMs` in a zone, as [start, end) instants. */
export function localDayBounds(
  timeZone: string,
  instantMs: number,
): { startMs: number; endMs: number } {
  const start = zoned(timeZone, instantMs).startOfDay();
  const end = start.add({ days: 1 }).startOfDay();
  return { startMs: start.epochMilliseconds, endMs: end.epochMilliseconds };
}
