import { X, Trophy, Clock, Flame } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useEscapeKey } from '../../hooks/useEscapeKey.js';
import { translateMuscle } from '../../lib/kb/muscles.js';
import { fmtNum } from '../Logbuch/logbookStats.js';
import { track } from '../../lib/analytics/posthog.js';
import { EVENTS } from '../../lib/analytics/events.js';

const SYNC_BADGES = {
  confirmed: { label: 'Gespeichert ✓', color: 'var(--accent)' },
  local: { label: 'Lokal gespeichert · Sync ausstehend', color: 'var(--red)' },
  error: { label: 'Sync-Fehler — Draft markiert', color: 'var(--red)' },
};

/**
 * WorkoutSummarySheet — F04: optionale Zusammenfassung nach dem expliziten
 * Speichern. Öffnet NUR über die Toast-Aktion "Zusammenfassung" (keine
 * Pflichtmodalität, kein Timer, kein Auto-Popup); das Summary-Objekt wird
 * on-demand aus dem gespeicherten Payload gebaut — erneutes Öffnen erzeugt
 * keine Duplikate, weil nichts persistiert wird. Fehlende Werte werden
 * als "keine Angabe" markiert, Sync-Status (lokal vs. bestätigt, F07) als
 * Badge angezeigt statt einer falschen Erfolgsmeldung.
 */
