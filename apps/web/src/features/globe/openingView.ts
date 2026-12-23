import { PerspectiveCamera, Vector3 } from 'three';
import { geographicToEarthLocal } from './frames';

export interface OpeningViewInput {
  /** Earth rotation at the opening instant, radians. */
  earthRotationRad: number;
  sunPosition: Vector3;
  moonPosition: Vector3;
  /** Place the user should recognise, usually their own region. */
  focus: { latDeg: number; lonDeg: number };
  aspect: number;
  fovDeg: number;
}

export interface OpeningView {
  position: Vector3;
  sunInView: boolean;
  moonInView: boolean;
}

const UP = new Vector3(0, 1, 0);
const DISTANCES = [3.6, 4.4, 5.4, 6.5] as const;
/** Below this, the user's region would sit too close to the limb to recognise. */
const MIN_FACING = 0.35;

/**
 * Projects a point and reports whether it lands in the open part of the viewport,
 * clear of the edges and of the panels along the bottom.
 */
function inFrame(camera: PerspectiveCamera, point: Vector3): boolean {
  const p = point.clone().project(camera);
  return p.z < 1 && Math.abs(p.x) < 0.8 && p.y < 0.8 && p.y > -0.62;
}

/** Whether the Earth hides a point from the camera (unit sphere at the origin). */
function occluded(eye: Vector3, point: Vector3): boolean {
  const d = point.clone().sub(eye);
  const len = d.length();
  d.divideScalar(len);
  const b = eye.dot(d);
  const c = eye.lengthSq() - 1;
  const disc = b * b - c;
  if (disc < 0) return false;
  const t = -b - Math.sqrt(disc);
  return t > 0 && t < len;
}

/**
 * Chooses the first camera position: as close as possible to looking straight at the
 * user's region, while bringing the real Sun and Moon into the frame when the geometry
 * of the moment allows it. Nothing is moved: only the viewpoint is chosen.
 */
export function chooseOpeningView(input: OpeningViewInput): OpeningView {
  const camera = new PerspectiveCamera(input.fovDeg, input.aspect, 0.01, 5000);
  const focusDir = geographicToEarthLocal(input.focus.latDeg, input.focus.lonDeg)
    .applyAxisAngle(UP, input.earthRotationRad)
    .normalize();

  // Portrait screens are narrow: back off so the whole globe fits across the width.
  const fit = input.aspect < 1 ? 0.85 / input.aspect : 1;

  let best: (OpeningView & { score: number }) | null = null;
  for (let dLat = -45; dLat <= 45; dLat += 7.5) {
    for (let dLon = -90; dLon <= 90; dLon += 7.5) {
      const lat = Math.max(-70, Math.min(70, input.focus.latDeg + dLat));
      const dir = geographicToEarthLocal(lat, input.focus.lonDeg + dLon)
        .applyAxisAngle(UP, input.earthRotationRad)
        .normalize();
      for (const baseDistance of DISTANCES) {
        const distance = baseDistance * fit;
        const position = dir.clone().multiplyScalar(distance);
        camera.position.copy(position);
        camera.lookAt(0, 0, 0);
        camera.updateMatrixWorld();
        const sunInView = inFrame(camera, input.sunPosition);
        const moonInView =
          inFrame(camera, input.moonPosition) && !occluded(position, input.moonPosition);
        const facing = dir.dot(focusDir); // 1 when looking straight at the focus
        if (facing < MIN_FACING) continue;
        const score =
          (sunInView ? 1.2 : 0) +
          (moonInView ? 1.6 : 0) +
          1.2 * facing -
          0.08 * (baseDistance - DISTANCES[0]);
        if (!best || score > best.score) best = { position, sunInView, moonInView, score };
      }
    }
  }
  if (!best) {
    return {
      position: focusDir.multiplyScalar(DISTANCES[0] * fit),
      sunInView: false,
      moonInView: false,
    };
  }
  return { position: best.position, sunInView: best.sunInView, moonInView: best.moonInView };
}
