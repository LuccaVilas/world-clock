# 0007. Geography at runtime: full zones, groups, ID raster and a worker

- Status: accepted
- Date: 2026-12-18
- Refines: [0005](0005-time-zone-data-sources.md)

## Context

ADR 0005 chose timezone-boundary-builder's `timezones-now` (with oceans). That release merges
every zone that keeps the same clock from now on into one polygon named after a representative
(Buenos Aires is inside "America/Sao_Paulo"). Good for drawing where the clock changes, wrong
for telling someone which IANA zone they clicked. Highlighting a selection also needs filled
areas on a sphere, and ocean zones are long 15° bands that triangulate badly.

## Decision

- Ship the **full** `timezones-with-oceans` dataset (444 IANA zones) and tag each zone with the
  `timezones-now` group it overlaps most (`mapshaper -join largest-overlap`). Picking names the
  real zone; drawing and highlighting use the group, so lines appear only where clocks differ.
- Simplify in **planar degrees** (0.01°, about 1.1 km at the equator). A metric tolerance
  removed the narrow polar wedges of the ±12 h sea zones.
- Ship TopoJSON (shared arcs, quantised): 563 kB + 291 kB gzipped for zones and countries.
- Highlight with an **ID raster** (`regions.png`, 4096×2048, R = zone group, G = country,
  rasterised without anti-aliasing) and two 256×1 lookup textures. The shader filters the
  per-texel strengths bilinearly so edges are soft; the vector lines draw the exact border.
- Point location, neighbours and border meshes live in `packages/core` (pure, tested against the
  shipped files) and run in a **Web Worker** behind Comlink.
- Camera flights are an **XState** machine (`free` ⇄ `flying`; user input cancels), with the
  pose computed by a pure function that is unit-tested.
- Natural Earth 1:50m only, for now. 1:10m would be 1 MB gzipped; clicks within 20 km of a
  generalised coast snap to that country and the card says so.

## Dependencies added

| Package         | Where      | Why                                                        |
| --------------- | ---------- | ---------------------------------------------------------- |
| mapshaper       | data (dev) | Topology-preserving simplification, joins, TopoJSON output |
| topojson-client | core       | Decode TopoJSON, borders mesh, polygon adjacency (4 kB)    |
| flatbush        | core       | Static R-tree for point-in-polygon candidates (3 kB)       |
| comlink         | web        | Typed RPC to the geography worker (1 kB)                   |
| xstate          | web        | Explicit camera states, ready for time-travel modes in M5  |

## Consequences

- One click resolves the zone and country in well under a millisecond after the worker loads.
- `regions.png` costs 32 MB of GPU memory as RGBA; acceptable on the target devices, revisit
  with adaptive quality in milestone 5.
- Derived time-zone files are under ODbL 1.0 (share-alike), as noted in ATTRIBUTIONS.md.
