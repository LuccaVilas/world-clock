import {
  Body,
  GeoVector,
  Illumination,
  MakeTime,
  MoonPhase,
  RotateVector,
  Rotation_EQJ_EQD,
} from 'astronomy-engine';
import { RAD, normalizeDegrees } from './angles';
import { type EquatorialPosition, type GeoPoint, subPoint } from './sun';

const KM_PER_AU = 149_597_870.7;

export interface MoonState extends EquatorialPosition {
  distanceKm: number;
  /** Point on Earth where the Moon is at the zenith. */
  sublunar: GeoPoint;
  /** Fraction of the disc lit by the Sun, as seen from Earth, [0, 1]. */
  illuminatedFraction: number;
  /** Ecliptic elongation from the Sun: 0 new, 90 first quarter, 180 full, 270 last quarter. */
  phaseDeg: number;
  waxing: boolean;
}

/**
 * Apparent geocentric position and phase of the Moon.
 *
 * The lunar orbit needs hundreds of periodic terms for arc-minute accuracy, so it is
 * computed with astronomy-engine (MIT, validated against NASA JPL Horizons) instead of
 * a hand-rolled truncated series. Its position is independent of the Sun's.
 */
export function moonState(instantMs: number): MoonState {
  const time = MakeTime(new Date(instantMs));
  const v = RotateVector(Rotation_EQJ_EQD(time), GeoVector(Body.Moon, time, true));
  const r = Math.hypot(v.x, v.y, v.z);
  const position: EquatorialPosition = {
    rightAscensionDeg: normalizeDegrees(Math.atan2(v.y, v.x) * RAD),
    declinationDeg: Math.asin(v.z / r) * RAD,
  };
  const phaseDeg = MoonPhase(time);
  return {
    ...position,
    distanceKm: r * KM_PER_AU,
    sublunar: subPoint(position, instantMs),
    illuminatedFraction: Illumination(Body.Moon, time).phase_fraction,
    phaseDeg,
    waxing: phaseDeg < 180,
  };
}
