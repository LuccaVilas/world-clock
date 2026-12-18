# Architecture

World Clock has three layers with one-way dependencies:

1. **What you see** — `apps/web`: React UI, Three.js scene, simulation clock, Web Worker.
2. **What is computed** — `packages/core`: time zones, astronomy and geodesy. No React, Three.js
   or DOM. Enforced by lint rules (`no-restricted-imports`, `no-restricted-globals`).
3. **What is served** — `apps/api` (Hono on Cloudflare Workers), Cloudflare D1, and static assets
   produced by `packages/data`.

## The single source of time

The simulation clock is the only time source in the client. It reads the host clock corrected by
an offset measured against `GET /v1/time` (NTP-style midpoint, shortest round trip wins). Every
frame derives its state from that absolute instant — Earth rotation, Sun and Moon positions, panel
clocks — instead of accumulating frame deltas. This is what makes a throttled background tab or a
24-hour session correct by construction.

The clock is injectable: tests and the time-travel timeline supply their own instant.

## Camera

Camera behaviour is a state machine (free, flying, anchored, cloud transition) so that concurrent
animations cannot fight each other.

## Heavy computation

Point-in-polygon picking and geodesic distances run in a Web Worker behind a typed Comlink
interface, keeping the render loop free.

See [adr/](adr) for the reasoning behind each decision.
