import { Suspense, lazy, useEffect } from 'react';
import { LayerToggles } from '../features/geography/LayerToggles';
import { PlacePanel } from '../features/geography/PlacePanel';
import { SearchBox } from '../features/search/SearchBox';
import { Welcome } from '../features/home/Welcome';
import { FlyButtons } from '../features/globe/FlyButtons';
import { Hud } from '../features/hud/Hud';
import { synchroniseClockOnce } from '../simulation/clockSync';
import { useSimulation } from '../simulation/store';
import { apiUrl } from './api';
import styles from './App.module.css';
import { ErrorBoundary } from './ErrorBoundary';
import { GlobeFallback } from './GlobeFallback';

// The 3D scene is the heaviest part of the app; load it in parallel with the first paint.
const GlobeCanvas = lazy(() =>
  import('../features/globe/GlobeCanvas').then((m) => ({ default: m.GlobeCanvas })),
);

const TIME_ENDPOINT = apiUrl('/v1/time');

export function App() {
  const setClock = useSimulation((s) => s.setClock);

  useEffect(() => {
    let cancelled = false;
    void synchroniseClockOnce({ endpoint: TIME_ENDPOINT }).then(({ clock, source }) => {
      if (!cancelled) setClock(clock, source);
    });
    return () => {
      cancelled = true;
    };
  }, [setClock]);

  return (
    <main className={styles.shell}>
      <h1 className="visually-hidden">World Clock</h1>
      <div className={styles.globe}>
        <ErrorBoundary fallback={(error, retry) => <GlobeFallback error={error} retry={retry} />}>
          <Suspense fallback={null}>
            <GlobeCanvas />
          </Suspense>
        </ErrorBoundary>
      </div>
      <ErrorBoundary fallback={null}>
        <Hud />
        <SearchBox />
        <LayerToggles />
        <FlyButtons />
        <PlacePanel />
        <Welcome />
      </ErrorBoundary>
    </main>
  );
}
