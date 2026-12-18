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
      if (!res.ok) continue;
      const body: unknown = await res.json();
      if (isTimeResponse(body)) {
        collected.push({ sentAtMs, serverTimeMs: body.serverTimeMs, receivedAtMs });
      }
    } catch {
      // Network errors and timeouts are expected offline; the next sample may succeed.
    }
  }
  if (collected.length === 0) {
    return { clock: createSystemClock(0, now), offsetMs: 0, source: 'host' };
  }
  const offsetMs = bestClockOffset(collected);
  return { clock: createSystemClock(offsetMs, now), offsetMs, source: 'server' };
}
