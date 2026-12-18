import 'temporal-polyfill/global';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { useLanguage } from './i18n/i18n';

afterEach(() => {
  cleanup();
});

// Components default to the browser language; tests are written against the Spanish copy.
beforeEach(() => {
  useLanguage.setState({ lang: 'es' });
});