export default function WorkoutSummarySheet({ summary, loading = false, onClose, muscleLanguage = 'de', taxonomy = null }) {
  useEscapeKey(onClose, !!summary || loading);

  // Anonyme Analytics (#183): Sheet ist bedingt gemountet (SessionEditor:
  // showSummary && …), d.h. Mount = wirklich geöffnet.
  useEffect(() => { track(EVENTS.workout_summary_opened) }, []);

  if (!summary && !loading) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-6 animate-in fade-in duration-200">
      <div className="absolute inset-0 bg-fit-scrim backdrop-blur-xs" onClick={onClose} />

      <div className="relative w-full sm:max-w-xl bg-fit-card rounded-t-[32px] sm:rounded-[32px] border border-fit-line shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
        {/* Kopf: Block + Datum + Sync-Badge */}
        <div className="p-6 border-b border-fit-line/50 bg-gradient-to-r from-fit-card to-fit-bg2">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-black uppercase tracking-widest text-fit-ink truncate">
                {summary?.block || (summary?.sessionMode === 'cardio' ? 'Ausdauer' : 'Workout')}
              </h3>
              <div className="text-[10px] font-bold opacity-40 uppercase tracking-widest mt-1">{summary?.date}</div>
            </div>
            <button onClick={onClose} className="p-3 rounded-2xl hover:bg-fit-bg2 text-fit-dim transition-all shrink-0">
              <X size={20} />
            </button>
          </div>
          {summary && (
            <div className="mt-3 flex flex-wrap gap-2">
              <span
                className="text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md border"
                style={{
                  color: SYNC_BADGES[summary.syncState]?.color || 'var(--dim)',
                  borderColor: (SYNC_BADGES[summary.syncState]?.color || 'var(--dim)') + '55',
                  background: (SYNC_BADGES[summary.syncState]?.color || 'var(--dim)') + '11',
                }}
              >
                {SYNC_BADGES[summary.syncState]?.label || summary.syncState}
              </span>
              {!summary.recordsKnown && (
                <span className="text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md bg-fit-bg2 border border-fit-line text-fit-dim">
                  Historie offline — Rekorde unbekannt
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading && (
            <p className="text-xs italic opacity-40 text-center py-8">Zusammenfassung wird geladen…</p>
          )}
          {summary && !loading && (
            <>
              {/* Kennzahlen: Dauer / Sätze / Volumen / RPE */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <Stat icon={<Clock size={12} />} label="Dauer"
                  value={summary.durationMinutes != null
                    ? `${fmtNum(summary.durationMinutes, 0)} min`
                    : 'keine Angabe'}
                  hint={summary.durationSource === 'gate' ? 'Stoppuhr' : summary.durationSource === 'manual' ? 'Angabe' : null}
                  missing={summary.durationMinutes == null}
                />
                <Stat icon={<Flame size={12} />} label="Sätze" value={String(summary.totalSets)}
                  missing={summary.totalSets === 0} />
                <Stat icon={<Flame size={12} />} label="Volumen"
                  value={summary.totalVolume > 0 ? `${fmtNum(summary.totalVolume, 0)} kg` : '–'}
                  missing={summary.totalVolume === 0} />
                <Stat icon={<Flame size={12} />} label="RPE"
                  value={summary.effort != null ? String(summary.effort) : 'keine Angabe'}
                  missing={summary.effort == null} />
              </div>

              {/* Aktivität (Cardio / HIT-Finisher) */}
              {summary.activity && (
                <div className="p-4 rounded-2xl bg-fit-bg2 border border-fit-line">
                  <div className="text-[10px] font-black uppercase tracking-widest text-fit-accent mb-1">
                    {summary.sessionMode === 'cardio' ? 'Ausdauer-Einheit' : 'Activity Finisher'}
                  </div>
                  <div className="text-sm font-bold text-fit-ink">
                    {String(summary.activity.type || 'Activity').toUpperCase()}
                    {summary.activity.duration ? ` · ${summary.activity.duration} min` : ' · keine Dauer'}
                  </div>
                </div>
              )}

              {/* Übungen mit Satz-/Rekorddaten */}
              {summary.exercises.length > 0 ? summary.exercises.map((ex, i) => (
                <div key={ex.key || i} className="p-4 rounded-2xl bg-fit-bg2 border border-fit-line">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-fit-ink truncate">{ex.name || 'Übung'}</div>
                    {ex.record && (
                      <span className="flex items-center gap-1 shrink-0 text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-md bg-fit-accent/10 text-fit-accent border border-fit-accent/20">
                        <Trophy size={10} />
                        {ex.record.kind === 'erst' ? 'Erstbesteigung' : `Rekord +${fmtNum((ex.record.gain || 0) * 100, 0)} %`}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-bold opacity-50 mt-1">
                    {ex.setCount} {ex.setCount === 1 ? 'Satz' : 'Sätze'}
                    {ex.top ? ` · Top ${fmtNum(ex.top.weight)} kg${ex.top.reps ? ` × ${ex.top.reps}` : ''}` : ''}
                    {!ex.top && ex.maxReps ? ` · max ${ex.maxReps} Wdh.` : ''}
                    {ex.volume > 0 ? ` · ${fmtNum(ex.volume, 0)} kg` : ''}
                    {ex.loadRange ? ` · ${ex.loadRange}` : ''}
                    {!ex.top && !ex.maxReps && ex.setCount === 0 ? ' · keine Werte erfasst' : ''}
                  </div>
                </div>
              )) : !summary.activity && (
                <p className="text-xs italic opacity-30 text-center py-4">Keine Übungen in dieser Session.</p>
              )}

              {/* Muskelregionen */}
              {summary.muscles.length > 0 && (
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-2">Muskelregionen</div>
                  <div className="flex flex-wrap gap-1.5">
                    {summary.muscles.map((m, j) => (
                      <span key={j} className="text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-md bg-fit-accent/10 text-fit-accent border border-fit-accent/20">
                        {translateMuscle(m, taxonomy, muscleLanguage)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Notiz / Location */}
              {(summary.notes || summary.location) && (
                <div className="p-4 rounded-2xl bg-fit-bg2 border border-fit-line">
                  {summary.location && (
                    <div className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1">{summary.location}</div>
                  )}
                  {summary.notes && <p className="text-xs text-fit-ink/80 whitespace-pre-wrap">{summary.notes}</p>}
                </div>
              )}
            </>
          )}
        </div>

        <div className="p-6 border-t border-fit-line/50 bg-fit-bg2/50 flex justify-end">
          <button onClick={onClose} className="btn bg-fit-card border border-fit-line text-fit-ink px-8 py-2.5 text-[10px] font-black uppercase tracking-widest hover:border-fit-accent transition-all">
            Schließen
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Stat({ icon, label, value, hint = null, missing = false }) {
  return (
    <div className="p-3 rounded-2xl bg-fit-bg2 border border-fit-line">
      <div className="flex items-center gap-1 text-[9px] font-black uppercase tracking-widest opacity-40">
        {icon} {label}
      </div>
      <div className={`text-sm font-black mt-1 ${missing ? 'opacity-30' : 'text-fit-ink'}`}>{value}</div>
      {hint && <div className="text-[9px] opacity-30 mt-0.5">{hint}</div>}
    </div>
  );
}
