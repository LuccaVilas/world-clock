import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { loadPolyfills } from './app/polyfills';
import { useLanguage } from './i18n/i18n';
import './styles/global.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found');

await loadPolyfills();
document.documentElement.lang = useLanguage.getState().lang;

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
