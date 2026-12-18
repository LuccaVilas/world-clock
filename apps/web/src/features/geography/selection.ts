import { create } from 'zustand';
import type { LocateResult } from './regions';

export interface Selection extends LocateResult {
  latDeg: number;
  lonDeg: number;
  /** A place name when the selection came from search; clicks only know the country. */
  name?: string;
}

export interface Layers {
  timeZones: boolean;
  borders: boolean;
}

interface SelectionState {
  selection: Selection | null;
  layers: Layers;
  select: (selection: Selection | null) => void;
  toggleLayer: (layer: keyof Layers) => void;
}

export const useSelection = create<SelectionState>()((set) => ({
  selection: null,
  layers: { timeZones: true, borders: true },
  select: (selection) => {
    set({ selection });
  },
  toggleLayer: (layer) => {
    set((s) => ({ layers: { ...s.layers, [layer]: !s.layers[layer] } }));
  },
}));
