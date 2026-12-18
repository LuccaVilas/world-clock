import { useFrame } from '@react-three/fiber';
import { type RefObject, useRef } from 'react';
import { useSimulation } from '../../simulation/store';
import { type SkyState, computeSkyState } from './frames';

export type SkyRef = RefObject<SkyState | null>;

/**
 * Recomputes the sky from the absolute clock before anything else draws a frame.
 * Negative priority: runs first and leaves rendering to React Three Fiber.
 */
export function useSkyDriver(): SkyRef {
  const sky = useRef<SkyState | null>(null);
  useFrame(() => {
    sky.current = computeSkyState(useSimulation.getState().clock.now());
  }, -1);
  return sky;
}
