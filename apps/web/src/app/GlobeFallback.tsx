import styles from './App.module.css';
import { hasWebGL2 } from './webgl';

const describe = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}` : String(error);

/**
 * Tells apart "this browser has no WebGL" (a setting or driver problem the user can fix)
 * from any other failure (a bug: show the real error so it can be reported).
 */
export function GlobeFallback({ error, retry }: { error: unknown; retry: () => void }) {
  if (!hasWebGL2()) {
    return (
      <div className={styles.fallback} role="alert">
        <p>Tu navegador no tiene WebGL 2 disponible, y sin eso no se puede dibujar el globo 3D.</p>
        <p>
          En Chrome o Edge activá «Usar aceleración de gráficos cuando esté disponible» en
          Configuración › Sistema y reiniciá el navegador. En <code>chrome://gpu</code> la línea
          «WebGL2» tiene que decir «Hardware accelerated».
        </p>
      </div>
    );
  }
  return (
    <div className={styles.fallback} role="alert">
      <p>El globo 3D falló al cargar. Tu navegador sí tiene WebGL, así que es un error nuestro.</p>
      <pre className={styles.errorDetail}>{describe(error)}</pre>
      <p>
        <button type="button" className={styles.retry} onClick={retry}>
          Reintentar
        </button>
      </p>
    </div>
  );
}
