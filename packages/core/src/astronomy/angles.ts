export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;

/** Wraps an angle to [0, 360). */
export function normalizeDegrees(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

/** Wraps a longitude to [−180, 180). */
export function normalizeLongitude(deg: number): number {
  return normalizeDegrees(deg + 180) - 180;
}

export const sinDeg = (deg: number) => Math.sin(deg * DEG);
export const cosDeg = (deg: number) => Math.cos(deg * DEG);
