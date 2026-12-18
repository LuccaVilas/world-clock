/// <reference types="temporal-polyfill/types/global" />

/**
 * Returns the host's `Temporal` implementation.
 *
 * The core never bundles a polyfill: the application loads `temporal-polyfill/global`
 * only on engines without native support, so modern browsers download nothing extra.
 */
export function getTemporal(): typeof Temporal {
  if (typeof Temporal === 'undefined') {
    throw new Error(
      'Temporal is not available. Load "temporal-polyfill/global" before using @world-clock/core.',
    );
  }
  return Temporal;
}
