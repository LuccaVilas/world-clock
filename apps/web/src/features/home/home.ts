import { create } from 'zustand';

/** The user's own place: the origin of distances and of "more/less than you". */
export interface Home {
  label: string;
  latDeg: number;
  lonDeg: number;
  timeZone: string;
}

const STORAGE_KEY = 'world-clock.home';

function isTimeZone(id: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: id });
    return true;
  } catch {
    return false;
  }
}

export function parseHome(raw: string | null): Home | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Home>;
    if (
      typeof v.label === 'string' &&
      typeof v.latDeg === 'number' &&
      typeof v.lonDeg === 'number' &&
      typeof v.timeZone === 'string' &&
      isTimeZone(v.timeZone) &&
      Math.abs(v.latDeg) <= 90 &&
      Math.abs(v.lonDeg) <= 180
    ) {
      return { label: v.label, latDeg: v.latDeg, lonDeg: v.lonDeg, timeZone: v.timeZone };
    }
  } catch {
    // Corrupt value: start over.
  }
  return null;
}

function read(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

interface HomeState {
  home: Home | null;
  /** True once the user confirmed or chose a home; the welcome is not shown again. */
  confirmed: boolean;
  /** The next search result chosen becomes home (from the welcome card). */
  choosing: boolean;
  setHome: (home: Home) => void;
  setChoosing: (choosing: boolean) => void;
}

export const useHome = create<HomeState>()((set) => {
  const home = parseHome(read());
  return {
    home,
    confirmed: home !== null,
    choosing: false,
    setChoosing: (choosing) => {
      set({ choosing });
    },
    setHome: (next) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Private mode: keep it for this visit.
      }
      set({ home: next, confirmed: true, choosing: false });
    },
  };
});

/** The zone that "you" means: the confirmed home's, else the device's. */
export function useMyTimeZone(): string {
  const home = useHome((s) => s.home);
  return home?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
}
