import { describe, expect, it } from 'vitest';
import { pickZoneCity } from './resolveHome';

const city = (name: string, timeZone: string) => ({
  id: name.length,
  name,
  country: 'XX',
  admin1: null,
  lat: 0,
  lon: 0,
  population: 1,
  timeZone,
});

const JUNE_2026 = Date.UTC(2026, 5, 1);

describe('pickZoneCity', () => {
  it('prefers the city in exactly the same zone', () => {
    const picked = pickZoneCity(
      'America/Argentina/Cordoba',
      [city('Córdoba', 'Europe/Madrid'), city('Córdoba', 'America/Argentina/Cordoba')],
      JUNE_2026,
    );
    expect(picked?.timeZone).toBe('America/Argentina/Cordoba');
  });

  it('accepts a legacy zone name when the clock is the same', () => {
    const picked = pickZoneCity('Asia/Calcutta', [city('Kolkata', 'Asia/Kolkata')], JUNE_2026);
    expect(picked?.name).toBe('Kolkata');
  });

  it('rejects a namesake with a different clock', () => {
    expect(
      pickZoneCity('America/Argentina/Cordoba', [city('Córdoba', 'Europe/Madrid')], JUNE_2026),
    ).toBeNull();
  });

  it('ignores candidates with an unknown zone', () => {
    expect(pickZoneCity('Europe/Paris', [city('Paris', 'Not/AZone')], JUNE_2026)).toBeNull();
  });

  it('matches the legacy name Chrome reports to the canonical zone', () => {
    const picked = pickZoneCity(
      'America/Cordoba',
      [city('Córdoba', 'Europe/Madrid'), city('Córdoba', 'America/Argentina/Cordoba')],
      JUNE_2026,
    );
    expect(picked?.timeZone).toBe('America/Argentina/Cordoba');
  });
});
