# Data sources

Every dataset is downloaded by `packages/data`, verified against a pinned hash and processed
reproducibly: the same `sources.json` always produces byte-identical output.

| Dataset                         | Variant                                                    | Used for                                     |
| ------------------------------- | ---------------------------------------------------------- | -------------------------------------------- |
| timezone-boundary-builder       | `timezones-now` with oceans                                | Zone polygons, picking, distance to boundary |
| IANA tzdb                       | Browser `Intl` data; reference version reported by the API | Offsets, DST, next transition                |
| Natural Earth                   | Admin 0 at 1:110m, 1:50m, 1:10m                            | Country borders by zoom level                |
| GeoNames                        | `cities15000`                                              | Search and labels                            |
| NASA Blue Marble / Black Marble | Monthly composite / night lights                           | Day surface and city lights                  |
| Yale Bright Star Catalogue      | BSC5                                                       | Star field                                   |
| JPL Horizons                    | Ephemerides 2020–2030                                      | Test fixtures only                           |

## Keeping time-zone data current

IANA publishes several tzdb releases per year. A scheduled workflow compares the published
versions of tzdb and of the boundaries with the pipeline manifest and opens a pull request with
regenerated data when they change.

## Disputed territories

Borders follow Natural Earth's _de facto_ convention. This is a cartographic choice, not a
political statement.
