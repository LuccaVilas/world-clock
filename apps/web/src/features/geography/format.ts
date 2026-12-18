import { type Language, translate } from '../../i18n/i18n';

const numberFormat = (lang: Language, digits: number) =>
  new Intl.NumberFormat(lang, { maximumFractionDigits: digits, minimumFractionDigits: digits });

/** "34,60° S · 58,38° O" in Spanish, "34.60° S · 58.38° W" in English. */
export function formatCoordinates(latDeg: number, lonDeg: number, lang: Language = 'es') {
  const n = numberFormat(lang, 2);
  const west = lang === 'es' ? 'O' : 'W';
  const lat = `${n.format(Math.abs(latDeg))}° ${latDeg < 0 ? 'S' : 'N'}`;
  const lon = `${n.format(Math.abs(lonDeg))}° ${lonDeg < 0 ? west : 'E'}`;
  return `${lat} · ${lon}`;
}

/** "3 h", "5 h 45 min", "30 min". */
export function formatDuration(minutes: number): string {
  const abs = Math.abs(Math.round(minutes));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return (
    [h ? `${String(h)} h` : '', m ? `${String(m)} min` : ''].filter(Boolean).join(' ') || '0 min'
  );
}

/** Offset of a place relative to the user, e.g. "3 h más que vos". */
export function describeDifference(minutes: number, lang: Language = 'es'): string {
  if (minutes === 0) return translate(lang, 'place.same');
  return translate(lang, minutes > 0 ? 'place.ahead' : 'place.behind', {
    amount: formatDuration(minutes),
  });
}

/** Sea zones ("Etc/GMT+2") use nautical time: 15° bands with the POSIX sign inverted. */
export const isNauticalZone = (tzid: string) => /^Etc\/GMT[+-]\d+$/.test(tzid);

/** Day relative to the user: "mañana", "ayer" or nothing. */
export function describeDay(dayDifference: number, lang: Language = 'es'): string | null {
  if (dayDifference > 0) return translate(lang, 'place.tomorrow');
  if (dayDifference < 0) return translate(lang, 'place.yesterday');
  return null;
}

/** Kilometres with the locale's grouping, e.g. "10.041" in Spanish, "10,041" in English. */
export function formatKm(km: number, lang: Language = 'es'): string {
  return numberFormat(lang, km < 10 ? 1 : 0).format(km);
}
