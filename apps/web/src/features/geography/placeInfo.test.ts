import { describe, expect, it } from 'vitest';
import { placeSky } from './placeInfo';

describe('placeSky', () => {
  it('describes a summer night in Buenos Aires', () => {
    const sky = placeSky(
      -34.6037,
      -58.3816,
      'America/Argentina/Buenos_Aires',
      Date.parse('2026-12-18T03:00:00Z'),
    );
    expect(sky.phase).toBe('night');
    expect(sky.sunElevationDeg).toBeLessThan(-18);
    expect(sky.sun.polar).toBeNull();
    // Argentina has had no DST since 2009.
    expect(sky.nextChange).toBeNull();
    // Midnight clock time (UTC−3) is about 1 h before sundial midnight at 58.4°W.
    expect(sky.solarTimeMinutes).toBeGreaterThan(23 * 60 - 10);
  });

  it('finds the next clock change in New York', () => {
    const sky = placeSky(40.7128, -74.006, 'America/New_York', Date.parse('2026-12-18T15:00:00Z'));
    expect(sky.phase).toBe('day');
    expect(new Date(sky.nextChange?.instantMs ?? 0).toISOString()).toBe('2027-03-14T07:00:00.000Z');
    expect(sky.nextChange?.offsetAfterMinutes).toBe(-240);
  });
});
