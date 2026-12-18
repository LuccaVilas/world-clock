import {
  calendarDayDifference,
  formatUtcOffset,
  geodesicInverse,
  offsetDifferenceMinutes,
  parallelDegreeKm,
  zoneSnapshot,
} from '@world-clock/core';
import { useEffect, useState } from 'react';
import { useLanguage, useT } from '../../i18n/i18n';
import { useNow } from '../../simulation/useNow';
import { useHome, useMyTimeZone } from '../home/home';
import { cityFromTimeZone } from '../hud/format';
import {
  describeDay,
  describeDifference,
  formatCoordinates,
  formatKm,
  isNauticalZone,
} from './format';
import styles from './Geography.module.css';
import { placeSky } from './placeInfo';
import { regions } from './regions';
import { useSelection } from './selection';

const pad = (n: number) => String(n).padStart(2, '0');

type Measures = Awaited<ReturnType<ReturnType<typeof regions>['measure']>>;

/** Measures that take a few milliseconds run in the worker, once per selected point. */
function useMeasures(latDeg: number | undefined, lonDeg: number | undefined) {
  const [result, setResult] = useState<{ key: string; value: Measures } | null>(null);
  const key = `${String(latDeg)},${String(lonDeg)}`;
  useEffect(() => {
    if (latDeg === undefined || lonDeg === undefined) return;
    let cancelled = false;
    regions()
      .measure(latDeg, lonDeg)
      .then((value) => {
        if (!cancelled) setResult({ key, value });
      })
      .catch((error: unknown) => {
        console.error(error);
      });
    return () => {
      cancelled = true;
    };
  }, [latDeg, lonDeg, key]);
  return result?.key === key ? result.value : null;
}

/**
 * What you selected: the country (political) and the time zone (legal clock), the Sun at
 * that place, and how far it is from you and from the next zone.
 */
