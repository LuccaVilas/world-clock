/** Julian Day of the Unix epoch (1970-01-01T00:00:00Z). */
const JD_UNIX_EPOCH = 2440587.5;
/** Julian Day of J2000.0 (2000-01-01T12:00:00 TT). */
export const JD_J2000 = 2451545.0;
const MS_PER_DAY = 86_400_000;

/**
 * ΔT = TT − UT1, in seconds.
 *
 * Measured value for the 2020s is about 69 s and changes by well under a second per year.
 * The effect of a 1 s error on the Sun's position is 0.00001°, far below anything visible,
 * so a constant is used instead of a polynomial that would need its own maintenance.
 */
export const DELTA_T_SECONDS = 69;

/** Julian Day (UT) for an instant in epoch milliseconds. */
export function julianDay(instantMs: number): number {
  return instantMs / MS_PER_DAY + JD_UNIX_EPOCH;
}

/** Julian centuries of Terrestrial Time since J2000.0, as used by ephemeris formulas. */
export function julianCenturiesTT(instantMs: number): number {
  const jde = julianDay(instantMs) + DELTA_T_SECONDS / 86_400;
  return (jde - JD_J2000) / 36_525;
}
