import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { framingPosition, targetWorldPosition } from './flyTo';

describe('framingPosition', () => {
  const angleSeen = (camera: Vector3, object: Vector3) =>
    (object.clone().sub(camera).angleTo(camera.clone().negate()) * 180) / Math.PI;

  it('frames the Moon off-centre, in front of the Earth', () => {
    const moon = new Vector3(0, 0.3, -4);
    const camera = framingPosition(moon, 6, 12);
    expect(camera.length()).toBeCloseTo(6, 9);
    expect(angleSeen(camera, moon)).toBeCloseTo(12, 0);
  });

  it('puts the Sun beside the Earth, never behind it', () => {
    const sun = new Vector3(40, 0, 0);
    const camera = framingPosition(sun, 5, 16);
    const earthRadiusDeg = (Math.asin(1 / 5) * 180) / Math.PI;
    expect(angleSeen(camera, sun)).toBeGreaterThan(earthRadiusDeg);
    expect(angleSeen(camera, sun)).toBeCloseTo(16, 0);
    // The camera ends up on the night side, looking back towards the Sun.
    expect(camera.x).toBeLessThan(0);
  });

  it('copes with an object straight above the pole', () => {
    const camera = framingPosition(new Vector3(0, 10, 0), 5, 10);
    expect(camera.length()).toBeCloseTo(5, 9);
  });
});

describe('targetWorldPosition', () => {
  it('returns space targets unchanged and rotates places with the Earth', () => {
    const p = new Vector3(1, 2, 3);
    expect(targetWorldPosition({ kind: 'space', position: p }, 1).equals(p)).toBe(true);
    const place = targetWorldPosition(
      { kind: 'place', latDeg: 0, lonDeg: 0, distance: 2 },
      Math.PI / 2,
    );
    // Longitude 0 starts on +X; a quarter turn about +Y moves it to −Z.
    expect(place.x).toBeCloseTo(0, 9);
    expect(place.z).toBeCloseTo(-2, 9);
  });
});
