import { DEG, RAD } from '../astronomy/angles';
import type { GeoPoint } from '../astronomy/sun';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Unit vector in the Earth-centred, Earth-fixed frame on a spherical Earth:
 * +x towards (0°, 0°), +y towards (0°, 90°E), +z towards the North Pole.
 * The renderer maps this frame to its own axes in one place.
 */
export function toUnitVector({ latDeg, lonDeg }: GeoPoint): Vec3 {
  const lat = latDeg * DEG;
  const lon = lonDeg * DEG;
  return { x: Math.cos(lat) * Math.cos(lon), y: Math.cos(lat) * Math.sin(lon), z: Math.sin(lat) };
}

/**
 * Great-circle angle between two points, degrees. Uses atan2(|u×v|, u·v), which stays
 * accurate for both tiny and near-antipodal separations, unlike acos of the dot product.
 */
export function angularDistanceDeg(a: GeoPoint, b: GeoPoint): number {
  const u = toUnitVector(a);
  const v = toUnitVector(b);
  const cx = u.y * v.z - u.z * v.y;
  const cy = u.z * v.x - u.x * v.z;
  const cz = u.x * v.y - u.y * v.x;
  const dot = u.x * v.x + u.y * v.y + u.z * v.z;
  return Math.atan2(Math.hypot(cx, cy, cz), dot) * RAD;
}
