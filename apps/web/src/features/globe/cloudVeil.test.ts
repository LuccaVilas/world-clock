import { describe, expect, it } from 'vitest';
import { VEIL_MAX_OPACITY, veilBand, veilOpacity, veilZoom } from './cloudVeil';

describe('cloud veil', () => {
  it('is absent far from the surface and right at the closest zoom', () => {
    expect(veilBand(4)).toBe(0);
    expect(veilBand(1.2)).toBe(0);
    expect(veilBand(0.15)).toBe(0);
  });

  it('is fully present in the band just above the surface', () => {
    expect(veilBand(0.4)).toBe(1);
    expect(veilBand(0.6)).toBe(1);
  });

  it('only shows while the camera moves', () => {
    expect(veilOpacity(0.5, 0)).toBe(0);
    expect(veilOpacity(0.5, 0.175)).toBeCloseTo(VEIL_MAX_OPACITY / 2, 9);
    expect(veilOpacity(0.5, -5)).toBe(VEIL_MAX_OPACITY);
    expect(veilOpacity(3, 5)).toBe(0);
  });

  it('zooms one octave per halving of the altitude', () => {
    expect(veilZoom(0.25) - veilZoom(0.5)).toBeCloseTo(1.5, 9);
    expect(Number.isFinite(veilZoom(0))).toBe(true);
  });
});
