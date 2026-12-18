# Data sources

Every dataset is downloaded by `packages/data`, verified against a pinned hash and processed
reproducibly: the same `sources.json` always produces byte-identical output.

| Dataset                         | Variant                                                    | Used for                                     |
| ------------------------------- | ---------------------------------------------------------- | -------------------------------------------- |
| timezone-boundary-builder 2026f | `timezones-with-oceans` + `timezones-now` (groups)         | Zone polygons, picking, distance to boundary |
| IANA tzdb                       | Browser `Intl` data; reference version reported by the API | Offsets, DST, next transition                |
| Natural Earth 5.1.2             | Admin 0 at 1:50m (1:10m planned for close zoom)            | Country borders and names (es, en)           |
| GeoNames                        | `cities15000`                                              | Search and labels                            |
| NASA Blue Marble / Black Marble | Monthly composite / night lights                           | Day surface and city lights                  |
| Yale Bright Star Catalogue      | BSC5                                                       | Star field                                   |
| JPL Horizons                    | Ephemerides 2020–2030                                      | Test fixtures only                           |

## Current pipeline outputs (milestone 3)

`pnpm data:build` downloads each source listed in `packages/data/sources.json`, checks its
SHA-256, and writes:

| Output                                                              | Size           |
| ------------------------------------------------------------------- | -------------- |
| `textures/earth-day-{1024,4096}.webp`                               | 68 kB / 703 kB |
| `textures/earth-lights-{1024,4096}.webp` (city lights, one channel) | 12 kB / 141 kB |
| `textures/earth-water-2048.webp` (ocean mask for sun glint)         | 126 kB         |
| `textures/moon-1024.webp`                                           | 237 kB         |
| `data/stars.bin` (RA, Dec, magnitude, B−V as float32)               | 81 kB          |
| `data/timezones.topo.json` (444 zones with their clock group)       | 563 kB gzipped |
| `data/countries.topo.json` (242 countries, names in es and en)      | 291 kB gzipped |
| `data/regions.png` (ID map: R = zone group, G = country)            | 195 kB         |

Earth and Moon textures are still interim stand-ins from npm and GitHub, because the development
environment cannot reach NASA servers. Moving that download to CI is pending (see the roadmap).

Zones are simplified to 0.01° in planar degrees; see [ADR 0007](adr/0007-geography-at-runtime.md)
for why the full zone set, the groups and the ID raster are shipped.

## Keeping time-zone data current

IANA publishes several tzdb releases per year. _Planned:_ a scheduled workflow compares the published
versions of tzdb and of the boundaries with the pipeline manifest and opens a pull request with
regenerated data when they change.

## Disputed territories

Borders follow Natural Earth's _de facto_ convention. This is a cartographic choice, not a
political statement.
