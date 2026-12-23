import { formatUtcOffset, zoneSnapshot } from '@world-clock/core';
import { useSimulation } from '../../simulation/store';
import { useNow } from '../../simulation/useNow';
import { cityFromTimeZone } from './format';
import styles from './Hud.module.css';

const pad = (n: number) => String(n).padStart(2, '0');

export function Hud() {
  const now = useNow();
  const clockSource = useSimulation((s) => s.clockSource);
  const anchor = useSimulation((s) => s.cameraAnchor);
  const setAnchor = useSimulation((s) => s.setCameraAnchor);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zone = zoneSnapshot(timeZone, now);
  const { hour, minute, second } = zone.local;

  return (
    <>
      <section className={`${styles.panel} ${styles.me}`} aria-label="Tu hora local">
        <span>{cityFromTimeZone(timeZone)}</span>
        <time className={styles.mono} dateTime={new Date(now).toISOString()}>
          {pad(hour)}:{pad(minute)}:{pad(second)}
        </time>
        <span className={styles.muted}>{formatUtcOffset(zone.offsetMinutes)}</span>
      </section>

      <section className={`${styles.panel} ${styles.status}`} aria-label="Estado de la simulación">
        <span className={styles.live} data-source={clockSource}>
          <i aria-hidden="true" />
          {clockSource === 'server'
            ? 'Tiempo real'
            : clockSource === 'host'
              ? 'Tiempo real · reloj del dispositivo'
              : 'Sincronizando…'}
        </span>
        <button
          type="button"
          className={styles.button}
          aria-pressed={anchor === 'earth'}
          onClick={() => {
            setAnchor(anchor === 'earth' ? 'space' : 'earth');
          }}
        >
          {anchor === 'earth' ? 'Cámara fija a la Tierra' : 'Cámara fija en el espacio'}
        </button>
      </section>

      <p className={`${styles.panel} ${styles.notice}`}>
        Sol y Luna en su dirección real, a distancia comprimida para que entren en pantalla.
      </p>
    </>
  );
}
