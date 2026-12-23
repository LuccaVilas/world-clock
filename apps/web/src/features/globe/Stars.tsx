import { useEffect, useState } from 'react';
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, ShaderMaterial } from 'three';
import { equatorialToScene } from './frames';
import { colorFromBV } from './starColor';
import starsFrag from './shaders/stars.frag.glsl?raw';
import starsVert from './shaders/stars.vert.glsl?raw';

const SKY_RADIUS = 900;

async function loadStars(): Promise<BufferGeometry> {
  const res = await fetch('/data/stars.bin');
  if (!res.ok) throw new Error(`stars.bin: HTTP ${res.status}`);
  const data = new Float32Array(await res.arrayBuffer());
  const count = data.length / 4;
  const positions = new Float32Array(count * 3);
  const magnitudes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const p = equatorialToScene(data[i * 4] ?? 0, data[i * 4 + 1] ?? 0).multiplyScalar(SKY_RADIUS);
    positions.set([p.x, p.y, p.z], i * 3);
    magnitudes[i] = data[i * 4 + 2] ?? 6;
    colors.set(colorFromBV(data[i * 4 + 3] ?? 0.6), i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aMagnitude', new Float32BufferAttribute(magnitudes, 1));
  geometry.setAttribute('aColor', new Float32BufferAttribute(colors, 3));
  return geometry;
}

/** The real sky to magnitude 6, fixed in the celestial frame while the Earth turns. */
export function Stars() {
  const [geometry, setGeometry] = useState<BufferGeometry | null>(null);
  const [material] = useState(
    () =>
      new ShaderMaterial({
        vertexShader: starsVert,
        fragmentShader: starsFrag,
        uniforms: { uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
  );

  useEffect(() => {
    let alive = true;
    loadStars()
      .then((g) => {
        if (alive) setGeometry(g);
        else g.dispose();
      })
      .catch((error: unknown) => {
        console.error(error);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => () => geometry?.dispose(), [geometry]);

  return geometry ? <points geometry={geometry} material={material} frustumCulled={false} /> : null;
}
