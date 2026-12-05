/**
 * workoutSummary — F04: optionale Workout-Zusammenfassung nach dem
 * expliziten Speichern (retrospektives Nachtragen, kein Live-Logger).
 *
 * Reine Datenfunktion: baut aus dem gerade gespeicherten Session-Payload
 * plus der bisherigen Historie (getSessionHistory-Ergebnis) ein
 * darstellbares Summary-Objekt. Kein React, kein Alias-Import — direkt
 * mit `node --test` prüfbar (workoutSummary.test.mjs).
 *
 * Wiederverwendete Aggregation: die Rekord-Bewertung nutzt buildLogbook()
 * aus views/Logbuch/logbookStats.js (gleicher e1RM-Score, gleiche
 * RECORD_MIN_GAIN-Schwelle) — Rekorde sind dadurch relativ zur Historie
 * VOR dieser Session, konsistent zum Logbuch.
 *
 * Ehrlichkeit (F07-Folge): `syncState` wird vom Aufrufer übergeben
 * ('local' = nur offline angenommen, 'confirmed' = serverbestätigt) und
 * unverändert durchgereicht — die UI darf daraus keine falsche
 * Erfolgsmeldung ableiten. Ist die Historie offline nicht ladbar, wird
 * `history: null` übergeben: das Summary erscheint trotzdem, aber mit
 * `recordsKnown: false` und OHNE Rekord-Aussagen (keine Schein-Rekorde).
 */

import { buildLogbook, RECORD_MIN_GAIN } from '../../../views/Logbuch/logbookStats.js';
import { sessionHasLoggedWorkout, estimateDurationMinutes } from '../../sessionGate.js';

/**
 * Entfernt das gerade gespeicherte Session-Doc aus der Historie, damit
 * Rekorde relativ zur Historie VOR dieser Session bewertet werden —
 * auch bei mehreren Einheiten am selben Tag (Filter über die einzelne
 * Session-ID, nicht über das Datum; das kanonische Tagesdoc hat id null).
 */
export function excludeSessionFromHistory(history, date, sessionId) {
  return (Array.isArray(history) ? history : []).filter((s) => {
    if (!s || s.date !== date) return true;
    return (s.id ?? s.session_id ?? null) !== (sessionId ?? null);
  });
}

function durationInfo(session) {
  const gateMins = estimateDurationMinutes(session?.sessionGate);
  if (gateMins) return { durationMinutes: Number(gateMins), durationSource: 'gate' };
  const manual = Number(session?.duration);
  if (Number.isFinite(manual) && manual > 0) {
    return { durationMinutes: manual, durationSource: 'manual' };
  }
  return { durationMinutes: null, durationSource: null };
}

/**
 * @param {object}   args
 * @param {object}   args.session      gespeicherter Session-Payload (sessData aus buildSessionPayload)
 * @param {string}   args.date         "YYYY-MM-DD"
 * @param {string|null} args.sessionId einzelne Session-ID (null = kanonisches Tagesdoc)
 * @param {'local'|'confirmed'} args.syncState
 * @param {Array|null} args.history    getSessionHistory()-Ergebnis oder null (offline nicht ladbar)
 * @param {string}   args.today        "YYYY-MM-DD"
 */
export function buildWorkoutSummary({ session, date, sessionId = null, syncState = 'confirmed', history = null, today }) {
  const doc = { ...(session || {}), date, session_id: sessionId ?? null };
  const recordsKnown = history != null;

  // Aggregation der aktuellen Session: buildLogbook über genau dieses eine
  // Doc liefert je Übung Modus/Top-Satz/Sätze/Volumen (Warmups raus,
  // Alt-Format aufgefasst — identisch zum Logbuch).
  const cur = buildLogbook([doc], today);
  // Historie OHNE dieses Doc → bisheriger Gipfel je Übung.
  const prev = recordsKnown
    ? buildLogbook(excludeSessionFromHistory(history, date, sessionId), today)
    : null;

  const exercises = cur.exercises.map((ex) => {
    const entry = ex.entries[0] || null;
    const score = ex.lastScored?.score ?? null;
    const prevPeak = prev?.byKey.get(ex.key)?.peak?.score ?? null;
    let record = null;
    if (recordsKnown && score != null) {
      if (prevPeak == null) {
        record = { kind: 'erst', score, prev: null, gain: null };
      } else if (score >= prevPeak * (1 + RECORD_MIN_GAIN)) {
        record = { kind: 'rekord', score, prev: prevPeak, gain: score / prevPeak - 1 };
      }
    }
    return {
      key: ex.key,
      name: ex.name,
      muscles: Array.isArray(ex.muscles) ? ex.muscles : [],
      mode: ex.mode,
      setCount: entry?.setCount ?? 0,
      volume: entry?.volume ?? 0,
      top: entry?.top ?? null,
      maxReps: entry?.maxReps ?? null,
      // #186: grober Lastbereich („80–120") — Anzeige-Only, kein Score.
      loadRange: entry?.loadRange ?? null,
      noValues: entry?.noValues === true,
      record,
    };
  });

  const { durationMinutes, durationSource } = durationInfo(session);
  const muscles = [...new Set(exercises.flatMap((e) => e.muscles || []))];
  const activity = session?.activity || null;

  return {
    date,
    sessionId: sessionId ?? null,
    syncState,
    recordsKnown,
    block: String(session?.block || '').trim() || null,
    sessionMode: session?.sessionMode || 'strength',
    hasWorkout: sessionHasLoggedWorkout(doc),
    durationMinutes,
    durationSource,
    effort: typeof session?.effort === 'number' ? session.effort : null,
    notes: String(session?.notes || '').trim() || null,
    location: String(session?.location || '').trim() || null,
    activity,
    exercises,
    muscles,
    totalSets: exercises.reduce((a, e) => a + e.setCount, 0),
    totalVolume: exercises.reduce((a, e) => a + e.volume, 0),
    records: exercises
      .filter((e) => e.record)
      .map((e) => ({ name: e.name, mode: e.mode, ...e.record })),
  };
}
