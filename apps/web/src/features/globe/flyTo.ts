import { type Camera, Vector3 } from 'three';
import { cameraActor, flightDurationMs, type FlightTarget } from './flight';
import { geographicToEarthLocal } from './frames';

const Y_AXIS = new Vector3(0, 1, 0);

/** Closest framing a flight chooses on its own; the user can still zoom further in. */
export const FLIGHT_DISTANCE = 2.6;
export const FLIGHT_MIN_DISTANCE = 1.6;

/** The scene's camera, registered by CameraRig so the interface outside the canvas can fly it. */
export const activeCamera: { current: Camera | null } = { current: null };

const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Where a flight ends, in the world frame, at the current rotation of the Earth. */
export function targetWorldPosition(target: FlightTarget, earthRotationRad: number): Vector3 {
  if (target.kind === 'space') return target.position.clone();
  return geographicToEarthLocal(target.latDeg, target.lonDeg)
    .applyAxisAngle(Y_AXIS, earthRotationRad)
    .multiplyScalar(target.distance);
}

function start(camera: Camera, target: FlightTarget, earthRotationRad: number): void {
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

/** Starts a flight from wherever the camera is now towards a place on the globe. */
export function flyTo(
  camera: Camera,
  place: { latDeg: number; lonDeg: number },
  earthRotationRad: number,
): void {
  const current = camera.position.length();
  start(
    camera,
    {
      kind: 'place',
      ...place,
      distance: Math.min(FLIGHT_DISTANCE, Math.max(FLIGHT_MIN_DISTANCE, current)),
    },
    earthRotationRad,
  );
}

/**
 * A camera position at `distance` from the Earth's centre, looking at the centre, from which
 * `object` appears about `angleDeg` off the middle of the view and is not hidden by the Earth.
 * The camera is turned from the object's direction about one perpendicular axis.
 */
export function framingPosition(object: Vector3, distance: number, angleDeg: number): Vector3 {
  const dir = object.clone().normalize();
  const axis = new Vector3().crossVectors(dir, Y_AXIS);
  if (axis.lengthSq() < 1e-8) axis.set(1, 0, 0);
  axis.normalize();
  const earthRadiusAngle = Math.asin(1 / distance);
  let best = dir.clone().multiplyScalar(distance);
  let bestError = Infinity;
  for (let deg = 0; deg <= 180; deg += 0.5) {
    const c = dir
      .clone()
      .applyAxisAngle(axis, (deg * Math.PI) / 180)
      .multiplyScalar(distance);
    const toObject = object.clone().sub(c);
    const toCentre = c.clone().negate();
    const angle = toObject.angleTo(toCentre);
    const behindEarth = toObject.length() > c.length() && angle < earthRadiusAngle * 1.08;
    if (behindEarth) continue;
    const error = Math.abs((angle * 180) / Math.PI - angleDeg);
    if (error < bestError) {
      bestError = error;
      best = c;
    }
  }
  return best;
}

/** Flies to a fixed point in space (used to frame the Sun or the Moon). */
export function flyToSpace(camera: Camera, position: Vector3): void {
  start(camera, { kind: 'space', position }, 0);
}
