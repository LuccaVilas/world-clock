import { Suspense, lazy, useEffect } from 'react';
import { LayerToggles } from '../features/geography/LayerToggles';
import { SelectionCard } from '../features/geography/SelectionCard';
import { Hud } from '../features/hud/Hud';
import { synchroniseClock } from '../simulation/clockSync';
import { useSimulation } from '../simulation/store';
import styles from './App.module.css';
import { ErrorBoundary } from './ErrorBoundary';

// The 3D scene is the heaviest part of the app; load it in parallel with the first paint.
const GlobeCanvas = lazy(() =>
  import('../features/globe/GlobeCanvas').then((m) => ({ default: m.GlobeCanvas })),
);

const TIME_ENDPOINT = `${import.meta.env.VITE_API_URL ?? ''}/v1/time`;

export function App() {
  const setClock = useSimulation((s) => s.setClock);

  useEffect(() => {
    let cancelled = false;
    void synchroniseClock({ endpoint: TIME_ENDPOINT }).then(({ clock, source }) => {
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
        <ErrorBoundary
          fallback={
            <p className={styles.fallback} role="alert">
              Tu navegador no pudo mostrar el globo 3D. Probá con una versión reciente de Chrome,
              Edge, Firefox o Safari con aceleración gráfica activada.
            </p>
          }
        >
          <Suspense fallback={null}>
            <GlobeCanvas />
          </Suspense>
        </ErrorBoundary>
      </div>
      <ErrorBoundary fallback={null}>
        <Hud />
        <LayerToggles />
        <SelectionCard />
      </ErrorBoundary>
    </main>
  );
}
