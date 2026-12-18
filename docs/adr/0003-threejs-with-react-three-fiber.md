# 0003. Three.js with React Three Fiber, custom GLSL on WebGL2

- Status: accepted
- Date: 2026-12-17

## Context

Candidates were Three.js, CesiumJS and Babylon.js. Cesium solves globe rendering end to end but is
heavy and hides the problems this project means to solve.

## Decision

Three.js through React Three Fiber, with hand-written GLSL shaders for day/night, twilight,
atmosphere and the cloud transition, targeting WebGL2 for the widest support.

## Consequences

- Full control over projection, lighting and picking.
- We own correctness of the globe maths, covered by tests in the core.
- WebGPU can be adopted later without changing the core.
