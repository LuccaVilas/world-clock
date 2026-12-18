import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import {
  AdditiveBlending,
  BackSide,
  Color,
  type Group,
  type Mesh,
  Texture,
  Vector2,
  Vector3,
} from 'three';
import { Borders } from '../geography/Borders';
import { COUNTRY_COLOR, ZONE_COLOR } from '../geography/colors';
import { applyHighlight, createHighlightTexture, highlightValues } from '../geography/highlight';
import { useSelection } from '../geography/selection';
import { earthLocalToGeographic } from './frames';
import atmosphereFrag from './shaders/atmosphere.frag.glsl?raw';
import atmosphereVert from './shaders/atmosphere.vert.glsl?raw';
import earthFrag from './shaders/earth.frag.glsl?raw';
import earthVert from './shaders/earth.vert.glsl?raw';
import { useProgressiveTexture } from './textures';
import type { SkyRef } from './useSky';

const PLACEHOLDER = new Texture();
/** A pointer that moved more than this many pixels was dragging the globe, not clicking. */
const CLICK_TOLERANCE_PX = 5;

interface EarthProps {
  sky: SkyRef;
  /** Called with the geographic point under a click (not a drag). */
  onPick?: (latDeg: number, lonDeg: number) => void;
}

export function Earth({ sky, onPick }: EarthProps) {
  const group = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  const regionMap = useProgressiveTexture(['/data/regions.png'], { data: true });
  const [zoneHighlight] = useState(createHighlightTexture);
  const [countryHighlight] = useState(createHighlightTexture);
  const day = useProgressiveTexture([
    '/textures/earth-day-1024.webp',
    '/textures/earth-day-4096.webp',
  ]);
  const lights = useProgressiveTexture(
    ['/textures/earth-lights-1024.webp', '/textures/earth-lights-4096.webp'],
    { srgb: false },
  );
  const water = useProgressiveTexture(['/textures/earth-water-2048.webp'], { srgb: false });

  // One direction vector shared by both shaders, updated in place every frame.
  const [sunDirection] = useState(() => new Vector3(1, 0, 0));
  const [earthUniforms] = useState(() => ({
    uDayMap: { value: PLACEHOLDER },
    uLightsMap: { value: PLACEHOLDER },
    uWaterMap: { value: PLACEHOLDER },
    uSunDirection: { value: sunDirection },
    uRegionMap: { value: PLACEHOLDER },
    uZoneHighlight: { value: zoneHighlight },
    uCountryHighlight: { value: countryHighlight },
    uZoneColor: { value: new Color(ZONE_COLOR) },
    uCountryColor: { value: new Color(COUNTRY_COLOR) },
    // Size of regions.png, fixed by packages/data/scripts/geography.ts.
    uRegionTexel: { value: new Vector2(1 / 4096, 1 / 2048) },
  }));
  const [atmosphereUniforms] = useState(() => ({ uSunDirection: { value: sunDirection } }));

  // Push the selection into the shader's lookup textures; no React re-render involved.
  useEffect(() => {
    const apply = () => {
      const { selection, layers } = useSelection.getState();
      const zone = layers.timeZones && selection?.zone ? selection.zone.group : null;
      const country = layers.borders && selection?.country ? selection.country.index : null;
      applyHighlight(zoneHighlight, highlightValues(zone, selection?.groupNeighbors));
      applyHighlight(countryHighlight, highlightValues(country));
      invalidate();
    };
    apply();
    return useSelection.subscribe(apply);
  }, [zoneHighlight, countryHighlight, invalidate]);

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!onPick || !mesh.current || event.delta > CLICK_TOLERANCE_PX) return;
    event.stopPropagation();
    const local = mesh.current.worldToLocal(event.point.clone());
    const { latDeg, lonDeg } = earthLocalToGeographic(local);
    onPick(latDeg, lonDeg);
  };

  useFrame(() => {
    const state = sky.current;
    if (!state || !group.current) return;
    group.current.rotation.y = state.earthRotationRad;
    sunDirection.copy(state.sunDirection);
  });

  return (
    <>
      <group ref={group} name="earth">
        <mesh ref={mesh} visible={day !== null} onClick={handleClick}>
          <sphereGeometry args={[1, 192, 96]} />
          <shaderMaterial
            vertexShader={earthVert}
            fragmentShader={earthFrag}
            uniforms={earthUniforms}
            uniforms-uDayMap-value={day ?? PLACEHOLDER}
            uniforms-uLightsMap-value={lights ?? PLACEHOLDER}
            uniforms-uWaterMap-value={water ?? PLACEHOLDER}
            uniforms-uRegionMap-value={regionMap ?? PLACEHOLDER}
          />
        </mesh>
        <Borders />
      </group>
      <mesh scale={1.035}>
        <sphereGeometry args={[1, 128, 64]} />
        <shaderMaterial
          vertexShader={atmosphereVert}
          fragmentShader={atmosphereFrag}
          uniforms={atmosphereUniforms}
          side={BackSide}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
    </>
  );
}
