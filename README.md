# World Clock

> Explore the world's time zones on a 3D Earth lit by the real Sun and Moon.

[Leer en español](README.es.md)

World Clock is an interactive globe where every pixel of daylight, every time-zone boundary and
every clock is derived from real data and the current instant. Leave it open for 24 hours and you
will watch the Earth complete a rotation and the terminator sweep across the continents, exactly
as it happens.

> **Status:** active development (milestone 4 of 5). See the [roadmap](#roadmap).

## Highlights

- **Real astronomy.** Earth rotation from sidereal time, the subsolar point from solar ephemerides
  and the Moon computed independently. Tested against the worked examples in Meeus and against
  astronomy-engine.
- **Real time-zone boundaries.** Time zones are drawn from OpenStreetMap-derived boundaries, never
  confused with political borders.
- **Corrected clock.** The host clock is corrected against an authoritative server, and every
  frame is derived from an absolute instant, so background tabs and long sessions never drift.
- **Search everything.** 34 000 cities (GeoNames), every country and every IANA zone, ignoring
  accents, in Spanish and English, fully usable from the keyboard (`/` to focus).
- **A panel for every place.** Local time, zone and DST, next clock change, sunrise and sunset,
  solar time, distance from you and to the nearest zone boundary, shareable links.
- **A framework-free core.** Time, astronomy and geodesy live in a pure TypeScript package with
  no React, Three.js or DOM dependency, tested in isolation.

## Architecture

```text
apps/web        React + Three.js client (scene, UI, simulation clock, Web Worker)
apps/api        Hono API on Cloudflare Workers (authoritative time, city search on D1)
packages/core   Pure domain logic: time zones, astronomy, geodesy
packages/data   Reproducible data pipeline (download → simplify → pack)
docs/           Architecture notes and Architecture Decision Records
```

Read more in [docs/architecture.md](docs/architecture.md) and the [ADRs](docs/adr).

## Getting started

Requirements: Node.js 22 (22.19 or later) or 24 LTS, and pnpm 10.28 (`npm install -g pnpm@10.28.0` or `corepack enable`). Do not use `npx pnpm`: it fetches the newest pnpm, not the pinned one.

```bash
pnpm install
pnpm db:setup   # once: download GeoNames cities and load them into the local database
pnpm dev        # web app on http://localhost:5173 and API on :8787, together
pnpm dev:web    # web app only (the clock falls back to the device time)
```

`pnpm db:setup` needs internet access to `download.geonames.org` and no Cloudflare account (the
database is a local SQLite file under `apps/api/.wrangler`). Without it the app still works, but
city search reports that it is unavailable; countries and time zones are still searchable.

| Command           | What it does                                   |
| ----------------- | ---------------------------------------------- |
| `pnpm check`      | Format check, lint, type check and all tests   |
| `pnpm test`       | Unit and component tests in every package      |
| `pnpm build`      | Production build                               |
| `pnpm data:build` | Regenerate geographic data from pinned sources |
| `pnpm db:setup`   | Build and load the local city search database  |

## Roadmap

- [x] **M0, foundations:** monorepo, strict tooling, CI, docs
- [x] **M1, time and astronomy core:** clock sync, offsets and DST, Sun, Moon, twilight
- [x] **M2, living globe:** 3D scene, day/night shader, real star field, camera state machine
- [x] **M3, geography:** data pipeline, borders and time zones, picking, camera flights, cloud
      zoom transition. _Still pending:_ NASA imagery and JPL fixtures fetched in CI, scheduled
      tzdb update workflow, 1:10m borders for close zoom.
- [x] **M4, information and search:** place panel, Sun and Moon flights, shareable links,
      Spanish and English, city search API (D1, OpenAPI), search bar, welcome card
- [ ] **M5, time travel and polish:** timeline, place comparison, PWA, accessibility, performance

## Data and attributions

All data is free and credited in [ATTRIBUTIONS.md](ATTRIBUTIONS.md). Sources are pinned and
documented in [docs/data-sources.md](docs/data-sources.md).

## License

Code: [MIT](LICENSE). Data keeps its original licenses (see attributions).
