import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  CanvasTexture,
  type DirectionalLight,
  type Group,
  SRGBColorSpace,
} from 'three';
import type { SkyRef } from './useSky';

/** Distance of the Sun in Earth radii. Compressed (the real value is ~23,500) so it fits in view. */
export const SUN_DISTANCE = 40;

function glow(inner: string, outer: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, inner);
    gradient.addColorStop(0.18, inner);
    gradient.addColorStop(1, outer);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function Sun({ sky }: { sky: SkyRef }) {
  const group = useRef<Group>(null);
  const light = useRef<DirectionalLight>(null);
  const layers = useMemo(
    () => [
      { map: glow('rgba(255,248,235,1)', 'rgba(255,200,120,0)'), scale: 4, opacity: 1 },
      { map: glow('rgba(255,230,190,0.55)', 'rgba(255,160,80,0)'), scale: 12, opacity: 0.55 },
      { map: glow('rgba(255,210,160,0.1)', 'rgba(120,140,255,0)'), scale: 28, opacity: 0.45 },
    ],
    [],
  );

  useFrame(() => {
    const state = sky.current;
    if (!state) return;
    group.current?.position.copy(state.sunDirection).multiplyScalar(SUN_DISTANCE);
    light.current?.position.copy(state.sunDirection).multiplyScalar(100);
  });

  return (
    <>
      <group ref={group} name="sun">
        {layers.map((layer) => (
          <sprite key={layer.scale} scale={layer.scale}>
            <spriteMaterial
              map={layer.map}
              transparent
              opacity={layer.opacity}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        ))}
      </group>
      {/* Lights the Moon; the Earth uses its own shader. */}
      <directionalLight ref={light} intensity={3.2} />
    </>
  );
}
