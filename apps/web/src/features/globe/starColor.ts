/**
 * Approximate star colour from the B−V colour index (blue-white to orange-red),
 * after Ballesteros' temperature formula and a blackbody tint.
 */
export function colorFromBV(bv: number): [number, number, number] {
  const t = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
  const r = t < 6600 ? 1 : Math.min(1, 1.29 * Math.pow(t / 100 - 60, -0.1332));
  const g =
    t < 6600
      ? Math.min(1, Math.max(0, 0.39 * Math.log(t / 100) - 0.634))
      : Math.min(1, 1.13 * Math.pow(t / 100 - 60, -0.0755));
  const b =
    t >= 6600 ? 1 : t < 1900 ? 0 : Math.min(1, Math.max(0, 0.543 * Math.log(t / 100 - 10) - 1.196));
  return [r, g, b];
}
