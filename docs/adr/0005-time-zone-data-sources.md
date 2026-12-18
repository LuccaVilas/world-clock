# 0005. Real time-zone boundaries, never political borders

- Status: accepted
- Date: 2026-12-17

## Context

Political borders and time-zone boundaries differ (e.g. countries with several zones, zones that
cross borders, maritime zones). Simplified "nominal" zone maps are not accurate.

## Decision

Zone polygons come from timezone-boundary-builder (`timezones-now`, with oceans). Rules come from
the IANA tzdb through `Intl`/`Temporal`. Borders come from Natural Earth and are a separate layer.

## Consequences

- Correct picking near boundaries and inside multi-zone countries.
- Large source files require a simplification pipeline with levels of detail.
- tzdb updates must be tracked; see `docs/data-sources.md`.
