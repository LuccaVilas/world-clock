import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { computeSkyState, geographicToEarthLocal } from './frames';
import { MOON_DISTANCE } from './Moon';
import { SUN_DISTANCE } from './Sun';
import { chooseOpeningView } from './openingView';

const UP = new Vector3(0, 1, 0);

function input(iso: string, focus: { latDeg: number; lonDeg: number }) {
  const sky = computeSkyState(Date.parse(iso));
  return {
    earthRotationRad: sky.earthRotationRad,
    sunPosition: sky.sunDirection.clone().multiplyScalar(SUN_DISTANCE),
    moonPosition: sky.moonDirection.clone().multiplyScalar(MOON_DISTANCE),
    focus,
    aspect: 1440 / 900,
    fovDeg: 40,
  };
}

describe('chooseOpeningView', () => {
  it('keeps the user’s region on the visible hemisphere', () => {
    const focus = { latDeg: -34.6, lonDeg: -58.4 };
    const i = input('2026-12-18T01:45:00Z', focus);
    const view = chooseOpeningView(i);
    const focusDir = geographicToEarthLocal(focus.latDeg, focus.lonDeg).applyAxisAngle(
      UP,
      i.earthRotationRad,
    );
    expect(view.position.clone().normalize().dot(focusDir)).toBeGreaterThan(0.5);
  });

  it('brings the Sun into view when the geometry allows it', () => {
    // Late evening in Buenos Aires: the Sun is just behind the western limb.
    const view = chooseOpeningView(input('2026-12-18T01:48:00Z', { latDeg: 0, lonDeg: -45 }));
    expect(view.sunInView).toBe(true);
  });

  it('backs off on portrait screens so the globe fits the width', () => {
    const i = input('2026-12-18T01:48:00Z', { latDeg: 0, lonDeg: -45 });
    const landscape = chooseOpeningView(i).position.length();
    const portrait = chooseOpeningView({ ...i, aspect: 0.46 }).position.length();
    expect(portrait).toBeGreaterThan(landscape * 1.5);
  });

  it('stays outside the Earth and within zoom limits', () => {
    const view = chooseOpeningView(input('2026-06-21T12:00:00Z', { latDeg: 51.5, lonDeg: 0 }));
    expect(view.position.length()).toBeGreaterThan(1.25);
    expect(view.position.length()).toBeLessThan(14);
  });
});
