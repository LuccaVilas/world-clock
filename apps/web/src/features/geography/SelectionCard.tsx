import {
  calendarDayDifference,
  formatUtcOffset,
  offsetDifferenceMinutes,
  zoneSnapshot,
} from '@world-clock/core';
import { useEffect } from 'react';
import { useNow } from '../../simulation/useNow';
import { cityFromTimeZone } from '../hud/format';
import { describeDay, describeDifference, formatCoordinates, isNauticalZone } from './format';
import styles from './Geography.module.css';
import { useSelection } from './selection';

const pad = (n: number) => String(n).padStart(2, '0');

/** What you clicked: the country (political) and the time zone (legal clock), side by side. */
export function SelectionCard() {
  const selection = useSelection((s) => s.selection);
  const select = useSelection((s) => s.select);
  const now = useNow();

  useEffect(() => {
    if (!selection) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') select(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [selection, select]);

  if (!selection) return null;
  const { zone, country, latDeg, lonDeg } = selection;
  const mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const snapshot = zone ? zoneSnapshot(zone.tzid, now) : null;
  const nautical = zone ? isNauticalZone(zone.tzid) : false;
  const title = country?.es ?? (nautical ? 'Aguas internacionales' : 'Sin país');
  const day = zone ? describeDay(calendarDayDifference(mine, zone.tzid, now)) : null;

  return (
    <section className={`${styles.panel} ${styles.card}`} aria-label={`Selección: ${title}`}>
      <header className={styles.cardHeader}>
        <div>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.muted}>{formatCoordinates(latDeg, lonDeg)}</p>
        </div>
        <button
          type="button"
          className={styles.close}
          aria-label="Cerrar selección"
          onClick={() => {
            select(null);
          }}
        >
          ×
        </button>
      </header>

      {snapshot && zone ? (
        <>
          <p className={styles.time}>
            <time dateTime={new Date(now).toISOString()}>
              {pad(snapshot.local.hour)}:{pad(snapshot.local.minute)}:{pad(snapshot.local.second)}
            </time>
            {day ? <span className={styles.day}>{day}</span> : null}
          </p>
          <dl className={styles.facts}>
            <dt>
              <i className={styles.swatchZone} aria-hidden="true" />
              Zona horaria
            </dt>
            <dd>
              {nautical ? 'Hora náutica' : cityFromTimeZone(zone.tzid)}{' '}
              <span className={styles.muted}>
                {formatUtcOffset(snapshot.offsetMinutes)}
                {snapshot.isDaylightSaving ? ' · horario de verano' : ''}
              </span>
            </dd>
            <dt>IANA</dt>
            <dd className={styles.mono}>{zone.tzid}</dd>
            <dt>Diferencia</dt>
            <dd>{describeDifference(offsetDifferenceMinutes(mine, zone.tzid, now))}</dd>
          </dl>
        </>
      ) : null}

      {country && country.offshoreKm > 0 ? (
        <p className={styles.note}>
          Punto en el mar, a {Math.max(1, Math.round(country.offshoreKm))} km de la costa (las
          costas del mapa están simplificadas).
        </p>
      ) : null}
    </section>
  );
}
