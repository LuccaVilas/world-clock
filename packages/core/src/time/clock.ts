/**
 * Time source abstraction.
 *
 * Every piece of state in the application is derived from a single absolute
 * instant (milliseconds since the Unix epoch, UTC). Nothing ever accumulates
 * frame deltas, so a throttled background tab or a 24-hour session can never
 * drift: the next read simply returns the correct instant.
 */
export interface Clock {
  /** Current instant in epoch milliseconds (UTC). */
  now(): number;
}

/**
 * Reads the host clock, corrected by a known offset to an authoritative source.
 * Always returns whole milliseconds: offsets are estimated from midpoints and can be fractional.
 */
export function createSystemClock(offsetMs = 0, read: () => number = Date.now): Clock {
  return { now: () => Math.round(read() + offsetMs) };
}

/** A clock frozen at a given instant. Intended for tests and deterministic rendering. */
export function createFixedClock(instantMs: number): Clock {
  return { now: () => instantMs };
}

export interface ClockSample {
  /** Host clock when the request was sent. */
  sentAtMs: number;
  /** Authoritative server time contained in the response. */
  serverTimeMs: number;
  /** Host clock when the response arrived. */
  receivedAtMs: number;
}

/**
 * Estimates how far the host clock is from the server clock using the
 * NTP-style midpoint assumption (symmetric network latency).
 *
 * Returns the offset to add to the host clock, in milliseconds.
 */
export function estimateClockOffset(sample: ClockSample): number {
  const { sentAtMs, serverTimeMs, receivedAtMs } = sample;
  if (receivedAtMs < sentAtMs) {
    throw new RangeError('receivedAtMs must not be earlier than sentAtMs');
  }
  const midpoint = sentAtMs + (receivedAtMs - sentAtMs) / 2;
  return serverTimeMs - midpoint;
}

/**
 * Picks the most trustworthy offset from several samples: the one with the
 * shortest round trip, since its midpoint assumption has the smallest error bound.
 */
export function bestClockOffset(samples: readonly ClockSample[]): number {
  let best: ClockSample | undefined;
  for (const sample of samples) {
    if (!best || roundTrip(sample) < roundTrip(best)) best = sample;
  }
  if (!best) throw new RangeError('at least one sample is required');
  return estimateClockOffset(best);
}

function roundTrip(sample: ClockSample): number {
  return sample.receivedAtMs - sample.sentAtMs;
}
