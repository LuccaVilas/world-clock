/**
 * When the cloud veil shows. Only while the camera is moving through the band of altitudes
 * just above the surface; never as a static layer.
 */
export const VEIL_BAND = { fadeInLow: 0.2, fullLow: 0.3, fullHigh: 0.7, fadeOutHigh: 1.1 };
/** Altitude change (Earth radii per second) at which the veil reaches full strength. */
export const VEIL_FULL_SPEED = 0.35;
export const VEIL_MAX_OPACITY = 0.95;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 0–1 presence of the veil at an altitude above the surface (Earth radii). */
export function veilBand(altitude: number): number {
  const { fadeInLow, fullLow, fullHigh, fadeOutHigh } = VEIL_BAND;
  return (
    smoothstep(fadeInLow, fullLow, altitude) * (1 - smoothstep(fullHigh, fadeOutHigh, altitude))
  );
}

/** Opacity for an altitude and a (smoothed) vertical speed in Earth radii per second. */
export function veilOpacity(altitude: number, speed: number): number {
  return VEIL_MAX_OPACITY * veilBand(altitude) * Math.min(1, Math.abs(speed) / VEIL_FULL_SPEED);
}

/** Endless zoom coordinate: one unit per halving of the altitude. */
export const veilZoom = (altitude: number) => -Math.log2(Math.max(1e-3, altitude)) * 1.5;
