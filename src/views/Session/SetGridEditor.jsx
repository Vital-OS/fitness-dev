/**
 * SetGridEditor — Set grid area of ExerciseCard: pattern/drop-set banner,
 * column headers, set rows (reps/weight inputs with steppers, remove-set),
 * and the "Satz hinzufügen" button. Leere Felder zeigen die Werte desselben
 * Satzes aus der letzten Session (`prevSets`) als Platzhalter.
 *
 * Pure presentational — handlers (updateEx, tryExpandReps, stepReps,
 * stepWeight, removeSet, addSet) and computed values (setsArr, flashSet,
 * expandHint, patternSummary, isDropSet) are all owned by the ExerciseCard
 * orchestrator and passed in as props.
 */

import { useEffect, useRef, useState } from 'react';
import { Plus, ChevronDown, ChevronUp, X, Play, Square } from 'lucide-react';
import { SET_TYPE_LABELS, normalizeSetType } from '../../lib/db/shared/setTypes.js';
import { createStopwatch, formatElapsed, primeAudio } from '../../lib/clock.js';
import { useNow } from '../../lib/useNow.js';
import { useRestTimer, REST_SECONDS } from './RestTimer.jsx';

// F01a: Satztyp-Farben — failure = Arbeit bis zum Versagen (accent), warmup/drop dezenter
const SET_TYPE_STYLE = {
  normal:  { color: 'var(--dim)', opacity: 0.5, label: '' },
  warmup:  { color: 'var(--orange)', opacity: 0.9, label: 'W' },
  drop:    { color: 'var(--orange)', opacity: 0.9, label: 'D' },
  failure: { color: 'var(--accent)', opacity: 1, label: 'F' },
};

const GRID_COLS = 'grid-cols-[24px_1fr_auto_1fr_44px_24px] sm:grid-cols-[28px_1fr_auto_1fr_40px_28px]';
// Zeit-Übungen (trackingType 'duration'): Satztyp, Sekunden (+ Stoppuhr), RIR, entfernen.
const GRID_COLS_TIME = 'grid-cols-[24px_1fr_44px_24px] sm:grid-cols-[28px_1fr_40px_28px]';

