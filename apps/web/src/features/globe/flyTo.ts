import { type Camera, Vector3 } from 'three';
import { cameraActor, flightDurationMs, type FlightTarget } from './flight';
import { geographicToEarthLocal } from './frames';

const Y_AXIS = new Vector3(0, 1, 0);

/** Closest framing a flight chooses on its own; the user can still zoom further in. */
export const FLIGHT_DISTANCE = 2.6;
export const FLIGHT_MIN_DISTANCE = 1.6;

const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The place at the given coordinates, rotated with the Earth to the world frame. */
export function targetWorldPosition(target: FlightTarget, earthRotationRad: number) {
  return geographicToEarthLocal(target.latDeg, target.lonDeg)
    .applyAxisAngle(Y_AXIS, earthRotationRad)
    .multiplyScalar(target.distance);
}

/** Starts a flight from wherever the camera is now towards a place on the globe. */
export function flyTo(
  camera: Camera,
  place: { latDeg: number; lonDeg: number },
  earthRotationRad: number,
): void {
  const current = camera.position.length();
  const target: FlightTarget = {
    ...place,
    distance: Math.min(FLIGHT_DISTANCE, Math.max(FLIGHT_MIN_DISTANCE, current)),
  };
  const angle = camera.position.angleTo(targetWorldPosition(target, earthRotationRad));
  cameraActor.send({
    type: 'FLY_TO',
    flight: {
      target,
      from: camera.position.clone(),
      startedAtMs: performance.now(),
      durationMs: flightDurationMs(angle, prefersReducedMotion()),
    },
  });
}
