// Test helper: node:sqlite behind the D1-shaped interface, with the real migration applied.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { SqlDatabase } from './search';

export function createTestDb(seedSql = ''): SqlDatabase {
  const db = new DatabaseSync(':memory:');
  db.exec(
    readFileSync(path.resolve(import.meta.dirname, '../../migrations/0001_places.sql'), 'utf8'),
  );
  if (seedSql) db.exec(seedSql);
  return {
    prepare(sql) {
      const statement = db.prepare(sql);
      return {
        bind: (...values) => ({
          all: () => Promise.resolve({ results: statement.all(...(values as SQLInputValue[])) }),
        }),
      };
    },
  };
}

export const SEED = `
INSERT INTO places VALUES
  (3435910, 'Buenos Aires', 'AR', 'Buenos Aires F.D.', -34.61315, -58.37723, 13076300, 'America/Argentina/Buenos_Aires'),
  (5128581, 'New York City', 'US', 'New York', 40.71427, -74.00597, 8804190, 'America/New_York'),
  (2643743, 'London', 'GB', 'England', 51.50853, -0.12574, 8961989, 'Europe/London'),
  (6058560, 'London', 'CA', 'Ontario', 42.98339, -81.23304, 422324, 'America/Toronto'),
  (3448439, 'São Paulo', 'BR', 'São Paulo', -23.5475, -46.63611, 10021295, 'America/Sao_Paulo');
INSERT INTO place_names VALUES
  ('buenos aires', 3435910), ('new york city', 5128581), ('new york', 5128581),
  ('nueva york', 5128581), ('london', 2643743), ('londres', 2643743), ('london', 6058560),
  ('sao paulo', 3448439);
`;
