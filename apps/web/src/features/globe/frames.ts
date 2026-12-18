import {
  type MoonState,
  type SunPosition,
  gastDegrees,
  moonState,
  sunPosition,
} from '@world-clock/core';
import { Vector3 } from 'three';

const DEG = Math.PI / 180;

/**
 * Scene frame: a celestial (equatorial-of-date) frame in Three.js axes.
 *   +X → vernal equinox (RA 0h), +Y → celestial north pole, −Z → RA 6h.
 * The Earth mesh rotates inside it by the apparent sidereal time, while the Sun, Moon and
 * stars stay where they really are. Three's SphereGeometry UV layout already places
 * longitude 0° on +X and 90°E on −Z, so Earth textures need no extra rotation.
 */
export function equatorialToScene(raDeg: number, decDeg: number, target = new Vector3()): Vector3 {
  const ra = raDeg * DEG;
  const dec = decDeg * DEG;
  return target.set(Math.cos(dec) * Math.cos(ra), Math.sin(dec), -Math.cos(dec) * Math.sin(ra));
}

/** Geographic coordinates to the Earth mesh's local frame (before sidereal rotation). */
export function geographicToEarthLocal(latDeg: number, lonDeg: number, target = new Vector3()) {
  return equatorialToScene(lonDeg, latDeg, target);
}

/** Inverse of geographicToEarthLocal, for any non-zero vector in the Earth's local frame. */
export function earthLocalToGeographic(v: { x: number; y: number; z: number }): {
  latDeg: number;
  lonDeg: number;
} {
  const latDeg = Math.atan2(v.y, Math.hypot(v.x, v.z)) / DEG;
  const lonDeg = Math.atan2(-v.z, v.x) / DEG;
  return { latDeg, lonDeg };
}

export interface SkyState {
  instantMs: number;
  /** Rotation of the Earth mesh about +Y, radians (Greenwich apparent sidereal time). */
  earthRotationRad: number;
  sunDirection: Vector3;
  moonDirection: Vector3;
  sun: SunPosition;
  moon: MoonState;
}

/** Everything the scene needs for one instant. Pure: depends only on `instantMs`. */
export function computeSkyState(instantMs: number): SkyState {
  const sun = sunPosition(instantMs);
  const moon = moonState(instantMs);
  return {
    instantMs,
    earthRotationRad: gastDegrees(instantMs) * DEG,
    sunDirection: equatorialToScene(sun.rightAscensionDeg, sun.declinationDeg),
    moonDirection: equatorialToScene(moon.rightAscensionDeg, moon.declinationDeg),
    sun,
    moon,
  };
}
