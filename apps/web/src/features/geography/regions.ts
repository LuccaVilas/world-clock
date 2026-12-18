import { type Remote, wrap } from 'comlink';
import type { RegionsApi } from './regions.worker';

export type LocateResult = Awaited<ReturnType<RegionsApi['locate']>>;

let remote: Remote<RegionsApi> | null = null;

/** The geography worker, started on first use and shared by the whole app. */
export function regions(): Remote<RegionsApi> {
  remote ??= wrap<RegionsApi>(
    new Worker(new URL('./regions.worker.ts', import.meta.url), {
      type: 'module',
      name: 'regions',
    }),
  );
  return remote;
}
