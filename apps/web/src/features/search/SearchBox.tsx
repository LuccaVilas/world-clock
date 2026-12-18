import { formatUtcOffset, normalizeName, zoneSnapshot } from '@world-clock/core';
import { useEffect, useId, useRef, useState } from 'react';
import { type Language, useLanguage, useT } from '../../i18n/i18n';
import { useNow } from '../../simulation/useNow';
import { regions } from '../geography/regions';
import { selectPlace } from '../geography/selectPlace';
import { useHome } from '../home/home';
import { type City, fetchCities } from './cities';
import type { CountryMatch, ZoneMatch } from './localSearch';
import { searchInput } from './searchInput';
import styles from './Search.module.css';

type Option =
  | { kind: 'city'; city: City }
  | { kind: 'country'; country: CountryMatch }
  | { kind: 'zone'; zone: ZoneMatch };

interface Keyed<T> {
  key: string;
  value: T;
}

type CitiesResult = City[] | 'error';
interface RegionsResult {
  countries: CountryMatch[];
  zones: ZoneMatch[];
}

/** Cities wait for a short pause in typing; countries and zones answer at once, locally. */
const CITY_DEBOUNCE_MS = 150;

function useSearch(query: string) {
  const key = query.trim();
  const [cities, setCities] = useState<Keyed<CitiesResult> | null>(null);
  const [local, setLocal] = useState<Keyed<RegionsResult> | null>(null);

  useEffect(() => {
    if (key.length === 0) return;
    let cancelled = false;
    regions()
      .searchRegions(key, 4)
      .then((value) => {
        if (!cancelled) setLocal({ key, value });
      })
      .catch((error: unknown) => {
        console.error(error);
      });
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchCities(key, controller.signal)
        .then((value) => {
          if (!cancelled) setCities({ key, value });
        })
        .catch(() => {
          if (!cancelled && !controller.signal.aborted) setCities({ key, value: 'error' });
        });
    }, CITY_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [key]);

  // While a new answer is on its way, keep showing the previous one rather than flickering.
  const cityValue = cities?.value;
  const cityOptions: Option[] = Array.isArray(cityValue)
    ? cityValue.map((city) => ({ kind: 'city', city }))
    : [];
  const countryOptions: Option[] = (local?.value.countries ?? []).map((country) => ({
    kind: 'country',
    country,
  }));
  const zoneOptions: Option[] = (local?.value.zones ?? []).map((zone) => ({ kind: 'zone', zone }));
  // "japón" means the country, even if some city has it as an alternate name.
  const normalized = normalizeName(key);
  const countryFirst = (local?.value.countries ?? []).some(
    (c) => normalizeName(c.es) === normalized || normalizeName(c.en) === normalized,
  );
  const options = countryFirst
    ? [...countryOptions, ...cityOptions, ...zoneOptions]
    : [...cityOptions, ...countryOptions, ...zoneOptions];

  return {
    options: key.length === 0 ? [] : options,
    countryFirst,
    citiesPending: key.length > 0 && cities?.key !== key,
    citiesFailed: cityValue === 'error',
    settled: key.length > 0 && cities?.key === key && local?.key === key,
  };
}

const regionNames = new Map<Language, Intl.DisplayNames>();
function countryName(iso: string, lang: Language): string {
  let names = regionNames.get(lang);
  if (!names) {
    names = new Intl.DisplayNames([lang], { type: 'region' });
    regionNames.set(lang, names);
  }
  return names.of(iso) ?? iso;
}

const pad = (n: number) => String(n).padStart(2, '0');
const zoneLabel = (tzid: string) => tzid.replaceAll('_', ' ');

function optionLabel(option: Option, lang: Language): string {
  if (option.kind === 'city') return option.city.name;
  if (option.kind === 'country') return option.country[lang];
  return zoneLabel(option.zone.tzid);
}

/**
 * The side search bar: an ARIA 1.2 combobox over cities (API), countries and IANA zones
 * (local). Choosing a result flies the camera there and opens the place panel.
 */
