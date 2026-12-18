/** Absolute URL of an API path. VITE_API_URL is empty in development (Vite proxies /v1). */
export function apiUrl(path: string): string {
  return `${import.meta.env.VITE_API_URL ?? ''}${path}`;
}
