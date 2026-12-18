import { useT } from '../../i18n/i18n';
import { useSimulation } from '../../simulation/store';
import styles from '../geography/Geography.module.css';
import { activeCamera, flyToSpace, framingPosition } from './flyTo';
import { computeSkyState } from './frames';
import { MOON_DISTANCE, SUN_DISTANCE } from './scale';

/** One click to look at the real Sun or Moon, wherever they are at this moment. */
export function FlyButtons() {
  const t = useT();
  const go = (body: 'sun' | 'moon') => {
    const camera = activeCamera.current;
    if (!camera) return;
    const sky = computeSkyState(useSimulation.getState().clock.now());
    const position =
      body === 'sun'
        ? // From the night side, the Sun just beside the Earth's limb.
          framingPosition(sky.sunDirection.clone().multiplyScalar(SUN_DISTANCE), 5, 16)
        : // Past the Moon, with the Earth behind it.
          framingPosition(sky.moonDirection.clone().multiplyScalar(MOON_DISTANCE), 5.2, 9);
    flyToSpace(camera, position);
  };
  return (
    <section className={`${styles.panel} ${styles.fly}`} aria-label={t('fly.region')}>
      <button
        type="button"
        className={styles.toggle}
        title={t('fly.sunLabel')}
        onClick={() => {
          go('sun');
        }}
      >
        <i className={styles.sunDot} aria-hidden="true" />
        {t('fly.sun')}
      </button>
      <button
        type="button"
        className={styles.toggle}
        title={t('fly.moonLabel')}
        onClick={() => {
          go('moon');
        }}
      >
        <i className={styles.moonDot} aria-hidden="true" />
        {t('fly.moon')}
      </button>
    </section>
  );
}
