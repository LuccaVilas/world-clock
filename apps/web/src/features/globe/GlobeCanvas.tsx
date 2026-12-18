import { Canvas, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { ACESFilmicToneMapping } from 'three';
import { regions } from '../geography/regions';
import { useSelection } from '../geography/selection';
import { CameraRig } from './CameraRig';
import { CloudVeil } from './CloudVeil';
import { Earth } from './Earth';
import { flyTo } from './flyTo';
import { Moon } from './Moon';
import { Stars } from './Stars';
import { Sun } from './Sun';
import { useSkyDriver } from './useSky';

/**
 * Renders on demand: once per second while idle (the Earth turns 0.004° per second,
 * so more would only burn battery), and at full rate while the user interacts.
 */
function IdleTicker({ intervalMs = 1000 }: { intervalMs?: number }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const id = setInterval(() => {
      invalidate();
    }, intervalMs);
    return () => {
      clearInterval(id);
    };
  }, [invalidate, intervalMs]);
  return null;
}

function Scene() {
  const sky = useSkyDriver();
  const camera = useThree((s) => s.camera);

  // A click flies to the place at once; the worker names it a moment later.
  const onPick = (latDeg: number, lonDeg: number) => {
    const state = sky.current;
    if (state) flyTo(camera, { latDeg, lonDeg }, state.earthRotationRad);
    regions()
      .locate(latDeg, lonDeg)
      .then((hit) => {
        useSelection.getState().select({ ...hit, latDeg, lonDeg });
      })
      .catch((error: unknown) => {
        console.error(error);
      });
  };

  return (
    <>
      <Stars />
      <Sun sky={sky} />
      <Moon sky={sky} />
      <Earth sky={sky} onPick={onPick} />
      <CameraRig sky={sky} />
      <CloudVeil sky={sky} />
      <IdleTicker />
    </>
  );
}

export function GlobeCanvas() {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ fov: 40, near: 0.01, far: 5000 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-hidden="true"
    >
      <color attach="background" args={['#000000']} />
      <ambientLight intensity={0.03} />
      <Scene />
    </Canvas>
  );
}
