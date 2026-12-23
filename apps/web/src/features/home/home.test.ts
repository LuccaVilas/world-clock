import { describe, expect, it } from 'vitest';
import { parseHome } from './home';

describe('parseHome', () => {
  it('accepts a well-formed home', () => {
    const home = {
      label: 'Buenos Aires',
      latDeg: -34.6,
      lonDeg: -58.4,
      timeZone: 'America/Argentina/Buenos_Aires',
    };
    expect(parseHome(JSON.stringify(home))).toEqual(home);
  });

  it('rejects missing, corrupt or out-of-range values', () => {
    expect(parseHome(null)).toBeNull();
    expect(parseHome('{')).toBeNull();
    expect(
      parseHome(JSON.stringify({ label: 'x', latDeg: 95, lonDeg: 0, timeZone: 'UTC' })),
    ).toBeNull();
    expect(parseHome(JSON.stringify({ label: 'x', latDeg: 0, lonDeg: 0 }))).toBeNull();
    expect(
      parseHome(JSON.stringify({ label: 'x', latDeg: 0, lonDeg: 0, timeZone: 'Mars/Olympus' })),
    ).toBeNull();
  });
});
