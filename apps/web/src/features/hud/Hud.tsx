import { formatUtcOffset, zoneSnapshot } from '@world-clock/core';
import { useLanguage, useT } from '../../i18n/i18n';
import { useSimulation } from '../../simulation/store';
import { useMyTimeZone } from '../home/home';
import { useNow } from '../../simulation/useNow';
import { cityFromTimeZone } from './format';
import styles from './Hud.module.css';

const pad = (n: number) => String(n).padStart(2, '0');

export function Hud() {
  const t = useT();
  const lang = useLanguage((s) => s.lang);
  const setLang = useLanguage((s) => s.setLang);
  const now = useNow();
  const clockSource = useSimulation((s) => s.clockSource);
  const anchor = useSimulation((s) => s.cameraAnchor);
  const setAnchor = useSimulation((s) => s.setCameraAnchor);
  const timeZone = useMyTimeZone();
  const zone = zoneSnapshot(timeZone, now);
  const { hour, minute, second } = zone.local;

  return (
    <>
      <section className={`${styles.panel} ${styles.me}`} aria-label={t('hud.local')}>
        <span>{cityFromTimeZone(timeZone)}</span>
        <time className={styles.mono} dateTime={new Date(now).toISOString()}>
          {pad(hour)}:{pad(minute)}:{pad(second)}
        </time>
        <span className={styles.muted}>{formatUtcOffset(zone.offsetMinutes)}</span>
      </section>

      <section className={`${styles.panel} ${styles.status}`} aria-label={t('status.region')}>
        <span className={styles.live} data-source={clockSource}>
          <i aria-hidden="true" />
          {t(
            clockSource === 'server'
              ? 'status.server'
              : clockSource === 'host'
                ? 'status.host'
                : 'status.pending',
          )}
        </span>
        <button
          type="button"
          className={styles.button}
          aria-pressed={anchor === 'earth'}
          onClick={() => {
            setAnchor(anchor === 'earth' ? 'space' : 'earth');
          }}
        >
          {t(anchor === 'earth' ? 'camera.earth' : 'camera.space')}
        </button>
        <button
          type="button"
          className={styles.button}
          lang={lang === 'es' ? 'en' : 'es'}
          aria-label={t('lang.switchLabel')}
          onClick={() => {
            setLang(lang === 'es' ? 'en' : 'es');
          }}
        >
          {t('lang.switch')}
        </button>
      </section>

      <p className={`${styles.panel} ${styles.notice}`}>{t('notice.scale')}</p>
    </>
  );
}
