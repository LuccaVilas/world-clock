-- Cities for search (GeoNames cities15000). Filled by seed/places.sql, see `pnpm db:setup`.
CREATE TABLE IF NOT EXISTS places (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL,
  admin1 TEXT,
  lat REAL NOT NULL,
  lon REAL NOT NULL,
  population INTEGER NOT NULL,
  time_zone TEXT NOT NULL
);

-- One row per distinct normalised name; prefix search is a range scan on this index.
CREATE TABLE IF NOT EXISTS place_names (
  key TEXT NOT NULL,
  place_id INTEGER NOT NULL REFERENCES places (id)
);
CREATE INDEX IF NOT EXISTS place_names_key ON place_names (key, place_id);
