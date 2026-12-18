import { describe, expect, it } from 'vitest';
import { colorFromBV } from './starColor';

describe('colorFromBV', () => {
  it('renders hot stars blue-white and cool stars orange', () => {
    const [rHot, , bHot] = colorFromBV(-0.2);
    const [rCool, , bCool] = colorFromBV(1.6);
    expect(bHot).toBeGreaterThan(rHot - 0.05);
    expect(rCool).toBe(1);
    expect(bCool).toBeLessThan(0.6);
  });

  it('stays within [0, 1]', () => {
    for (let bv = -0.4; bv <= 2; bv += 0.1) {
      for (const c of colorFromBV(bv)) {
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThanOrEqual(1);
      }
    }
  });
});