export function SearchBox() {
  const t = useT();
  const lang = useLanguage((s) => s.lang);
  const now = useNow();
  const choosingHome = useHome((s) => s.choosing);
  const setHome = useHome((s) => s.setHome);
  const setChoosing = useHome((s) => s.setChoosing);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const { options, countryFirst, citiesPending, citiesFailed, settled } = useSearch(query);
  const expanded = open && query.trim().length > 0;

  useEffect(() => {
    searchInput.current = inputRef.current;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable === true;
      if (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      searchInput.current = null;
    };
  }, []);

  const choose = (option: Option) => {
    setOpen(false);
    setActive(-1);
    setQuery(optionLabel(option, lang));
    if (option.kind === 'city') {
      const { city } = option;
      if (choosingHome) {
        setHome({ label: city.name, latDeg: city.lat, lonDeg: city.lon, timeZone: city.timeZone });
      }
      selectPlace(city.lat, city.lon, city.name);
      return;
    }
    const [layer, index] =
      option.kind === 'country'
        ? (['country', option.country.index] as const)
        : (['zone', option.zone.index] as const);
    regions()
      .labelPoint(layer, index)
      .then((point) => {
        if (point) selectPlace(point.latDeg, point.lonDeg);
      })
      .catch((error: unknown) => {
        console.error(error);
      });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const count = options.length;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setOpen(true);
        if (count > 0) setActive((i) => (i + 1) % count);
        break;
      case 'ArrowUp':
        event.preventDefault();
        setOpen(true);
        if (count > 0) setActive((i) => (i <= 0 ? count - 1 : i - 1));
        break;
      case 'Enter': {
        const option = options[active >= 0 ? active : 0];
        if (expanded && option) {
          event.preventDefault();
          choose(option);
        }
        break;
      }
      case 'Escape':
        event.preventDefault();
        if (expanded) {
          setOpen(false);
          setActive(-1);
        } else {
          setQuery('');
          if (choosingHome) setChoosing(false);
        }
        break;
      default:
        break;
    }
  };

  const optionId = (i: number) => `${listId}-${String(i)}`;
  // Groups render in the same order as `options`, so an option's position is its index.
  const renderGroup = (kind: Option['kind'], title: string) => {
    const items = options.flatMap((option, i) => (option.kind === kind ? [{ option, i }] : []));
    if (items.length === 0) return null;
    const headingId = `${listId}-${kind}`;
    return (
      <li role="presentation">
        <div id={headingId} className={styles.group} role="presentation">
          {title}
        </div>
        <ul role="group" aria-labelledby={headingId} className={styles.groupList}>
          {items.map(({ option, i }) => {
            return (
              <li
                key={`${option.kind}-${optionKey(option)}`}
                id={optionId(i)}
                role="option"
                aria-selected={i === active}
                aria-label={describeOption(option, lang, now, t)}
                className={styles.option}
                onPointerDown={(e) => {
                  // Keep focus in the input so the list does not close before the click.
                  e.preventDefault();
                }}
                onClick={() => {
                  choose(option);
                }}
                onPointerMove={() => {
                  if (active !== i) setActive(i);
                }}
              >
                <OptionBody option={option} lang={lang} now={now} t={t} />
              </li>
            );
          })}
        </ul>
      </li>
    );
  };

  let status: string | null = null;
  if (expanded) {
    if (citiesFailed) status = t('search.unavailable');
    else if (citiesPending && options.length === 0) status = t('search.loading');
    else if (settled && options.length === 0) status = t('search.empty', { query: query.trim() });
  }

  return (
    <search className={`${styles.panel} ${styles.search}`} data-choosing-home={choosingHome}>
      <div className={styles.field}>
        <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M13 13l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          className={styles.input}
          value={query}
          placeholder={t(choosingHome ? 'search.placeholderHome' : 'search.placeholder')}
          aria-label={t('search.label')}
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
          aria-keyshortcuts="/"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => {
            setOpen(true);
          }}
          onBlur={() => {
            setOpen(false);
          }}
          onKeyDown={onKeyDown}
        />
        {query ? (
          <button
            type="button"
            className={styles.clear}
            aria-label={t('search.clear')}
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
          >
            ×
          </button>
        ) : (
          <kbd className={styles.kbd} title={t('search.shortcut')}>
            /
          </kbd>
        )}
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label={t('search.label')}
        className={styles.list}
        hidden={!expanded || options.length === 0}
      >
        {countryFirst ? renderGroup('country', t('search.countries')) : null}
        {renderGroup('city', t('search.cities'))}
        {countryFirst ? null : renderGroup('country', t('search.countries'))}
        {renderGroup('zone', t('search.zones'))}
      </ul>
      {status ? <p className={styles.status}>{status}</p> : null}
      <p className="visually-hidden" aria-live="polite">
        {expanded && settled ? t('search.count', { count: options.length }) : ''}
      </p>
    </search>
  );
}

