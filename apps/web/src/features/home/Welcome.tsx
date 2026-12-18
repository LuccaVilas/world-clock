import { formatUtcOffset, zoneSnapshot } from '@world-clock/core';
import { useState } from 'react';
import { useT } from '../../i18n/i18n';
import { useSimulation } from '../../simulation/store';
import styles from '../geography/Geography.module.css';
import { regions } from '../geography/regions';
import { selectPlace } from '../geography/selectPlace';
import { useSelection } from '../geography/selection';
import { cityFromTimeZone } from '../hud/format';
import { focusSearch } from '../search/searchInput';
import { useHome } from './home';
import { homeFromTimeZone } from './resolveHome';

type Busy = 'idle' | 'confirming' | 'locating' | 'locateFailed' | 'confirmFailed';

/**
 * First visit: confirm the place detected from the device's time zone, share the exact
 * location, or pick a city in the search bar. Nothing is sent anywhere; it stays in
 * localStorage.
 */
export function Welcome() {
  const t = useT();
  const confirmed = useHome((s) => s.confirmed);
  const choosing = useHome((s) => s.choosing);
  const setHome = useHome((s) => s.setHome);
  const setChoosing = useHome((s) => s.setChoosing);
  const hasSelection = useSelection((s) => s.selection !== null);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState<Busy>('idle');

  if (confirmed || choosing || dismissed || hasSelection) return null;

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const now = useSimulation.getState().clock.now();
  const offset = formatUtcOffset(zoneSnapshot(timeZone, now).offsetMinutes);
  const city = cityFromTimeZone(timeZone);
  const namedAfterCity = !timeZone.startsWith('Etc/') && timeZone.includes('/');

  const confirm = () => {
    setBusy('confirming');
    homeFromTimeZone(timeZone, now, (c) => t('welcome.zoneCentre', { city: c }))
      .then((home) => {
        if (home) {
          setHome(home);
          selectPlace(home.latDeg, home.lonDeg, home.label);
        } else setBusy('confirmFailed');
      })
      .catch(() => {
        setBusy('confirmFailed');
      });
  };

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setBusy('locateFailed');
      return;
    }
    setBusy('locating');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const { latitude: latDeg, longitude: lonDeg } = coords;
        regions()
          .locate(latDeg, lonDeg)
          .then((hit) => {
            setHome({
              label: t('welcome.myLocation'),
              latDeg,
              lonDeg,
              timeZone: hit.zone?.tzid ?? timeZone,
            });
            selectPlace(latDeg, lonDeg);
          })
          .catch(() => {
            setBusy('locateFailed');
          });
      },
      () => {
        setBusy('locateFailed');
      },
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 600_000 },
    );
  };

  return (
    <section className={`${styles.panel} ${styles.card}`} aria-labelledby="welcome-title">
      <div className={styles.cardHeader}>
        <h2 id="welcome-title" className={styles.title}>
          {t('welcome.title')}
        </h2>
        <button
          type="button"
          className={styles.close}
          aria-label={t('place.close')}
          onClick={() => {
            setDismissed(true);
          }}
        >
          ×
        </button>
      </div>
      <p className={styles.muted}>{t('welcome.detected', { zone: timeZone, offset })}</p>
      <p className={styles.muted}>{t('welcome.why')}</p>
      <div className={styles.welcomeActions}>
        {namedAfterCity ? (
          <button
            type="button"
            className={styles.primary}
            disabled={busy === 'confirming'}
            onClick={confirm}
          >
            {t('welcome.confirm', { city })}
          </button>
        ) : null}
        <button
          type="button"
          className={styles.secondary}
          disabled={busy === 'locating'}
          onClick={locate}
        >
          {t(busy === 'locating' ? 'welcome.locating' : 'welcome.locate')}
        </button>
        <button
          type="button"
          className={styles.secondary}
          onClick={() => {
            setChoosing(true);
            // The search bar is rendered by then; focus it on the next frame.
            requestAnimationFrame(focusSearch);
          }}
        >
          {t('welcome.choose')}
        </button>
      </div>
      {busy === 'locateFailed' || busy === 'confirmFailed' ? (
        <p className={styles.muted} role="status">
          {t('welcome.locateFailed')}
        </p>
      ) : null}
    </section>
  );
}
