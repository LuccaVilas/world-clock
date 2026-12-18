import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { Color, type Mesh, Vector2 } from 'three';
import { veilOpacity, veilZoom } from './cloudVeil';
import cloudsFrag from './shaders/clouds.frag.glsl?raw';
import cloudsVert from './shaders/clouds.vert.glsl?raw';
import type { SkyRef } from './useSky';

const DAY_TINT = new Color('#ffffff');
// Moonlit grey-blue: darker than by day, but still readable as cloud against the night side.
const NIGHT_TINT = new Color('#8a94ad');

function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(
    () => typeof matchMedia === 'function' && matchMedia(query).matches,
  );
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const list = matchMedia(query);
    const onChange = () => {
      setReduced(list.matches);
    };
    list.addEventListener('change', onChange);
    return () => {
      list.removeEventListener('change', onChange);
    };
  }, []);
  return reduced;
}

/**
 * The "flying into the clouds" moment while zooming towards the surface. Drawn as one
 * full-screen quad, and only while it is visible; off entirely with reduced motion.
 */
export function CloudVeil({ sky }: { sky: SkyRef }) {
  const reduced = useReducedMotion();
  const mesh = useRef<Mesh>(null);
  const { camera, invalidate, size } = useThree();
  const lastAltitude = useRef<number | null>(null);
  const speed = useRef(0);
  const [uniforms] = useState(() => ({
    uOpacity: { value: 0 },
    uZoom: { value: 0 },
    uOffset: { value: new Vector2() },
    uAspect: { value: 1 },
    uLight: { value: DAY_TINT.clone() },
  }));

  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    const altitude = camera.position.length() - 1;
    const previous = lastAltitude.current;
    lastAltitude.current = altitude;
    const dt = Math.min(0.25, Math.max(1e-3, delta));
    const instant = previous === null ? 0 : (altitude - previous) / dt;
    // Smooth the speed over ~0.25 s so the veil swells and fades instead of flickering.
    speed.current += (instant - speed.current) * Math.min(1, dt / 0.25);

    const opacity = veilOpacity(altitude, speed.current);
    m.visible = opacity > 0.004;
    if (!m.visible) return;

    const dir = camera.position.clone().normalize();
    const material = m.material as unknown as { uniforms: typeof uniforms };
    const u = material.uniforms;
    u.uOpacity.value = opacity;
    u.uZoom.value = veilZoom(altitude);
    u.uOffset.value.set(Math.atan2(dir.z, dir.x) * 2, Math.asin(dir.y) * 2);
    u.uAspect.value = size.width / Math.max(1, size.height);
    // Clouds are lit by the Sun: bright over the day side, dim over the night side.
    const sun = sky.current?.sunDirection;
    const lit = sun ? Math.min(1, Math.max(0, dir.dot(sun) * 2 + 0.5)) : 1;
    u.uLight.value.copy(NIGHT_TINT).lerp(DAY_TINT, lit);
    // Keep rendering until the veil has faded out.
    invalidate();
  });

  if (reduced) return null;
  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={10} visible={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        vertexShader={cloudsVert}
        fragmentShader={cloudsFrag}
        uniforms={uniforms}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
