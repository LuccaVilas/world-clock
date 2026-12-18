/**
 * Distances on the WGS84 ellipsoid. Between places: Karney's geodesic algorithm
 * (geographiclib), accurate to nanometres. Along a parallel: the closed-form arc length.
 */
import { Geodesic } from 'geographiclib-geodesic';
import type { GeoPoint } from '../astronomy/sun';

const WGS84 = Geodesic.WGS84;
/** WGS84 semi-major axis and first eccentricity squared. */
const A_KM = 6378.137;
const F = 1 / 298.257223563;
const E2 = F * (2 - F);
/** IUGG mean Earth radius, for the spherical approximations below. */
export const MEAN_RADIUS_KM = 6371.0088;

export interface GeodesicResult {
  distanceKm: number;
  /** Initial bearing from the first point, degrees clockwise from north, [0, 360). */
  initialBearingDeg: number;
}

/** Shortest path between two points on the ellipsoid. */
export function geodesicInverse(a: GeoPoint, b: GeoPoint): GeodesicResult {
  const r = WGS84.Inverse(a.latDeg, a.lonDeg, b.latDeg, b.lonDeg);
  return {
    distanceKm: (r.s12 ?? 0) / 1000,
    initialBearingDeg: (((r.azi1 ?? 0) % 360) + 360) % 360,
  };
}

/** Length of one degree of longitude along the parallel at `latDeg`, in km. */
export function parallelDegreeKm(latDeg: number): number {
  const phi = (latDeg * Math.PI) / 180;
  const s = Math.sin(phi);
  return (Math.PI / 180) * ((A_KM * Math.cos(phi)) / Math.sqrt(1 - E2 * s * s));
}

type V3 = readonly [number, number, number];

/** Unit vector of a point on the sphere. */
function unit(lat: number, lon: number): V3 {
  const p = (lat * Math.PI) / 180;
  const l = (lon * Math.PI) / 180;
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
}

const dot = (u: V3, v: V3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const cross = (u: V3, v: V3): V3 => [
  u[1] * v[2] - u[2] * v[1],
  u[2] * v[0] - u[0] * v[2],
  u[0] * v[1] - u[1] * v[0],
];
const norm = (u: V3) => Math.hypot(u[0], u[1], u[2]);
const angle = (u: V3, v: V3) => Math.atan2(norm(cross(u, v)), dot(u, v));

/**
 * Shortest distance from a point to any segment of a [lon1, lat1, lon2, lat2, …] list, on a
 * sphere of mean radius (within ~0.5% of the ellipsoid). Segments are short (≤ 1°), so each
 * is treated as a great-circle arc.
 */
export function nearestSegmentKm(point: GeoPoint, segments: Float32Array): number {
  const p = unit(point.latDeg, point.lonDeg);
  let best = Infinity;
  for (let i = 0; i + 3 < segments.length; i += 4) {
    const [lon1 = 0, lat1 = 0, lon2 = 0, lat2 = 0] = segments.subarray(i, i + 4);
    const a = unit(lat1, lon1);
    const b = unit(lat2, lon2);
    let d = Math.min(angle(p, a), angle(p, b));
    const n = cross(a, b);
    const nLen = norm(n);
    if (nLen > 1e-12) {
      // Foot of the perpendicular on the great circle; counts only if it lies within the arc.
      const sinDist = dot(p, n) / nLen;
      const foot = cross(n, cross(p, n));
      const ab = angle(a, b);
      if (Math.abs(angle(a, foot) + angle(foot, b) - ab) < 1e-9) {
        d = Math.min(d, Math.asin(Math.min(1, Math.abs(sinDist))));
      }
    }
    if (d < best) best = d;
  }
  return best * MEAN_RADIUS_KM;
}
