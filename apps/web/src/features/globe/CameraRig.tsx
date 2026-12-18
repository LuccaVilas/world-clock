import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { PerspectiveCamera } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { useSimulation } from '../../simulation/store';
import { cameraActor, flightPose } from './flight';
import { activeCamera, targetWorldPosition } from './flyTo';
import { computeSkyState } from './frames';
import { MOON_DISTANCE, SUN_DISTANCE } from './scale';
import { chooseOpeningView } from './openingView';
import type { SkyRef } from './useSky';

const MIN_DISTANCE = 1.25;
const MAX_DISTANCE = 14;
/**
 * Rough longitude of the user's time zone, used only to choose the first view until the
 * onboarding (milestone 4) supplies the user's actual place.
 */
function guessLongitude(): number {
  return (-new Date().getTimezoneOffset() / 60) * 15;
}

/**
 * Orbit, zoom and inertia around the Earth. In "earth" mode the camera turns with the
 * planet so the place you look at stays put; in "space" mode it stays fixed among the
 * stars and you watch the Earth rotate under the Sun.
 */
export function CameraRig({ sky }: { sky: SkyRef }) {
  const { camera, gl, invalidate } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const lastRotation = useRef<number | null>(null);

  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement);
    c.enablePan = false;
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.minDistance = MIN_DISTANCE;
    c.maxDistance = MAX_DISTANCE;
    c.zoomSpeed = 0.8;

    const state = computeSkyState(useSimulation.getState().clock.now());
    const perspective = camera as PerspectiveCamera;
    const view = chooseOpeningView({
      earthRotationRad: state.earthRotationRad,
      sunPosition: state.sunDirection.clone().multiplyScalar(SUN_DISTANCE),
      moonPosition: state.moonDirection.clone().multiplyScalar(MOON_DISTANCE),
      focus: { latDeg: 0, lonDeg: guessLongitude() },
      aspect: perspective.aspect,
      fovDeg: perspective.fov,
    });
    camera.position.copy(view.position);
    camera.lookAt(0, 0, 0);
    c.update();

    const onChange = () => {
      invalidate();
    };
    const onStart = () => {
      cameraActor.send({ type: 'USER_INPUT' });
    };
    c.addEventListener('change', onChange);
    c.addEventListener('start', onStart);
    controls.current = c;
    activeCamera.current = camera;
    invalidate();
    return () => {
      c.removeEventListener('change', onChange);
      c.removeEventListener('start', onStart);
      c.dispose();
      controls.current = null;
      activeCamera.current = null;
    };
  }, [camera, gl, invalidate]);

  useFrame(() => {
    const c = controls.current;
    const state = sky.current;
    if (!c || !state) return;

    // Slower rotation close to the surface, where a pixel covers less ground.
    const distance = camera.position.length();
    c.rotateSpeed = Math.min(1, Math.max(0.15, (distance - 1) / 2.5));

    const previous = lastRotation.current;
    lastRotation.current = state.earthRotationRad;

    const { flight } = cameraActor.getSnapshot().context;
    if (flight) {
      // The target turns with the Earth, so the flight lands on the place, not beside it.
      const to = targetWorldPosition(flight.target, state.earthRotationRad);
      const t =
        flight.durationMs === 0 ? 1 : (performance.now() - flight.startedAtMs) / flight.durationMs;
      flightPose(flight.from, to, t, camera.position);
      camera.lookAt(0, 0, 0);
      c.update();
      if (t >= 1) cameraActor.send({ type: 'ARRIVED' });
      invalidate();
      return;
    }

    if (previous !== null && useSimulation.getState().cameraAnchor === 'earth') {
      const delta = state.earthRotationRad - previous;
      camera.position.applyAxisAngle(camera.up, delta);
    }
    c.update();
  });

  return null;
}
