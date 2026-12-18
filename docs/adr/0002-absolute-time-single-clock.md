# 0002. One injectable clock, absolute time only

- Status: accepted
- Date: 2026-12-17

## Context

Browsers throttle or pause `requestAnimationFrame` in background tabs, and host clocks are often
minutes off. Accumulating frame deltas drifts; trusting the host clock is wrong.

## Decision

A single `Clock` interface (`now(): number`, epoch ms UTC) is the only time source. The system
implementation adds an offset measured against `GET /v1/time` using the NTP midpoint method,
choosing the sample with the shortest round trip. All visual state is a pure function of the
instant.

## Consequences

- A 24-hour session or a tab resumed after hours is correct on its first frame.
- Tests and the time-travel feature swap in their own clock.
- If the API is unreachable the app falls back to the host clock and says so.
