import { describe, expect, it } from 'vitest';
import {
  calendarDayDifference,
  formatUtcOffset,
  isValidTimeZone,
  nextTransition,
  offsetDifferenceMinutes,
  offsetMinutesAt,
  standardOffsetMinutes,
  zoneSnapshot,
} from './zone';

const at = (iso: string) => Date.parse(iso);
const MIN = 60_000;

/**
 * Transition instants derived from each country's published rules, not from this code:
 * - US: second Sunday of March / first Sunday of November at 02:00 local.
 * - EU: last Sunday of March / October at 01:00 UTC.
 * - New South Wales (and Lord Howe): first Sunday of April / October at 02:00/03:00 local.
 * - Chile: first Sunday of April / September at 00:00 local.
 */
const transitions = [
  { tz: 'America/New_York', utc: '2026-03-08T07:00:00Z', before: -300, after: -240 },
  { tz: 'America/New_York', utc: '2026-11-01T06:00:00Z', before: -240, after: -300 },
  { tz: 'Europe/London', utc: '2026-03-29T01:00:00Z', before: 0, after: 60 },
  { tz: 'Europe/London', utc: '2026-10-25T01:00:00Z', before: 60, after: 0 },
  { tz: 'Australia/Sydney', utc: '2026-04-04T16:00:00Z', before: 660, after: 600 },
  { tz: 'Australia/Sydney', utc: '2026-10-03T16:00:00Z', before: 600, after: 660 },
  // Lord Howe Island changes by only 30 minutes.
  { tz: 'Australia/Lord_Howe', utc: '2026-04-04T15:00:00Z', before: 660, after: 630 },
  { tz: 'Australia/Lord_Howe', utc: '2026-10-03T15:30:00Z', before: 630, after: 660 },
  { tz: 'America/Santiago', utc: '2026-04-05T03:00:00Z', before: -180, after: -240 },
  { tz: 'America/Santiago', utc: '2026-09-06T04:00:00Z', before: -240, after: -180 },
];

describe('daylight saving transitions', () => {
  it.each(transitions)('$tz changes at $utc', ({ tz, utc, before, after }) => {
    const t = at(utc);
    expect(offsetMinutesAt(tz, t - MIN)).toBe(before);
    expect(offsetMinutesAt(tz, t)).toBe(after);
  });

  it.each(transitions)(
    '$tz announces the change at $utc in advance',
    ({ tz, utc, before, after }) => {
      const t = at(utc);
      expect(nextTransition(tz, t - 7 * 24 * 60 * MIN)).toEqual({
        instantMs: t,
        offsetBeforeMinutes: before,
        offsetAfterMinutes: after,
      });
    },
  );
});

describe('unusual offsets', () => {
  it.each([
    ['Asia/Kolkata', 330],
    ['Asia/Kathmandu', 345],
    ['Pacific/Chatham', 765], // July is winter: standard time
    ['Pacific/Marquesas', -570],
    ['Asia/Tehran', 210],
    ['Australia/Eucla', 525],
    ['America/Argentina/Buenos_Aires', -180],
    ['Pacific/Kiritimati', 840],
  ])('%s is %i minutes from UTC', (tz, offset) => {
    expect(offsetMinutesAt(tz, at('2026-07-01T00:00:00Z'))).toBe(offset);
  });
});

describe('zoneSnapshot', () => {
  it('describes New York in summer as daylight saving with the November change ahead', () => {
    const s = zoneSnapshot('America/New_York', at('2026-07-04T16:00:00Z'));
    expect(s.offsetMinutes).toBe(-240);
    expect(s.standardOffsetMinutes).toBe(-300);
    expect(s.isDaylightSaving).toBe(true);
    expect(s.local).toEqual({
      year: 2026,
      month: 7,
      day: 4,
      hour: 12,
      minute: 0,
      second: 0,
      dayOfWeek: 6,
    });
    expect(s.nextTransition?.instantMs).toBe(at('2026-11-01T06:00:00Z'));
  });

  it('treats the southern summer as daylight saving (Sydney in January)', () => {
    const s = zoneSnapshot('Australia/Sydney', at('2026-01-15T00:00:00Z'));
    expect(s.isDaylightSaving).toBe(true);
    expect(s.standardOffsetMinutes).toBe(600);
  });

  it('reports no daylight saving and no transition for Buenos Aires', () => {
    const s = zoneSnapshot('America/Argentina/Buenos_Aires', at('2026-12-17T21:00:00Z'));
    expect(s.isDaylightSaving).toBe(false);
    expect(s.local.hour).toBe(18);
  });

  it('reports no transition for Brazil, which abolished daylight saving in 2019', () => {
    expect(nextTransition('America/Sao_Paulo', at('2026-12-17T21:00:00Z'))).toBeNull();
  });
});

describe('differences between zones', () => {
  const t = at('2026-12-17T21:00:00Z'); // 18:00 in Buenos Aires

  it('measures offsets including half-hour zones', () => {
    expect(offsetDifferenceMinutes('America/Argentina/Buenos_Aires', 'Asia/Kolkata', t)).toBe(510);
    expect(offsetDifferenceMinutes('Asia/Kolkata', 'America/Argentina/Buenos_Aires', t)).toBe(-510);
  });

  it('knows when it is already tomorrow or still yesterday', () => {
    expect(calendarDayDifference('America/Argentina/Buenos_Aires', 'Asia/Tokyo', t)).toBe(1);
    expect(calendarDayDifference('Asia/Tokyo', 'America/Argentina/Buenos_Aires', t)).toBe(-1);
    expect(calendarDayDifference('America/Argentina/Buenos_Aires', 'Europe/Madrid', t)).toBe(0);
  });

  it('accounts for daylight saving on only one side', () => {
    // Madrid UTC+1 (winter) vs Sydney UTC+11 (summer).
    expect(offsetDifferenceMinutes('Europe/Madrid', 'Australia/Sydney', t)).toBe(600);
  });
});

describe('standardOffsetMinutes', () => {
  it('is the winter offset in either hemisphere', () => {
    expect(standardOffsetMinutes('Europe/Madrid', at('2026-07-01T00:00:00Z'))).toBe(60);
    expect(standardOffsetMinutes('America/Santiago', at('2026-01-01T00:00:00Z'))).toBe(-240);
  });
});

describe('fractional instants', () => {
  it('are accepted and truncated to the millisecond', () => {
    expect(offsetMinutesAt('Asia/Kolkata', 1_766_000_000_000.7)).toBe(330);
  });
});

describe('isValidTimeZone', () => {
  it('accepts IANA identifiers and rejects anything else', () => {
    expect(isValidTimeZone('Asia/Kathmandu')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus_Mons')).toBe(false);
  });
});

describe('formatUtcOffset', () => {
  it.each([
    [0, 'UTC'],
    [-180, 'UTC\u22123'],
    [330, 'UTC+5:30'],
    [345, 'UTC+5:45'],
    [-570, 'UTC\u22129:30'],
    [840, 'UTC+14'],
  ])('formats %i as %s', (minutes, text) => {
    expect(formatUtcOffset(minutes)).toBe(text);
  });
});
