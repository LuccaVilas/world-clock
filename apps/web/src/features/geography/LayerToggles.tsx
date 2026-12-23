import { type MessageKey, useT } from '../../i18n/i18n';
import styles from './Geography.module.css';
import { type Layers, useSelection } from './selection';

const LABELS: Record<keyof Layers, { label: MessageKey; swatch: string }> = {
  timeZones: { label: 'layers.timeZones', swatch: styles.swatchZone ?? '' },
  borders: { label: 'layers.borders', swatch: styles.swatchBorder ?? '' },
};

/** Show or hide each map layer; the swatches double as the legend. */
export function LayerToggles() {
  const t = useT();
  const layers = useSelection((s) => s.layers);
  const toggle = useSelection((s) => s.toggleLayer);
  return (
    <section className={`${styles.panel} ${styles.layers}`} aria-label={t('layers.region')}>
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
          {t(LABELS[key].label)}
        </button>
      ))}
    </section>
  );
}
