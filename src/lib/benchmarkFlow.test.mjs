/**
 * benchmarkFlow.test.mjs — F11 (#172): Abnahme-Szenario als Datenfluss-Test.
 *
 * Reproduzierbares, synthetisches Nutzer-Szenario (nur Fixture-Daten, keine
 * Klienten), das den Ablauf „Nachtragen → Wiederfinden → Datenmitnahme" auf
 * Datenebene durchprüft — dieselben node --test-Infrastruktur wie alle
 * Repo-Tests, KEINE zweite Testinfrastruktur:
 *
 *   S1 Plan übernehmen          → mergeDraftIntoExercises liegt im plan-dev-
 *                                  Submodul (UI-Schritt, im Protokoll
 *                                  docs/benchmarks/ gelistet)
 *   S2 Variable Sätze           → setTypes: Satztyp-Zyklus + RIR-Normalisierung
 *   S3 Vorwerte wiederfinden    → formatPrevSummary (ehrliche Vorwert-Anzeige)
 *   S4 Frühere Einheit öffnen   → previousExerciseEntries (Tages-/Zeit-Filter)
 *   S5 Zweite Session am Tag    → csvRows: beide Sessions, stabile Identitäten
 *   S6 Summary nach dem Save    → buildWorkoutSummary (Sync-State, Rekorde
 *                                  relativ zur Historie)
 *   S7 Datenmitnahme wiederholt → findImportConflict (Import-Idempotenz, F06b)
 *
 * Die Bedienprüfung am Gerät (Abschlussdauer, Klicks, Browser) ist bewusst
 * NICHT Teil dieses Tests — sie steht im Abnahmeprotokoll als offener Punkt,
 * weil eine Agenten-Session ohne Browser keine ehrlichen Messwerte liefert.
 * Keine Trainingsinhalte, UIDs oder Klientendaten verlassen das Repo.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextSetType, normalizeSetType, normalizeRir, isWorkSet } from './db/shared/setTypes.js';
import { formatPrevSummary } from '../views/Session/utils.js';
import { previousExerciseEntries } from './db/shared/previousExercise.js';
import { sessionToCsvRows, toCsv, CSV_HEADER } from './db/shared/csvRows.js';
import { buildWorkoutSummary } from './db/shared/workoutSummary.js';
import { findImportConflict, buildTourSessionPayload, extractTours } from './tours/schema.js';

const DATE = '2026-12-04';

// ── Szenario-Fixture: ein Tag, zwei Einheiten, variable Sätze ──────────────
function scenarioSession1() {
  return {
    block: 'Push',
    sessionMode: 'strength',
    effort: 8,
    exercises: [
      {
        exercise_id: 'bench', name: 'Bankdrücken', primaryMuscles: ['chest'],
        setsArray: [
          { reps: '10', weight: '40', setType: 'warmup', rir: '' },
          { reps: '5', weight: '80', setType: 'normal', rir: '2' },
          { reps: '5', weight: '80', setType: 'failure', rir: '0' },
          { reps: '6', weight: '60', setType: 'drop', rir: '' },
        ],
      },
      { exercise_id: 'dips', name: 'Dips', primaryMuscles: ['chest', 'triceps'], setsArray: [{ reps: '8', weight: '', setType: 'normal', rir: '' }] },
    ],
  };
}

function scenarioSession2() {
  return {
    block: 'Radtour',
    sessionMode: 'cardio',
    activity: { type: 'cycling', duration: '75', distanceKm: '30.5' },
    exercises: [],
  };
}

// ── S2: variable Sätze ─────────────────────────────────────────────────────
test('S2: Satztyp-Zyklus und RIR-Normalisierung (variable Sätze)', () => {
  assert.equal(nextSetType('normal'), 'warmup');
  assert.equal(nextSetType('warmup'), 'drop');
  assert.equal(nextSetType('drop'), 'failure');
  assert.equal(nextSetType('failure'), 'normal', 'Zyklus schließt');
  assert.equal(normalizeSetType('warmup'), 'warmup');
  assert.equal(normalizeSetType('quatsch'), 'normal', 'unbekannte Werte fallen auf normal');
  assert.equal(normalizeRir(''), null, 'leer = unbekannt');
  assert.equal(normalizeRir('0'), '0', '0 ist gültig (als String persistiert)');
  assert.equal(normalizeRir('3'), '3');
  assert.equal(normalizeRir('-1'), null, 'negativ = unbekannt');
  assert.equal(isWorkSet({ setType: 'failure' }), true);
  assert.equal(isWorkSet({ setType: 'warmup' }), false);
  assert.equal(isWorkSet({ setType: 'drop' }), false, 'Drop zählt zum Satz davor, nicht als Arbeitssatz');
});

// ── S3: Vorwerte wiederfinden ───────────────────────────────────────────────
test('S3: Vorwert-Zusammenfassung zeigt variable Sätze ehrlich', () => {
  const prev = {
    date: '2026-11-27',
    setsArray: [
      { reps: '5', weight: '80', setType: 'normal', rir: '2' },
      { reps: '8', weight: '70', setType: 'normal', rir: '' },
    ],
  };
  const text = formatPrevSummary(prev);
  assert.ok(text.includes('5@80'), 'erster Satz');
  assert.ok(text.includes('8@70'), 'variabler zweiter Satz als Liste');
});

// ── S4: frühere Einheit öffnen (Tages-/Zeit-Filter) ────────────────────────
test('S4: previousExerciseEntries filtert nach Datum und Session-Zeit', () => {
  const history = [
    { date: '2026-12-04', id: 's1', saved_at: '2026-12-04T18:00:00Z', exercises: [{ exercise_id: 'bench', name: 'Bankdrücken', setsArray: [{ reps: '5', weight: '80' }] }] },
    { date: '2026-11-27', id: null, saved_at: '2026-11-27T18:00:00Z', exercises: [{ exercise_id: 'bench', name: 'Bankdrücken', setsArray: [{ reps: '5', weight: '70' }] }] },
    { date: '2026-12-01', id: null, saved_at: '2026-12-01T18:00:00Z', exercises: [{ exercise_id: 'bench', name: 'Bankdrücken', setsArray: [{ reps: '5', weight: '75' }] }] },
  ];
  // Frühere Einheit am selben Tag (früherer Zeitstempel) zählt mit,
  // die aktuelle Session selbst nicht:
  const current = { id: 's2', saved_at: '2026-12-04T20:00:00Z' };
  const entries = previousExerciseEntries(history, DATE, current);
  assert.equal(entries.length, 3, 'frühere Einheit am selben Tag + beide älteren Tage');
  assert.equal(entries[0].setsArray?.[0]?.weight ?? entries[0].weight, '80', 'neueste zuerst (frühere Einheit heute, s1, 18:00)');
  // Die eigene Session darf nie in den Vorwerten landen:
  const selfExcluded = previousExerciseEntries(history, DATE, { id: 's1', saved_at: '2026-12-04T18:00:00Z' });
  assert.equal(selfExcluded.length, 2, 'die eigene Session fliegt raus');
});

// ── S5: zweite Session am selben Tag → CSV-Datenmitnahme ──────────────────
test('S5: CSV exportiert beide Sessions des Tages mit stabilen Identitäten', () => {
  const rows1 = sessionToCsvRows(DATE, scenarioSession1());
  const rows2 = sessionToCsvRows(DATE, scenarioSession2());
  const all = toCsv([...rows1, ...rows2]);

  assert.deepEqual(CSV_HEADER, ['date', 'session_id', 'block', 'exercise', 'set_index', 'set_type', 'rir', 'reps', 'weight', 'note', 'effort']);
  assert.equal(rows1.length, 5, '4 Sätze Bankdrücken + 1 Satz Dips');
  assert.equal(rows2.length, 1, 'Activity-only-Session (Radtour) liefert jetzt eine ehrliche Zeile statt zu fehlen');
  assert.ok(all.startsWith('"date","session_id","block","exercise",'), 'Header-Quoting intakt');
  assert.ok(rows1.every((r) => r.date === DATE));
  assert.equal(rows1[0].set_type, 'warmup');
  assert.equal(rows1[1].rir, '2');
  assert.equal(rows1[2].set_type, 'failure');
  assert.equal(rows1[3].set_type, 'drop');
  assert.equal(rows2[0].exercise, 'cycling', 'Cardio-Session identifizierbar');
  assert.ok(rows2[0].note.includes('75 min') && rows2[0].note.includes('30.5 km'), 'Dauer + Distanz in der Notiz, Spaltensemantik bleibt ehrlich');
});

// ── S6: Summary nach dem Save ──────────────────────────────────────────────
test('S6: Workout-Zusammenfassung mit Sync-State und Rekord relativ zur Historie', () => {
  const summary = buildWorkoutSummary({
    session: scenarioSession1(),
    date: DATE,
    sessionId: 's1',
    syncState: 'confirmed',
    history: [
      { date: '2026-11-27', id: null, exercises: [{ exercise_id: 'bench', name: 'Bankdrücken', setsArray: [{ reps: '5', weight: '70' }] }] },
    ],
    today: '2026-12-05',
  });
  assert.equal(summary.syncState, 'confirmed');
  assert.equal(summary.exercises.length, 2);
  const bench = summary.exercises.find((e) => e.name === 'Bankdrücken');
  assert.equal(bench.record.kind, 'rekord', '80 kg × 5 über dem alten Gipfel');
  assert.equal(bench.setCount, 3, 'Warmup zählt nicht, drop/failure zählen');
  // Offline-Fall: keine Schein-Rekorde
  const offline = buildWorkoutSummary({
    session: scenarioSession1(), date: DATE, sessionId: 's1', syncState: 'local', history: null, today: '2026-12-05',
  });
  assert.equal(offline.recordsKnown, false);
  assert.equal(offline.syncState, 'local');
});

// ── S7: Importwiederholung erzeugt keine Duplikate (F06b) ──────────────────
test('S7: wiederholter Tour-Import trifft dieselbe Session-ID', () => {
  const tour = { source: 'fit', date: '2026-12-04', activityId: '2026-12-04T07:00:00.000Z', startIso: '2026-12-04T07:00:00.000Z', distanceKm: 30.5, durationMin: 75 };
  const first = buildTourSessionPayload(tour);
  const existing = extractTours([{ date: first.date, id: first.id, sessionMode: 'cardio', activity: first.sessionData.activity }]);
  assert.equal(findImportConflict(tour, existing).status, 'duplicate');
  const second = buildTourSessionPayload(tour);
  assert.equal(second.id, first.id, 'stabile ID — kein Zweit-Doc');
});