export function PlacePanel() {
  const t = useT();
  const lang = useLanguage((s) => s.lang);
  const selection = useSelection((s) => s.selection);
  const select = useSelection((s) => s.select);
  const home = useHome((s) => s.home);
  const setHome = useHome((s) => s.setHome);
  const mine = useMyTimeZone();
  const now = useNow();
  const measures = useMeasures(selection?.latDeg, selection?.lonDeg);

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
  const nautical = zone ? isNauticalZone(zone.tzid) : false;
  const countryName = country ? (lang === 'es' ? country.es : country.en) : null;
  const title = selection.name ?? countryName ?? t(nautical ? 'place.sea' : 'place.noCountry');
  const subtitle = selection.name && countryName ? countryName : null;
  const snapshot = zone ? zoneSnapshot(zone.tzid, now) : null;
  const sky = zone ? placeSky(latDeg, lonDeg, zone.tzid, now) : null;
  const day = zone ? describeDay(calendarDayDifference(mine, zone.tzid, now), lang) : null;
  const clock = (ms: number) =>
    new Intl.DateTimeFormat(lang, {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZone: zone?.tzid,
    }).format(ms);
  const date = (ms: number) =>
    new Intl.DateTimeFormat(lang, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZone: zone?.tzid,
    }).format(ms);
  const fromHomeKm = home ? geodesicInverse(home, { latDeg, lonDeg }).distanceKm : null;
  const flag = country?.iso ? `/flags/${country.iso.toLowerCase()}.svg` : null;

  return (
    <section
      className={`${styles.panel} ${styles.card}`}
      aria-label={t('place.region', { name: title })}
    >
      <header className={styles.cardHeader}>
        <div className={styles.titleRow}>
          {flag ? <img className={styles.flag} src={flag} alt="" width={28} height={21} /> : null}
          <div>
            <h2 className={styles.title}>{title}</h2>
            <p className={styles.muted}>
              {subtitle ? `${subtitle} · ` : ''}
              {formatCoordinates(latDeg, lonDeg, lang)}
            </p>
          </div>
        </div>
        <button
          type="button"
          className={styles.close}
          aria-label={t('place.close')}
          onClick={() => {
            select(null);
          }}
        >
          ×
        </button>
      </header>

      {snapshot && zone && sky ? (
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
              {t('place.timeZone')}
            </dt>
            <dd>
              {nautical ? t('place.nautical') : cityFromTimeZone(zone.tzid)}{' '}
              <span className={styles.muted}>
                {formatUtcOffset(snapshot.offsetMinutes)}
                {snapshot.isDaylightSaving ? ` · ${t('place.dst')}` : ''}
              </span>
            </dd>
            <dt>{t('place.iana')}</dt>
            <dd className={styles.mono}>{zone.tzid}</dd>
            <dt>{t('place.difference')}</dt>
            <dd>{describeDifference(offsetDifferenceMinutes(mine, zone.tzid, now), lang)}</dd>

            <dt>{t('place.sky')}</dt>
            <dd>
              {t(`place.phase.${sky.phase}`)}{' '}
              <span className={styles.muted}>
                {t(sky.sunElevationDeg >= 0 ? 'place.sunElevation' : 'place.sunDepression', {
                  deg: new Intl.NumberFormat(lang, { maximumFractionDigits: 0 }).format(
                    Math.abs(sky.sunElevationDeg),
                  ),
                })}
              </span>
            </dd>
            {sky.sun.polar ? (
              <>
                <dt>{t('place.sunrise')}</dt>
                <dd>{t(sky.sun.polar === 'day' ? 'place.polarDay' : 'place.polarNight')}</dd>
              </>
            ) : (
              <>
                <dt>{t('place.sunrise')}</dt>
                <dd>{sky.sun.sunriseMs === null ? '—' : clock(sky.sun.sunriseMs)}</dd>
                <dt>{t('place.sunset')}</dt>
                <dd>{sky.sun.sunsetMs === null ? '—' : clock(sky.sun.sunsetMs)}</dd>
              </>
            )}
            <dt title={t('place.solarTimeHint')}>{t('place.solarTime')}</dt>
            <dd>
              {pad(Math.floor(sky.solarTimeMinutes / 60))}:
              {pad(Math.floor(sky.solarTimeMinutes % 60))}
            </dd>
            <dt>{t('place.nextChange')}</dt>
            <dd>
              {sky.nextChange
                ? t('place.change', {
                    date: date(sky.nextChange.instantMs),
                    from: formatUtcOffset(sky.nextChange.offsetBeforeMinutes),
                    to: formatUtcOffset(sky.nextChange.offsetAfterMinutes),
                  })
                : t('place.noChange')}
            </dd>
          </dl>

          <h3 className={styles.section}>{t('place.distances')}</h3>
          <dl className={styles.facts}>
            {home && fromHomeKm !== null ? (
              <>
                <dt>{t('place.fromHome', { home: home.label })}</dt>
                <dd>{formatKm(fromHomeKm, lang)} km</dd>
              </>
            ) : null}
            <dt>{t('place.toBorder')}</dt>
            <dd>
              {measures
                ? measures.zoneBorderKm === null
                  ? '—'
                  : `${formatKm(measures.zoneBorderKm, lang)} km ${t('place.approx')}`
                : t('place.measuring')}
            </dd>
            <dt>{t('place.zoneWidth')}</dt>
            <dd>
              {measures
                ? measures.span
                  ? t('place.zoneWidthValue', {
                      km: formatKm(measures.span.widthDeg * parallelDegreeKm(latDeg), lang),
                      deg: new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(
                        measures.span.widthDeg,
                      ),
                      theory: formatKm(15 * parallelDegreeKm(latDeg), lang),
                    })
                  : t('place.zoneCircles')
                : t('place.measuring')}
            </dd>
          </dl>
          <p className={styles.actions}>
            <button
              type="button"
              className={styles.link}
              onClick={() => {
                setHome({ label: title, latDeg, lonDeg, timeZone: zone.tzid });
              }}
            >
              {t('place.setHome')}
            </button>
          </p>
        </>
      ) : null}

      {country && country.offshoreKm > 0 ? (
        <p className={styles.note}>
          {t('place.offshore', { km: Math.max(1, Math.round(country.offshoreKm)) })}
        </p>
      ) : null}
    </section>
  );
}
