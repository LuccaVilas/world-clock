import { type Clock, createSystemClock } from '@world-clock/core';
import { create } from 'zustand';

export type CameraAnchor = 'space' | 'earth';

interface SimulationState {
  clock: Clock;
  clockSource: 'pending' | 'server' | 'host';
  cameraAnchor: CameraAnchor;
  setClock: (clock: Clock, source: 'server' | 'host') => void;
  setCameraAnchor: (anchor: CameraAnchor) => void;
}

export const useSimulation = create<SimulationState>()((set) => ({
  clock: createSystemClock(),
  clockSource: 'pending',
  cameraAnchor: 'space',
  setClock: (clock, clockSource) => {
    set({ clock, clockSource });
  },
  setCameraAnchor: (cameraAnchor) => {
    set({ cameraAnchor });
  },
}));
