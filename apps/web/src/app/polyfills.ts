/** Loads the Temporal polyfill only on engines without native support. */
export async function loadPolyfills(): Promise<void> {
  if (!('Temporal' in globalThis)) {
    await import('temporal-polyfill/global');
  }
}
