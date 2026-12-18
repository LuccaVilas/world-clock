import { useSimulation } from '../../simulation/store';
import { activeCamera, flyTo } from '../globe/flyTo';
import { computeSkyState } from '../globe/frames';
import { regions } from './regions';
import { useSelection } from './selection';

/**
 * Selects a place from anywhere (a click, a search result, a shared link): the camera
 * flies there at once and the worker names the zone and country a moment later.
 */
export function selectPlace(latDeg: number, lonDeg: number, name?: string): void {
  const camera = activeCamera.current;
  if (camera) {
    const sky = computeSkyState(useSimulation.getState().clock.now());
    flyTo(camera, { latDeg, lonDeg }, sky.earthRotationRad);
  }
  regions()
    .locate(latDeg, lonDeg)
    .then((hit) => {
      useSelection.getState().select({ ...hit, latDeg, lonDeg, ...(name ? { name } : {}) });
    })
    .catch((error: unknown) => {
      console.error(error);
    });
}
