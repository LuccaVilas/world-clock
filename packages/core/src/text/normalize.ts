/**
 * Search key for a name: lower case, accents removed, punctuation collapsed to single spaces.
 * "São Paulo" → "sao paulo", "Saint-Étienne" → "saint etienne", "Nueva  York" → "nueva york".
 * Shared by the data pipeline (which imports this file directly, so it has no imports) and
 * the API, so both sides build identical keys.
 */
export function normalizeName(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
