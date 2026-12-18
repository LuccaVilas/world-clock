import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import { AdditiveBlending, BackSide, type Group, Texture, Vector3 } from 'three';
import atmosphereFrag from './shaders/atmosphere.frag.glsl?raw';
import atmosphereVert from './shaders/atmosphere.vert.glsl?raw';
import earthFrag from './shaders/earth.frag.glsl?raw';
import earthVert from './shaders/earth.vert.glsl?raw';
import { useProgressiveTexture } from './textures';
import type { SkyRef } from './useSky';

const PLACEHOLDER = new Texture();

export function Earth({ sky }: { sky: SkyRef }) {
  const group = useRef<Group>(null);
  const day = useProgressiveTexture([
    '/textures/earth-day-1024.webp',
    '/textures/earth-day-4096.webp',
  ]);
  const lights = useProgressiveTexture(
    ['/textures/earth-lights-1024.webp', '/textures/earth-lights-4096.webp'],
    { srgb: false },
  );
  const water = useProgressiveTexture(['/textures/earth-water-2048.webp'], { srgb: false });

  // One direction vector shared by both shaders, updated in place every frame.
  const [sunDirection] = useState(() => new Vector3(1, 0, 0));
  const [earthUniforms] = useState(() => ({
    uDayMap: { value: PLACEHOLDER },
    uLightsMap: { value: PLACEHOLDER },
    uWaterMap: { value: PLACEHOLDER },
    uSunDirection: { value: sunDirection },
  }));
  const [atmosphereUniforms] = useState(() => ({ uSunDirection: { value: sunDirection } }));

  useFrame(() => {
    const state = sky.current;
    if (!state || !group.current) return;
    group.current.rotation.y = state.earthRotationRad;
    sunDirection.copy(state.sunDirection);
  });

  return (
    <>
      <group ref={group} name="earth">
        <mesh visible={day !== null}>
          <sphereGeometry args={[1, 192, 96]} />
          <shaderMaterial
            vertexShader={earthVert}
            fragmentShader={earthFrag}
            uniforms={earthUniforms}
            uniforms-uDayMap-value={day ?? PLACEHOLDER}
            uniforms-uLightsMap-value={lights ?? PLACEHOLDER}
            uniforms-uWaterMap-value={water ?? PLACEHOLDER}
          />
        </mesh>
      </group>
      <mesh scale={1.035}>
        <sphereGeometry args={[1, 128, 64]} />
        <shaderMaterial
          vertexShader={atmosphereVert}
          fragmentShader={atmosphereFrag}
          uniforms={atmosphereUniforms}
          side={BackSide}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
    </>
  );
}
