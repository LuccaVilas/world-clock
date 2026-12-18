const number = new Intl.NumberFormat('es', { maximumFractionDigits: 2, minimumFractionDigits: 2 });

/** "34,60° S · 58,38° O" */
export function formatCoordinates(latDeg: number, lonDeg: number): string {
  const lat = `${number.format(Math.abs(latDeg))}° ${latDeg < 0 ? 'S' : 'N'}`;
  const lon = `${number.format(Math.abs(lonDeg))}° ${lonDeg < 0 ? 'O' : 'E'}`;
  return `${lat} · ${lon}`;
}

/** Offset of a place relative to the user, e.g. "3 h más que vos", "30 min menos que vos". */
export function describeDifference(minutes: number): string {
  if (minutes === 0) return 'Misma hora que vos';
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const amount = [h ? `${String(h)} h` : '', m ? `${String(m)} min` : ''].filter(Boolean).join(' ');
  return `${amount} ${minutes > 0 ? 'más' : 'menos'} que vos`;
}

/** Sea zones ("Etc/GMT+2") use nautical time: 15° bands with the POSIX sign inverted. */
export const isNauticalZone = (tzid: string) => /^Etc\/GMT[+-]\d+$/.test(tzid);

/** Day relative to the user: "mañana", "ayer" or nothing. */
export function describeDay(dayDifference: number): string | null {
  if (dayDifference > 0) return 'mañana';
  if (dayDifference < 0) return 'ayer';
  return null;
}
