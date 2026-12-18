import { BufferGeometry, Float32BufferAttribute } from 'three';
import { equatorialToScene } from '../globe/frames';

/** Just above the surface, so lines do not flicker against it. */
const LINE_RADIUS = 1.0015;

/** Lon/lat segment pairs to positions in the Earth's local frame. */
export function segmentsToGeometry(segments: Float32Array): BufferGeometry {
  const positions = new Float32Array((segments.length / 2) * 3);
  const v = equatorialToScene(0, 0);
  for (let i = 0, j = 0; i < segments.length; i += 2, j += 3) {
    equatorialToScene(segments[i] ?? 0, segments[i + 1] ?? 0, v).multiplyScalar(LINE_RADIUS);
    positions[j] = v.x;
    positions[j + 1] = v.y;
    positions[j + 2] = v.z;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  return geometry;
}
