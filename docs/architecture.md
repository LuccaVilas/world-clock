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

## Scene frame

The scene is a celestial frame (equator of date): +X points to the vernal equinox, +Y to the
celestial north pole. The Sun, the Moon and 5,044 stars are placed by their real right ascension
and declination; the Earth mesh turns inside that frame by Greenwich apparent sidereal time. Unit
tests check that the subsolar point faces the Sun exactly and that the Earth completes one
rotation against the stars per sidereal day.

Distances to the Sun (40 Earth radii) and Moon (4) are compressed so both can be on screen;
directions are exact and the interface says so.

## Rendering budget

The canvas renders on demand: once per second while idle (the Earth turns 0.004° per second)
and at full rate during interaction. Paused tabs resume correct on their first frame because
the scene derives from absolute time. Textures load small first (1024 px) and sharpen to
4096 px. The 3D scene is code-split from the interface, and three.js, React and
astronomy-engine sit in separate long-lived chunks.

## Camera

Orbit, zoom and inertia (OrbitControls, no panning). The camera is either fixed in space —
watch the planet turn — or anchored to the Earth. The opening view stays near the user's region
and frames the real Sun and Moon when the geometry of the moment allows it. A click on the globe
starts a flight: an XState machine (`free` ⇄ `flying`) owns the camera, grabbing the globe
cancels the flight, and the target turns with the Earth so the camera lands on the place. While
the camera moves through the band just above the surface, a full-screen cloud veil swells and
fades; there are no clouds otherwise, and none at all with reduced motion.

## Heavy computation

Point-in-polygon picking and geodesic distances run in a Web Worker behind a typed Comlink
interface, keeping the render loop free.

See [adr/](adr) for the reasoning behind each decision.
