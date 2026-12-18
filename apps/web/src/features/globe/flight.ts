/**
 * Camera flights to a place on the globe. The machine says what the camera is doing; the
 * pure pose function says where it is at each moment of a flight.
 */
import { Vector3 } from 'three';
import { assign, createActor, setup } from 'xstate';

/** A place on the globe (turns with the Earth) or a fixed point in space. */
export type FlightTarget =
  | {
      kind: 'place';
      latDeg: number;
      lonDeg: number;
      /** Final distance from the Earth's centre, in Earth radii. */
      distance: number;
    }
  | { kind: 'space'; position: Vector3 };

export interface Flight {
  target: FlightTarget;
  /** Camera position when the flight started, world frame. */
  from: Vector3;
  startedAtMs: number;
  durationMs: number;
}

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Longer arcs take longer, between 0.9 s and 1.8 s; nothing at all with reduced motion. */
export function flightDurationMs(angleRad: number, reducedMotion: boolean): number {
  if (reducedMotion) return 0;
  return 900 + 900 * Math.min(1, Math.max(0, angleRad / Math.PI));
}

/**
 * Camera position at progress t ∈ [0, 1]: the direction turns along a great circle while the
 * distance eases, rising in the middle of long flights so the whole route stays in view.
 */
export function flightPose(from: Vector3, to: Vector3, t: number, out = new Vector3()): Vector3 {
  const e = easeInOutCubic(Math.min(1, Math.max(0, t)));
  const a = from.clone().normalize();
  const b = to.clone().normalize();
  const angle = a.angleTo(b);
  const fromDistance = from.length();
  const toDistance = to.length();
  const hop = Math.min(1.5, (angle / Math.PI) * 2) * Math.sin(Math.PI * e);
  const distance = fromDistance + (toDistance - fromDistance) * e + hop;

  if (angle < 1e-6) return out.copy(b).multiplyScalar(distance);
  // Spherical linear interpolation of the direction.
  const sinAngle = Math.sin(angle);
  const wa = Math.sin((1 - e) * angle) / sinAngle;
  const wb = Math.sin(e * angle) / sinAngle;
  return out.copy(a).multiplyScalar(wa).addScaledVector(b, wb).normalize().multiplyScalar(distance);
}

export const cameraMachine = setup({
  types: {
    context: {} as { flight: Flight | null },
    events: {} as { type: 'FLY_TO'; flight: Flight } | { type: 'ARRIVED' } | { type: 'USER_INPUT' },
  },
}).createMachine({
  id: 'camera',
  initial: 'free',
  context: { flight: null },
  states: {
    free: {
      on: {
        FLY_TO: { target: 'flying', actions: assign({ flight: ({ event }) => event.flight }) },
      },
    },
    flying: {
      on: {
        FLY_TO: { target: 'flying', actions: assign({ flight: ({ event }) => event.flight }) },
        ARRIVED: { target: 'free', actions: assign({ flight: null }) },
        // Grabbing the globe mid-flight hands control straight back to the user.
        USER_INPUT: { target: 'free', actions: assign({ flight: null }) },
      },
    },
  },
});

/** The app's single camera actor. */
export const cameraActor = createActor(cameraMachine).start();
