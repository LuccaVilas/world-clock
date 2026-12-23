import { describe, expect, it } from 'vitest';
import { geodesicInverse, nearestSegmentKm, parallelDegreeKm } from './geodesic';

describe('geodesicInverse (WGS84)', () => {
  it('measures one degree along the equator: 2πa/360', () => {
    const { distanceKm, initialBearingDeg } = geodesicInverse(
      { latDeg: 0, lonDeg: 0 },
      { latDeg: 0, lonDeg: 1 },
    );
    expect(distanceKm).toBeCloseTo((2 * Math.PI * 6378.137) / 360, 6);
    expect(initialBearingDeg).toBeCloseTo(90, 9);
  });

  it('measures the meridian quadrant: 10 001.965 729 km', () => {
    const { distanceKm, initialBearingDeg } = geodesicInverse(
      { latDeg: 0, lonDeg: 0 },
      { latDeg: 90, lonDeg: 0 },
    );
    expect(distanceKm).toBeCloseTo(10001.965729, 5);
    expect(initialBearingDeg).toBeCloseTo(0, 9);
  });

  it('is symmetric and zero for the same point', () => {
    const a = { latDeg: -34.6037, lonDeg: -58.3816 };
    const b = { latDeg: 40.4168, lonDeg: -3.7038 };
    expect(geodesicInverse(a, b).distanceKm).toBeCloseTo(geodesicInverse(b, a).distanceKm, 9);
    expect(geodesicInverse(a, a).distanceKm).toBe(0);
  });
});

describe('parallelDegreeKm', () => {
  it('is 111.3195 km at the equator and zero at the poles', () => {
    expect(parallelDegreeKm(0)).toBeCloseTo(111.319491, 5);
    expect(parallelDegreeKm(90)).toBeCloseTo(0, 9);
  });

  it('matches the geodesic for a tiny step along a parallel', () => {
    const lat = 45;
    const { distanceKm } = geodesicInverse(
      { latDeg: lat, lonDeg: 0 },
      { latDeg: lat, lonDeg: 0.001 },
    );
    expect(parallelDegreeKm(lat) * 0.001).toBeCloseTo(distanceKm, 6);
  });
});

describe('nearestSegmentKm', () => {
  const meridian = Float32Array.from([10, -1, 10, 1]); // lon 10, lat −1 → 1

  it('measures the perpendicular distance to an arc', () => {
    // One degree east of the meridian segment, on the equator: about 111.2 km on the sphere.
    expect(nearestSegmentKm({ latDeg: 0, lonDeg: 11 }, meridian)).toBeCloseTo(111.195, 2);
  });

  it('falls back to the nearest endpoint beyond the arc', () => {
    const d = nearestSegmentKm({ latDeg: 3, lonDeg: 10 }, meridian);
    expect(d).toBeCloseTo(2 * 111.195, 1);
  });

  it('handles a degenerate segment as a point', () => {
    const d = nearestSegmentKm({ latDeg: 0, lonDeg: 1 }, Float32Array.from([0, 0, 0, 0]));
    expect(d).toBeCloseTo(111.195, 2);
  });

  it('is infinite without segments', () => {
    expect(nearestSegmentKm({ latDeg: 0, lonDeg: 0 }, new Float32Array())).toBe(Infinity);
  });
});
