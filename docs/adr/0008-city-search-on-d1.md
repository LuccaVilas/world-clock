# 0008. City search: GeoNames in D1, countries and zones in the worker

- Status: accepted
- Date: 2026-12-18

## Context

The side search bar must find cities, countries and time zones, ignoring accents and case
("cordoba" finds Córdoba), in Spanish and English ("Londres", "Nueva York"). GeoNames
`cities15000` has 34 296 places and about 200 000 Latin-script names once alternate names are
included: 7.5 MB of SQL, far too much to ship to every browser. Countries (242) and IANA zones
(444) are already loaded on the client for the map.

## Decision

- **Cities live in Cloudflare D1** (SQLite at the edge, free tier), in two tables: `places`
  and `place_names(key, place_id)`, where `key` is the name normalised by
  `normalizeName` from `packages/core` (NFKD, combining marks removed, lower case, punctuation
  to spaces). The same function normalises the query, so indexing and searching cannot drift.
- **Prefix search on an index** (`key >= ?1 AND key < ?1 || '\uffff'`), exact matches first,
  then by population. No full-text extension needed, and it stays a single index range scan.
- **Only Latin-script alternate names** are indexed: they cover Spanish and English exonyms
  without tripling the table with every script.
- **The API is described with OpenAPI 3.1** (`@hono/zod-openapi`), served at
  `/v1/openapi.json`; queries are validated with zod (1–80 characters, limit 1–20).
  Results are cacheable for an hour; time is never cached.
- **Countries and zones are searched locally** in the geography worker, from the data already
  loaded for the map. Search keeps working for them when the API is down, and the UI says
  plainly that city search is unavailable instead of showing "no results".
- **Choosing a country or zone flies to a point inside it** (a coarse pole of inaccessibility of
  its largest part), not to its bounding-box centre, which can fall in the sea (Chile) or in a
  neighbour.
- The GeoNames dump changes daily, so it is the one source **not pinned by hash**; the seed is
  generated locally by `pnpm db:setup` and not committed.

## Consequences

- Local development needs one extra step (`pnpm db:setup`); without it, `/v1/search` answers
  503 and the UI degrades as described.
- Deployment needs a D1 database id in `wrangler.toml` and the seed applied remotely.
- The place shown for a city uses the zone found on the map at its coordinates, so the panel
  always agrees with the highlighted zone; GeoNames' own zone is used only to show the time in
  the result list and to resolve the welcome card's city.
