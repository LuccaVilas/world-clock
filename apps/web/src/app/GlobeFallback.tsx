import { useT } from '../i18n/i18n';
import styles from './App.module.css';
import { hasWebGL2 } from './webgl';

const describe = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}` : String(error);

/**
 * Tells apart "this browser has no WebGL" (a setting or driver problem the user can fix)
 * from any other failure (a bug: show the real error so it can be reported).
 */
export function GlobeFallback({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  if (!hasWebGL2()) {
    return (
      <div className={styles.fallback} role="alert">
        <p>{t('fallback.noWebgl')}</p>
        <p>{t('fallback.noWebglHint')}</p>
      </div>
    );
  }
  return (
    <div className={styles.fallback} role="alert">
      <p>{t('fallback.error')}</p>
      <pre className={styles.errorDetail}>{describe(error)}</pre>
      <p>
        <button type="button" className={styles.retry} onClick={retry}>
          {t('fallback.retry')}
        </button>
      </p>
    </div>
  );
}
