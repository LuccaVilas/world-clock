import {
  type Clock,
  type ClockSample,
  bestClockOffset,
  createSystemClock,
} from '@world-clock/core';

export interface ClockSyncResult {
  clock: Clock;
  /** Correction applied to the host clock, in milliseconds. */
  offsetMs: number;
  /** `server` when synchronised, `host` when the API could not be reached. */
  source: 'server' | 'host';
}

export interface ClockSyncOptions {
  endpoint: string;
  samples?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

interface TimeResponse {
  serverTimeMs: number;
}

function isTimeResponse(value: unknown): value is TimeResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { serverTimeMs?: unknown }).serverTimeMs === 'number' &&
    Number.isFinite((value as TimeResponse).serverTimeMs)
  );
}

/**
 * Measures the host clock's error against the API with several round trips and keeps
 * the tightest one. Falls back to the host clock, flagged as such, if the API fails.
 * A first request that fails means the API is not there: stop instead of retrying, so an
 * offline page makes one failed request, not one per sample.
 */
export async function synchroniseClock({
  endpoint,
  samples = 4,
  timeoutMs = 3000,
  fetchImpl = fetch,
  now = Date.now,
}: ClockSyncOptions): Promise<ClockSyncResult> {
  const collected: ClockSample[] = [];
  for (let i = 0; i < samples; i++) {
    try {
      const sentAtMs = now();
      const res = await fetchImpl(endpoint, {
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMs),
      });
      const receivedAtMs = now();
      const body: unknown = res.ok ? await res.json() : null;
      if (isTimeResponse(body)) {
        collected.push({ sentAtMs, serverTimeMs: body.serverTimeMs, receivedAtMs });
      } else if (collected.length === 0) {
        break;
      }
    } catch {
      // Unreachable, timed out or not JSON. Give up if nothing has worked yet.
      if (collected.length === 0) break;
    }
  }
  if (collected.length === 0) {
    return { clock: createSystemClock(0, now), offsetMs: 0, source: 'host' };
  }
  const offsetMs = bestClockOffset(collected);
  return { clock: createSystemClock(offsetMs, now), offsetMs, source: 'server' };
}

let shared: Promise<ClockSyncResult> | null = null;

/** One synchronisation per page load, however many times a component asks for it. */
export function synchroniseClockOnce(options: ClockSyncOptions): Promise<ClockSyncResult> {
  shared ??= synchroniseClock(options);
  return shared;
}
