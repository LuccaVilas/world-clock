import { DataTexture, NearestFilter, RedFormat, UnsignedByteType } from 'three';

/** Region ids in regions.png are index + 1, with 0 meaning "none", so 256 slots suffice. */
export const HIGHLIGHT_SLOTS = 256;
/** Neighbours of the selection are drawn at 35% of its strength. */
export const NEIGHBOR_STRENGTH = 0.35;

/** Per-id strength (0–255) for one layer: the selection at full, its neighbours dimmer. */
export function highlightValues(selected: number | null, neighbors: readonly number[] = []) {
  const values = new Uint8Array(HIGHLIGHT_SLOTS);
  if (selected === null) return values;
  for (const n of neighbors) {
    if (n >= 0 && n + 1 < HIGHLIGHT_SLOTS) values[n + 1] = Math.round(255 * NEIGHBOR_STRENGTH);
  }
  if (selected >= 0 && selected + 1 < HIGHLIGHT_SLOTS) values[selected + 1] = 255;
  return values;
}

/** A 256×1 lookup texture the Earth shader indexes with a region id. */
export function createHighlightTexture(): DataTexture {
  const texture = new DataTexture(
    new Uint8Array(HIGHLIGHT_SLOTS),
    HIGHLIGHT_SLOTS,
    1,
    RedFormat,
    UnsignedByteType,
  );
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Writes new strengths into a lookup texture and schedules its upload. */
export function applyHighlight(texture: DataTexture, values: Uint8Array): void {
  const data = texture.image.data;
  if (data) data.set(values);
  texture.needsUpdate = true;
}
