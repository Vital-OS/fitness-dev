/**
 * RestTimer — Pausen-Timer nach einem Satz (Kontext + schwebende Leiste).
 *
 * Mechanik (Wanduhr-Anker, Countdown, Überzeit, einmaliges Signal) kommt aus
 * `lib/clock.js`, einem dünnen Adapter auf den gepinnten Runner von 6pack-dev
 * (`upstream/6pack-dev`). Der Session-Tab hat kein ✓ pro Satz: Die Pause startet,
 * wenn ein Satz vollständig eingetragen ist (SetGridEditor) bzw. wenn eine
 * Zeit-Stoppuhr stoppt. Ohne Provider ist `useRestTimer()` ein No-Op.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createRestTimer, formatClock, formatElapsed, primeAudio, signal } from '../../lib/clock.js';
import { useNow } from '../../lib/useNow.js';

const RestTimerContext = createContext({ startRest() {}, stopRest() {} });

export const useRestTimer = () => useContext(RestTimerContext);

// Zeit-Sätze: kürzere Pause als bei Kraftsätzen.
export const REST_SECONDS = { reps: 90, time: 60 };

export function RestTimerProvider({ children }) {
  const [rest, setRest] = useState(null);
  const ref = useRef(null);

  const stopRest = useCallback(() => {
    ref.current?.stop();
    ref.current = null;
    setRest(null);
  }, []);

  const startRest = useCallback((seconds = REST_SECONDS.reps) => {
    ref.current?.stop();
    primeAudio();
    ref.current = createRestTimer(seconds, { onRestEnd: signal });
    setRest(ref.current);
  }, []);

  useEffect(() => () => ref.current?.stop(), []);

  const value = useMemo(() => ({ startRest, stopRest }), [startRest, stopRest]);
  return (
    <RestTimerContext.Provider value={value}>
      {children}
      <RestBar rest={rest} onStop={stopRest} />
    </RestTimerContext.Provider>
  );
}

function RestBar({ rest, onStop }) {
  useNow(!!rest);
  if (!rest) return null;
  const { left, over, ended } = rest.state();
  return (
    <div
      role="timer"
      aria-live="off"
      className="fixed left-3 z-40 flex items-center gap-2 rounded-2xl px-3 py-2 right-20 lg:right-auto lg:w-80"
      style={{
        bottom: 'calc(6rem + env(safe-area-inset-bottom))',
        background: 'var(--bg2)',
        border: `1.5px solid ${ended ? 'var(--accent)' : 'var(--line)'}`,
        color: 'var(--ink)',
        boxShadow: '0 8px 24px -6px rgba(0,0,0,0.5)',
      }}
    >
      <div className="min-w-0 flex-1">
        <div className="text-[9px] font-black uppercase tracking-widest" style={{ color: 'var(--dim)' }}>
          {ended ? 'Weiter geht’s' : 'Pause'}
        </div>
        <div className="font-mono text-xl font-black leading-tight" style={{ color: ended ? 'var(--accent)' : 'var(--ink)' }}>
          {ended ? `+${formatElapsed(over)}` : formatClock(left)}
        </div>
      </div>
      {!ended && (
        <button
          type="button"
          onClick={() => rest.add(30000)}
          className="min-h-11 rounded-xl px-3 text-xs font-bold"
          style={{ background: 'var(--bg)', border: '1.5px solid var(--line)', color: 'var(--ink)' }}
        >
          +30 s
        </button>
      )}
      <button
        type="button"
        onClick={onStop}
        className="min-h-11 rounded-xl px-3 text-xs font-bold"
        style={{ background: 'var(--bg)', border: '1.5px solid var(--line)', color: 'var(--accent)' }}
      >
        {ended ? 'Weiter' : 'Überspringen'}
      </button>
    </div>
  );
}
