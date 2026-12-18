import { useThree } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import type { BufferGeometry } from 'three';
import { BORDER_LINE_COLOR, ZONE_COLOR } from './colors';
import { segmentsToGeometry } from './geometry';
import { regions } from './regions';
import { useSelection } from './selection';

interface BorderGeometry {
  timeZones: BufferGeometry;
  countries: BufferGeometry;
}

/**
 * Time-zone boundaries (amber, where the clock actually changes, date line included) and
 * political borders (pale, thinner): two separate layers from two separate datasets.
 */
export function Borders() {
  const invalidate = useThree((s) => s.invalidate);
  const layers = useSelection((s) => s.layers);
  const [geometry, setGeometry] = useState<BorderGeometry | null>(null);

  useEffect(() => {
    const run = { cancelled: false };
    let built: BorderGeometry | null = null;
    regions()
      .borders()
      .then(({ timeZones, countries }) => {
        if (run.cancelled) return;
        built = {
          timeZones: segmentsToGeometry(timeZones),
          countries: segmentsToGeometry(countries),
        };
        setGeometry(built);
        invalidate();
      })
      .catch((error: unknown) => {
        console.error(error);
      });
    return () => {
      run.cancelled = true;
      built?.timeZones.dispose();
      built?.countries.dispose();
    };
  }, [invalidate]);

  useEffect(() => {
    invalidate();
  }, [layers, invalidate]);

  if (!geometry) return null;
  return (
    <>
      <lineSegments geometry={geometry.countries} visible={layers.borders} renderOrder={1}>
        <lineBasicMaterial
          color={BORDER_LINE_COLOR}
          transparent
          opacity={0.32}
          depthWrite={false}
        />
      </lineSegments>
      <lineSegments geometry={geometry.timeZones} visible={layers.timeZones} renderOrder={2}>
        <lineBasicMaterial color={ZONE_COLOR} transparent opacity={0.55} depthWrite={false} />
      </lineSegments>
    </>
  );
}
