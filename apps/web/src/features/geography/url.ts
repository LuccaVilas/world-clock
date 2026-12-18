/** Shareable links: "?lat=-34.6037&lon=-58.3816" selects that place when the page opens. */

export function parsePlaceParams(search: string): { latDeg: number; lonDeg: number } | null {
  const params = new URLSearchParams(search);
  const lat = Number(params.get('lat'));
  const lon = Number(params.get('lon'));
  if (!params.has('lat') || !params.has('lon')) return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { latDeg: lat, lonDeg: lon };
}

/** Same query string with the place set (4 decimals ≈ 11 m) or removed. */
export function withPlaceParams(
  search: string,
  place: { latDeg: number; lonDeg: number } | null,
): string {
  const params = new URLSearchParams(search);
  if (place) {
    params.set('lat', place.latDeg.toFixed(4));
    params.set('lon', place.lonDeg.toFixed(4));
  } else {
    params.delete('lat');
    params.delete('lon');
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}