export default function SetGridEditor({
  i, setsArr, updateEx, removeSet, addSet, cycleSetType,
  expandHint, patternSummary, isDropSet,
  flashSet, tryExpandReps, stepReps, stepWeight, prevSets = null,
  exerciseName = '', trackingType = 'weight_reps',
}) {
  const time = trackingType === 'duration';
  const cols = time ? GRID_COLS_TIME : GRID_COLS;
  const { startRest } = useRestTimer();

  // Stoppuhr je Zeit-Satz: läuft ab Start, Stopp füllt die Sekunden und startet die Pause.
  const [sw, setSw] = useState(null); // { idx, handle }
  useNow(!!sw);
  useEffect(() => () => sw?.handle.cancel(), [sw]);
  function startSw(sIdx) {
    sw?.handle.cancel();
    primeAudio();
    setSw({ idx: sIdx, handle: createStopwatch() });
  }
  function stopSw() {
    if (!sw) return;
    const seconds = sw.handle.stop();
    updateEx(i, 'duration', String(seconds), sw.idx);
    setSw(null);
    startRest(REST_SECONDS.time);
  }

  // Kraftsätze: Pause starten, sobald Reps und Gewicht eingetragen sind und ein Feld
  // verlassen wird, dessen Wert sich geändert hat (kein Start beim bloßen Durchtippen).
  const focusVal = useRef('');
  const rememberFocus = (e) => { focusVal.current = e.target.value; };
  function maybeStartRest(e, set) {
    if (time || e.target.value === focusVal.current) return;
    const reps = String(set.reps ?? '').trim();
    const weight = String(set.weight ?? '').trim();
    if (reps && weight) startRest(REST_SECONDS.reps);
  }
  // Enter-Navigation zwischen Satz-Feldern (Tabellen-Kalkulation-artig,
  // statt Browser-Default-Tab-Reihenfolge): Reps → Weight derselben Zeile →
  // Reps der nächsten Zeile, bei der letzten Zeile wird zuerst eine neue
  // Zeile erzeugt. `containerRef` + `data-role`/`data-idx` statt eigener
  // Ref-Arrays pro Zeile, weil Zeilen per addSet/removeSet dynamisch
  // entstehen/verschwinden — ein Query-Scope auf den Grid-Container bleibt
  // dabei robuster als synchron mitgeführte Ref-Listen.
  const containerRef = useRef(null);
  const pendingFocusRef = useRef(null);

  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;
    const el = containerRef.current?.querySelector(
      `[data-role="${pending.field}"][data-idx="${pending.idx}"]`
    );
    if (el) {
      el.focus();
      pendingFocusRef.current = null;
    }
  }, [setsArr.length]);

  function focusField(idx, field) {
    const el = containerRef.current?.querySelector(`[data-role="${field}"][data-idx="${idx}"]`);
    if (el) el.focus();
    return !!el;
  }

  // F09 — Fokus-Erhalt nur, wenn der Fokus ohnehin im Grid liegt
  // (Tastatur-Flow): tippt man mobil auf einen Button, bleibt der Fokus wo
  // er ist — kein unerwünschtes Aufploppen der Tastatur. Desktop-Button-
  // Klicks landen ebenfalls im Grid (Button = activeElement), ein
  // Bildschirmleser-Nutzer behält so einen deterministischen Folgefokus.
  function focusWasInGrid() {
    return !!containerRef.current?.contains(document.activeElement);
  }

  function handleRemoveSet(sIdx) {
    if (focusWasInGrid()) {
      const nextIdx = Math.min(sIdx, setsArr.length - 2);
      if (nextIdx >= 0) pendingFocusRef.current = { idx: nextIdx, field: time ? 'duration' : 'reps' };
    }
    removeSet(i, sIdx);
  }

  function handleAddSet() {
    if (focusWasInGrid()) {
      pendingFocusRef.current = { idx: setsArr.length, field: time ? 'duration' : 'reps' };
    }
    addSet(i);
  }

  // Eindeutige, screenreader-taugliche Labels: Übung + Satz + Einheit —
  // ohne sie sind die namensgleichen Felder jeder Zeile nicht unterscheidbar.
  const exLabel = exerciseName ? `${exerciseName}` : 'Übung';
  const setLabel = (sIdx, unit) => `${exLabel}, Satz ${sIdx + 1}${unit ? `: ${unit}` : ''}`;

  function handleRepsEnter(e, sIdx) {
    if (tryExpandReps(e.target.value, sIdx)) {
      // Pattern-Expand (z.B. "5x5") hat bereits neue Sätze erzeugt —
      // bestehendes Verhalten (Blur) bleibt unverändert, keine zusätzliche
      // Feld-Navigation obendrauf.
      e.target.blur();
      return;
    }
    e.preventDefault();
    focusField(sIdx, 'weight');
  }

  function handleWeightEnter(e, sIdx) {
    e.preventDefault();
    focusField(sIdx, 'rir');
  }

  function handleRirEnter(e, sIdx) {
    e.preventDefault();
    const isLastRow = sIdx === setsArr.length - 1;
    if (!isLastRow) {
      focusField(sIdx + 1, time ? 'duration' : 'reps');
      return;
    }
    pendingFocusRef.current = { idx: sIdx + 1, field: time ? 'duration' : 'reps' };
    addSet(i);
  }

  // Pfeiltasten hoch/runter springen wie in einer Tabellen-Kalkulation
  // zwischen Zeilen derselben Spalte (Reps bleibt Reps, Weight bleibt
  // Weight) — Felder sind `type="text"`, kein nativer Zahlen-Stepper, den
  // das verdrängen würde.
  function handleVerticalNav(e, sIdx, field) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const targetIdx = e.key === 'ArrowUp' ? sIdx - 1 : sIdx + 1;
    focusField(targetIdx, field);
  }

  if (setsArr.length === 0) return null;

  return (
    <div className="px-2 sm:px-3 pb-2 sm:pb-3" ref={containerRef}>
      {/* Pattern / Drop-set banner */}
      {!time && (expandHint || patternSummary || isDropSet) && (
        <div
          className="flex items-center justify-between gap-2 px-3 py-1.5 mb-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all"
          style={{
            background: expandHint
              ? 'rgba(var(--accent-rgb,200,255,0),0.08)'
              : isDropSet
                ? 'rgba(255,140,50,0.08)'
                : 'var(--bg2)',
            border: expandHint
              ? '1px solid rgba(var(--accent-rgb,200,255,0),0.2)'
              : isDropSet
                ? '1px solid rgba(255,140,50,0.2)'
                : '1px solid var(--line)',
            color: expandHint ? 'var(--accent)' : isDropSet ? 'var(--orange)' : 'var(--dim)',
          }}
        >
          {expandHint
            ? `✓ ${expandHint.sets} × ${expandHint.reps} Reps`
            : isDropSet
              ? '↓ Drop-Set'
              : `Straight · ${patternSummary.count}×${patternSummary.reps}${patternSummary.weight ? ` @ ${patternSummary.weight}kg` : ''}`}
        </div>
      )}

      {/* Column headers */}
      <div className={`grid ${cols} gap-1 px-1 mb-1.5`}>
        <span />
        <span
          className="text-[9px] font-black uppercase tracking-widest text-center"
          style={{ color: 'var(--dim)', opacity: 0.4 }}
        >
          {time ? 'Sek.' : 'Reps'}
        </span>
        {!time && <span />}
        {!time && (
          <span
            className="text-[9px] font-black uppercase tracking-widest text-center"
            style={{ color: 'var(--dim)', opacity: 0.4 }}
          >
            kg
          </span>
        )}
        <span
          className="text-[9px] font-black uppercase tracking-widest text-center"
          style={{ color: 'var(--dim)', opacity: 0.4 }}
        >
          RIR
        </span>
        <span />
      </div>

      {/* Set rows */}
      <div className="space-y-1.5">
        {setsArr.map((set, sIdx) => {
          const flashReps   = flashSet?.idx === sIdx && flashSet?.field === 'reps';
          const flashWeight = flashSet?.idx === sIdx && flashSet?.field === 'weight';
          const prevSet     = prevSets?.[sIdx];
          const setType = normalizeSetType(set.setType);
          const typeStyle = SET_TYPE_STYLE[setType];
          return (
            <div
              key={sIdx}
              className={`grid ${cols} items-center gap-1 animate-in slide-in-from-left-1 duration-150`}
            >
              {/* Set label + Satztyp-Chip (Klick zyklisch normal → warmup → drop → failure) */}
              <button
                type="button"
                onClick={() => cycleSetType?.(i, sIdx)}
                title={`Satztyp: ${SET_TYPE_LABELS[setType]} (klicken zum Wechseln)`}
                aria-label={`${exLabel}, Satz ${sIdx + 1}: Satztyp ${SET_TYPE_LABELS[setType]}`}
                className="touch-hit flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-black transition-all"
                style={{
                  color: typeStyle.color,
                  opacity: typeStyle.opacity,
                  background: setType === 'normal' ? 'transparent' : 'var(--bg2)',
                  border: setType === 'normal' ? '1.5px solid var(--line)' : `1.5px solid ${typeStyle.color}`,
                }}
              >
                {typeStyle.label || sIdx + 1}
              </button>

              {time ? (
                /* Dauer in Sekunden + Stoppuhr (Start füllt beim Stopp die Sekunden, danach Pause) */
                <div className="flex min-w-0 items-center gap-1">
                  <input
                    type="text"
                    inputMode="numeric"
                    data-role="duration"
                    data-idx={sIdx}
                    aria-label={setLabel(sIdx, 'Dauer in Sekunden')}
                    placeholder={prevSet?.duration || '—'}
                    readOnly={sw?.idx === sIdx}
                    value={sw?.idx === sIdx ? String(sw.handle.seconds()) : (set.duration || '')}
                    onChange={e => updateEx(i, 'duration', e.target.value, sIdx)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') { e.preventDefault(); focusField(sIdx, 'rir'); }
                      else handleVerticalNav(e, sIdx, 'duration');
                    }}
                    className="min-w-0 w-full flex-1 text-center font-mono font-black py-2.5 px-1.5 rounded-xl text-base sm:text-sm outline-none transition-all focus:ring-2 focus:ring-[var(--accent)]"
                    style={{ background: 'var(--bg2)', border: '1.5px solid var(--line)', color: 'var(--ink)' }}
                  />
                  <button
                    type="button"
                    onClick={() => (sw?.idx === sIdx ? stopSw() : startSw(sIdx))}
                    aria-label={`${exLabel}, Satz ${sIdx + 1}: Stoppuhr ${sw?.idx === sIdx ? 'stoppen' : 'starten'}`}
                    className="touch-hit flex h-11 min-w-[4.75rem] shrink-0 items-center justify-center gap-1 rounded-xl text-xs font-black"
                    style={{
                      background: sw?.idx === sIdx ? 'var(--accent)' : 'rgba(var(--accent-rgb,200,255,0),0.08)',
                      border: '1.5px solid var(--accent)',
                      color: sw?.idx === sIdx ? '#000' : 'var(--accent)',
                    }}
                  >
                    {sw?.idx === sIdx
                      ? <><Square size={12} fill="currentColor" /> {formatElapsed(sw.handle.ms())}</>
                      : <><Play size={12} fill="currentColor" /> Start</>}
                  </button>
                </div>
              ) : (<>
              {/* Reps */}
              <div className="relative min-w-0">
                <button
                  type="button"
                  onClick={() => stepReps(sIdx, -1)}
                  aria-label={`${exLabel}, Satz ${sIdx + 1}: Wiederholungen verringern`}
                  className="absolute left-0 top-0 bottom-0 w-9 hidden sm:flex items-center justify-center transition-all z-10 rounded-l-xl"
                  style={{ color: 'var(--dim)', opacity: 0.5 }}
                  onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.color = 'var(--accent)'; }}
                  onMouseLeave={e => { e.currentTarget.style.opacity = '0.5'; e.currentTarget.style.color = 'var(--dim)'; }}
                >
                  <ChevronDown size={14} />
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  data-role="reps"
                  data-idx={sIdx}
                  aria-label={setLabel(sIdx, 'Wiederholungen')}
                  placeholder={prevSet?.reps || (sIdx === 0 ? '5×5' : '—')}
                  value={set.reps || ''}
                  onChange={e => updateEx(i, 'reps', e.target.value, sIdx)}
                  onBlur={e => tryExpandReps(e.target.value, sIdx)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleRepsEnter(e, sIdx);
                    else handleVerticalNav(e, sIdx, 'reps');
                  }}
                  className="min-w-0 w-full text-center font-mono font-black py-2.5 px-1.5 sm:px-9 rounded-xl text-base sm:text-sm outline-none transition-all focus:ring-2 focus:ring-[var(--accent)]"
                  style={{
                    background: flashReps ? 'rgba(var(--accent-rgb,200,255,0),0.08)' : 'var(--bg2)',
                    border: flashReps ? '1.5px solid var(--accent)' : '1.5px solid var(--line)',
                    color: 'var(--ink)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => stepReps(sIdx, +1)}
                  aria-label={`${exLabel}, Satz ${sIdx + 1}: Wiederholungen erhöhen`}
                  className="absolute right-0 top-0 bottom-0 w-9 hidden sm:flex items-center justify-center transition-all z-10 rounded-r-xl"
                  style={{ color: 'var(--dim)', opacity: 0.5 }}
                  onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.color = 'var(--accent)'; }}
                  onMouseLeave={e => { e.currentTarget.style.opacity = '0.5'; e.currentTarget.style.color = 'var(--dim)'; }}
                >
                  <ChevronUp size={14} />
                </button>
                {flashReps && flashSet?.delta != null && (
                  <span
                    className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase animate-in fade-in slide-in-from-bottom-1 duration-150"
                    style={{ background: 'var(--accent)', color: '#000' }}
                  >
                    {flashSet.delta > 0 ? `+${flashSet.delta}` : flashSet.delta}
                  </span>
                )}
              </div>

              <span
                className="text-[11px] font-black italic text-center"
                style={{ color: 'var(--dim)', opacity: 0.3 }}
              >
                @
              </span>

              {/* Weight */}
              <div className="relative min-w-0">
                <button
                  type="button"
                  onClick={() => stepWeight(sIdx, -2.5)}
                  aria-label={`${exLabel}, Satz ${sIdx + 1}: Gewicht verringern`}
                  className="absolute left-0 top-0 bottom-0 w-9 hidden sm:flex items-center justify-center transition-all z-10 rounded-l-xl"
                  style={{ color: 'var(--dim)', opacity: 0.5 }}
                  onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.color = 'var(--accent)'; }}
                  onMouseLeave={e => { e.currentTarget.style.opacity = '0.5'; e.currentTarget.style.color = 'var(--dim)'; }}
                >
                  <ChevronDown size={14} />
                </button>
                <input
                  type="text"
                  inputMode="decimal"
                  data-role="weight"
                  data-idx={sIdx}
                  aria-label={setLabel(sIdx, 'Gewicht in kg (Dezimalpunkt oder Komma)')}
                  placeholder={prevSet?.weight || 'kg'}
                  value={set.weight || ''}
                  onChange={e => updateEx(i, 'weight', e.target.value, sIdx)}
                  onFocus={rememberFocus}
                  onBlur={e => maybeStartRest(e, set)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleWeightEnter(e, sIdx);
                    else handleVerticalNav(e, sIdx, 'weight');
                  }}
                  className="min-w-0 w-full text-center font-mono font-black py-2.5 px-1.5 sm:px-9 rounded-xl text-base sm:text-sm outline-none transition-all focus:ring-2 focus:ring-[var(--accent)]"
                  style={{
                    background: flashWeight ? 'rgba(var(--accent-rgb,200,255,0),0.08)' : 'var(--bg2)',
                    border: flashWeight ? '1.5px solid var(--accent)' : '1.5px solid var(--line)',
                    color: 'var(--ink)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => stepWeight(sIdx, +2.5)}
                  aria-label={`${exLabel}, Satz ${sIdx + 1}: Gewicht erhöhen`}
                  className="absolute right-0 top-0 bottom-0 w-9 hidden sm:flex items-center justify-center transition-all z-10 rounded-r-xl"
                  style={{ color: 'var(--dim)', opacity: 0.5 }}
                  onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.color = 'var(--accent)'; }}
                  onMouseLeave={e => { e.currentTarget.style.opacity = '0.5'; e.currentTarget.style.color = 'var(--dim)'; }}
                >
                  <ChevronUp size={14} />
                </button>
                {flashWeight && flashSet?.delta != null && (
                  <span
                    className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase animate-in fade-in slide-in-from-bottom-1 duration-150"
                    style={{ background: 'var(--accent)', color: '#000' }}
                  >
                    {flashSet.delta > 0 ? `+${flashSet.delta}` : flashSet.delta}
                  </span>
                )}
              </div>

              </>)}

              {/* RIR (optional, 0 gültig, leer = unbekannt) */}
              <input
                type="text"
                inputMode="numeric"
                data-role="rir"
                data-idx={sIdx}
                aria-label={setLabel(sIdx, 'RIR – Wiederholungen in Reserve')}
                placeholder={prevSet?.rir ?? '—'}
                value={set.rir ?? ''}
                onChange={e => updateEx(i, 'rir', e.target.value, sIdx)}
                onFocus={rememberFocus}
                onBlur={e => maybeStartRest(e, set)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleRirEnter(e, sIdx);
                  else handleVerticalNav(e, sIdx, 'rir');
                }}
                className="min-w-0 w-full text-center font-mono font-black py-2.5 px-1 rounded-xl text-base sm:text-xs outline-none transition-all focus:ring-2 focus:ring-[var(--accent)]"
                style={{
                  background: 'var(--bg2)',
                  border: '1.5px solid var(--line)',
                  color: 'var(--ink)',
                }}
              />

              {/* Remove set */}
              <button
                onClick={() => handleRemoveSet(sIdx)}
                aria-label={`${exLabel}, Satz ${sIdx + 1} entfernen`}
                className="set-remove touch-hit flex h-6 w-6 items-center justify-center rounded-lg transition-all"
              >
                <X size={12} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Add set */}
      <button
        onClick={handleAddSet}
        aria-label={`${exLabel}: Satz ${setsArr.length + 1} hinzufügen`}
        className="mt-2 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold tracking-wide transition-all sm:mt-3"
        style={{
          background: 'rgba(var(--accent-rgb,200,255,0),0.04)',
          border: '1.5px dashed rgba(var(--accent-rgb,200,255,0),0.2)',
          color: 'var(--accent)',
          opacity: 0.7,
        }}
        onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.background = 'rgba(var(--accent-rgb,200,255,0),0.08)'; }}
        onMouseLeave={e => { e.currentTarget.style.opacity = '0.7'; e.currentTarget.style.background = 'rgba(var(--accent-rgb,200,255,0),0.04)'; }}
      >
        <Plus size={12} strokeWidth={3} />
        Satz hinzufügen
      </button>
    </div>
  );
}
