import { useEffect, useState } from 'react';
import { useSimulation } from './store';

/**
 * Current simulation instant, re-rendered on each wall-clock second boundary.
 * Reads the absolute clock every time, so a throttled tab is correct as soon as it wakes.
 */
export function useNow(): number {
  const clock = useSimulation((s) => s.clock);
  const [now, setNow] = useState(() => clock.now());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const t = clock.now();
      setNow(t);
      timer = setTimeout(tick, 1000 - (t % 1000) + 5);
    };
    tick();
    return () => {
      clearTimeout(timer);
    };
  }, [clock]);
  return now;
}
