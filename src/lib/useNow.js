import { useEffect, useState } from 'react';

// Rendert alle `every` ms neu, solange `active` – für laufende Stoppuhr und Pausen-Countdown.
export function useNow(active, every = 250) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => setTick((n) => n + 1), every);
    return () => clearInterval(id);
  }, [active, every]);
}
