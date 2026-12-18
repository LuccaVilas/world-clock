# 0001. Monorepo with a framework-free domain core

- Status: accepted
- Date: 2026-12-17

## Context

Time-zone arithmetic, astronomy and geodesy are the parts of World Clock that must be correct.
They are needed in the 3D scene, in a Web Worker and in the API.

## Decision

Use a pnpm workspace with `packages/core` holding all domain logic as pure TypeScript. Lint rules
forbid importing React, Three.js or Hono, and forbid browser globals, inside `packages/core`.

## Consequences

- The core is tested in isolation, fast, with high coverage and no rendering harness.
- The same code runs in the browser, the Worker and the edge runtime.
- One extra package boundary to maintain.
