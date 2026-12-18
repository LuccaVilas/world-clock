# 0006. Temporal for zone arithmetic, polyfill loaded on demand

- Status: accepted
- Date: 2026-12-17

## Context

`Date` cannot answer "what is the offset of Asia/Kathmandu at this instant" or "when is the next
transition" without hand-written parsing of `Intl` output. `Temporal` answers both natively and
is shipping in current engines, but not all of them.

## Decision

`packages/core` uses the global `Temporal` and never bundles a polyfill. The web app imports
`temporal-polyfill/global` dynamically only when `Temporal` is missing, so it is a separate chunk
(about 19 kB gzipped) that modern browsers never download. Tests load the same polyfill as a
setup file.

## Consequences

- Correct offsets, DST state and next transitions with no custom parsing.
- `isDaylightSaving` is derived (offset above the smaller of January and July offsets) because
  IANA does not expose a DST flag through `Temporal`.
