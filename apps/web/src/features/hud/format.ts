/** "America/Argentina/Buenos_Aires" → "Buenos Aires". */
export function cityFromTimeZone(timeZone: string): string {
  const last = timeZone.split('/').at(-1) ?? timeZone;
  return last.replaceAll('_', ' ');
}
