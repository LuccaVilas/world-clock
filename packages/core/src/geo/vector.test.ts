import { describe, expect, it } from 'vitest';
import { angularDistanceDeg, toUnitVector } from './vector';

describe('toUnitVector', () => {
  it('maps the reference points to the axes', () => {
    const v = toUnitVector({ latDeg: 0, lonDeg: 0 });
    expect(v.x).toBeCloseTo(1);
    expect(toUnitVector({ latDeg: 0, lonDeg: 90 }).y).toBeCloseTo(1);
    expect(toUnitVector({ latDeg: 90, lonDeg: 0 }).z).toBeCloseTo(1);
  });
});

describe('angularDistanceDeg', () => {
  it('measures great-circle angles', () => {
    expect(angularDistanceDeg({ latDeg: 0, lonDeg: 0 }, { latDeg: 0, lonDeg: 90 })).toBeCloseTo(90);
    expect(angularDistanceDeg({ latDeg: 90, lonDeg: 0 }, { latDeg: -90, lonDeg: 0 })).toBeCloseTo(
      180,
    );
    expect(angularDistanceDeg({ latDeg: 10, lonDeg: 10 }, { latDeg: 10, lonDeg: 10 })).toBe(0);
  });
});