/** The option's spoken name: what the row shows, with pauses between the parts. */
function describeOption(
  option: Option,
  lang: Language,
  now: number,
  t: ReturnType<typeof useT>,
): string {
  if (option.kind === 'country') return `${option.country[lang]}, ${t('search.country')}`;
  const tzid = option.kind === 'city' ? option.city.timeZone : option.zone.tzid;
  const { local } = zoneSnapshot(tzid, now);
  const time = `${pad(local.hour)}:${pad(local.minute)}`;
  if (option.kind === 'city') {
    const { city } = option;
    return [city.name, city.admin1, countryName(city.country, lang), time]
      .filter(Boolean)
      .join(', ');
  }
  return `${zoneLabel(tzid)}, ${time}`;
}

function optionKey(option: Option): string {
  if (option.kind === 'city') return String(option.city.id);
  if (option.kind === 'country') return String(option.country.index);
  return option.zone.tzid;
}

function OptionBody({
  option,
  lang,
  now,
  t,
}: {
  option: Option;
  lang: Language;
  now: number;
  t: ReturnType<typeof useT>;
}) {
  if (option.kind === 'city') {
    const { city } = option;
    const local = zoneSnapshot(city.timeZone, now).local;
    const detail = [city.admin1, countryName(city.country, lang)].filter(Boolean).join(', ');
    return (
      <>
        <img
          className={styles.flag}
          src={`/flags/${city.country.toLowerCase()}.svg`}
          alt=""
          width={20}
          height={15}
        />
        <span className={styles.text}>
          <span className={styles.name}>{city.name}</span>
          <span className={styles.detail}>{detail}</span>
        </span>
        <time className={styles.time}>
          {pad(local.hour)}:{pad(local.minute)}
        </time>
      </>
    );
  }
  if (option.kind === 'country') {
    const { country } = option;
    return (
      <>
        {country.iso ? (
          <img
            className={styles.flag}
            src={`/flags/${country.iso.toLowerCase()}.svg`}
            alt=""
            width={20}
            height={15}
          />
        ) : (
          <span className={styles.flag} aria-hidden="true" />
        )}
        <span className={styles.text}>
          <span className={styles.name}>{country[lang]}</span>
          <span className={styles.detail}>{t('search.country')}</span>
        </span>
      </>
    );
  }
  const { tzid } = option.zone;
  const snapshot = zoneSnapshot(tzid, now);
  return (
    <>
      <svg className={styles.flag} viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M10 6v4l3 2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span className={styles.text}>
        <span className={styles.name}>{zoneLabel(tzid.split('/').at(-1) ?? tzid)}</span>
        <span className={styles.detail}>
          {zoneLabel(tzid)} · {formatUtcOffset(snapshot.offsetMinutes)}
        </span>
      </span>
      <time className={styles.time}>
        {pad(snapshot.local.hour)}:{pad(snapshot.local.minute)}
      </time>
    </>
  );
}
