import { describe, expect, it } from 'vitest';
import { segmentsToGeometry } from './geometry';

describe('segmentsToGeometry', () => {
  it('drapes lon/lat pairs on a sphere just above the surface', () => {
    const geometry = segmentsToGeometry(Float32Array.from([0, 0, 90, 0, 0, 90, 0, -90]));
    const p = geometry.getAttribute('position');
    expect(p.count).toBe(4);
    // lon 0 → +X, 90°E → −Z, north pole → +Y.
    expect(p.getX(0)).toBeCloseTo(1.0015, 6);
    expect(p.getZ(1)).toBeCloseTo(-1.0015, 6);
    expect(p.getY(2)).toBeCloseTo(1.0015, 6);
    expect(p.getY(3)).toBeCloseTo(-1.0015, 6);
  });
});
