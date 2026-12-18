import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Mesh } from 'three';
import { useProgressiveTexture } from './textures';
import type { SkyRef } from './useSky';

/** Moon radius in Earth radii (real ratio). */
const MOON_RADIUS = 0.2727;
/** Distance in Earth radii. Compressed from ~60 so the Moon stays in view; the direction is real. */
export const MOON_DISTANCE = 4;

export function Moon({ sky }: { sky: SkyRef }) {
  const mesh = useRef<Mesh>(null);
  const map = useProgressiveTexture(['/textures/moon-1024.webp']);

  useFrame(() => {
    const state = sky.current;
    if (!state || !mesh.current) return;
    mesh.current.position.copy(state.moonDirection).multiplyScalar(MOON_DISTANCE);
    // Keep the same face towards the Earth, as tidal locking does.
    mesh.current.lookAt(0, 0, 0);
  });

  return (
    <mesh ref={mesh} name="moon" visible={map !== null}>
      <sphereGeometry args={[MOON_RADIUS, 96, 48]} />
      <meshStandardMaterial map={map} roughness={1} metalness={0} />
    </mesh>
  );
}
