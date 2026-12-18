import { create } from 'zustand';
import { type Language, type MessageKey, catalogues } from './messages';

export type { Language, MessageKey };

const STORAGE_KEY = 'world-clock.lang';

/** Saved choice, else the browser's preference: Spanish for any "es-*", English otherwise. */
export function initialLanguage(saved: string | null, preferred: readonly string[]): Language {
  if (saved === 'es' || saved === 'en') return saved;
  return preferred.some((l) => l.toLowerCase().startsWith('es')) ? 'es' : 'en';
}

function readSaved(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Replaces {name} placeholders. Unknown placeholders are left visible, to be noticed. */
export function interpolate(template: string, params: Record<string, string | number> = {}) {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export function translate(
  lang: Language,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  return interpolate(catalogues[lang][key], params);
}

interface LanguageState {
  lang: Language;
  setLang: (lang: Language) => void;
}

export const useLanguage = create<LanguageState>()((set) => ({
  lang: initialLanguage(readSaved(), typeof navigator === 'undefined' ? [] : navigator.languages),
  setLang: (lang) => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Private mode: the choice lasts for this visit only.
    }
    document.documentElement.lang = lang;
    set({ lang });
  },
}));

/** The translator for the current language; re-renders when the language changes. */
export function useT() {
  const lang = useLanguage((s) => s.lang);
  return (key: MessageKey, params?: Record<string, string | number>) =>
    translate(lang, key, params);
}
