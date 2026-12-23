import { describe, expect, it } from 'vitest';
import { parsePlaceParams, withPlaceParams } from './url';

describe('place URL', () => {
  it('reads a valid place', () => {
    expect(parsePlaceParams('?lat=-34.6037&lon=-58.3816')).toEqual({
      latDeg: -34.6037,
      lonDeg: -58.3816,
    });
  });

  it('ignores missing, malformed or out-of-range values', () => {
    expect(parsePlaceParams('')).toBeNull();
    expect(parsePlaceParams('?lat=10')).toBeNull();
    expect(parsePlaceParams('?lat=abc&lon=1')).toBeNull();
    expect(parsePlaceParams('?lat=91&lon=0')).toBeNull();
    expect(parsePlaceParams('?lat=0&lon=-181')).toBeNull();
  });

  it('writes and clears the place, keeping other parameters', () => {
    expect(withPlaceParams('?x=1', { latDeg: -34.60374, lonDeg: -58.38159 })).toBe(
      '?x=1&lat=-34.6037&lon=-58.3816',
    );
    expect(withPlaceParams('?lat=1&lon=2', null)).toBe('');
  });
});
