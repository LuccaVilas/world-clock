import styles from './Geography.module.css';
import { type Layers, useSelection } from './selection';

const LABELS: Record<keyof Layers, { label: string; swatch: string }> = {
  timeZones: { label: 'Zonas horarias', swatch: styles.swatchZone ?? '' },
  borders: { label: 'Fronteras políticas', swatch: styles.swatchBorder ?? '' },
};

/** Show or hide each map layer; the swatches double as the legend. */
export function LayerToggles() {
  const layers = useSelection((s) => s.layers);
  const toggle = useSelection((s) => s.toggleLayer);
  return (
    <section className={`${styles.panel} ${styles.layers}`} aria-label="Capas del mapa">
      {(Object.keys(LABELS) as (keyof Layers)[]).map((key) => (
        <button
          key={key}
          type="button"
          className={styles.toggle}
          aria-pressed={layers[key]}
          onClick={() => {
            toggle(key);
          }}
        >
          <i className={LABELS[key].swatch} aria-hidden="true" />
          {LABELS[key].label}
        </button>
      ))}
    </section>
  );
}
