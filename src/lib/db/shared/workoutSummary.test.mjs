import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorkoutSummary, excludeSessionFromHistory } from './workoutSummary.js';

const TODAY = '2026-11-10';
const DATE = '2026-11-10';

function ex(name, setsArray, extra = {}) {
  return { name, exercise_id: `x-${name}`, primaryMuscles: ['chest'], setsArray, ...extra };
}

function set(reps, weight) { return { reps: String(reps), weight: String(weight), setType: 'normal' }; }

function historySession(date, exercises, id = null, extra = {}) {
  return { date, id, exercises, saved_at: `${date}T08:00:00Z`, ...extra };
}

test('Strength: Rekord nur bei klarem Überfliegen des bisherigen Gipfels', () => {
  // Historie: Bankdrücken Gipfel e1RM = 80*(1+5/30) = 93.33
  const history = [historySession('2026-11-03', [ex('Bankdrücken', [set(5, 80)])])];

  // Neu: 100 kg × 3 → e1RM 110 → Rekord; 2. Übung ohne Historie → Erstbesteigung
  const summary = buildWorkoutSummary({
    session: { block: 'Push', sessionMode: 'strength', exercises: [
      ex('Bankdrücken', [set(3, 100)]),
      ex('Dips', [set(8, 0)]),
    ] },
    date: DATE, sessionId: 'a1', syncState: 'confirmed', history, today: TODAY,
  });

  assert.equal(summary.syncState, 'confirmed');
  const bench = summary.exercises.find((e) => e.name === 'Bankdrücken');
  assert.equal(bench.record.kind, 'rekord');
  assert.ok(bench.record.gain > 0.05);
  const dips = summary.exercises.find((e) => e.name === 'Dips');
  assert.equal(dips.record.kind, 'erst');
  assert.equal(summary.records.length, 2);
  assert.ok(summary.muscles.includes('chest'));
  assert.ok(summary.totalSets >= 2);
});

test('Kein Rekord bei Mini-Plus unter der Schwelle und bei Rückfall unter den Gipfel', () => {
  // Gipfel 93.33 — neu 80 kg × 6 → e1RM 96 → nur +2.9 % ≥ 0.5 % …
  // Schwelle ist +0,5 %: 96 ist Rekord. Für den Negativfall: 80 × 4 → 90.67 → kein Rekord.
  const history = [historySession('2026-11-03', [ex('Bankdrücken', [set(5, 80)])])];

  const noRecord = buildWorkoutSummary({
    session: { exercises: [ex('Bankdrücken', [set(4, 80)])] },
    date: DATE, sessionId: null, syncState: 'confirmed', history, today: TODAY,
  });
  assert.equal(noRecord.exercises[0].record, null);

  const belowPeak = buildWorkoutSummary({
    session: { exercises: [ex('Bankdrücken', [set(3, 60)])] },
    date: DATE, sessionId: null, syncState: 'confirmed', history, today: TODAY,
  });
  assert.equal(belowPeak.exercises[0].record, null);
  assert.equal(belowPeak.records.length, 0);
});

test('Mehrere Einheiten am selben Tag: nur das eigene Doc wird aus der Historie ausgeschlossen', () => {
  const history = [
    // gleiche Session (id a1) — darf NICHT als Historie zählen
    historySession(DATE, [ex('Bankdrücken', [set(5, 80)])], 'a1'),
    // andere Einheit desselben Tags — darf zählen
    historySession(DATE, [ex('Kniebeugen', [set(5, 100)])], 'b2'),
  ];

  const summary = buildWorkoutSummary({
    session: { exercises: [ex('Bankdrücken', [set(5, 80)])] },
    date: DATE, sessionId: 'a1', syncState: 'confirmed', history, today: TODAY,
  });
  // Eigene Historie raus → eigener 80er-Satz ist Erstbesteigung, kein Rekord gegen sich selbst
  assert.equal(summary.exercises[0].record.kind, 'erst');

  const filtered = excludeSessionFromHistory(history, DATE, 'b2');
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'a1');
});

test('Cardio (nur Activity, keine Übungen): Summary ohne Crash, Aktivität + Dauer sichtbar', () => {
  const summary = buildWorkoutSummary({
    session: { sessionMode: 'cardio', activity: { type: 'laufen', duration: '45' }, duration: '45' },
    date: DATE, sessionId: null, syncState: 'confirmed', history: [], today: TODAY,
  });
  assert.equal(summary.sessionMode, 'cardio');
  assert.deepEqual(summary.exercises, []);
  assert.equal(summary.activity.type, 'laufen');
  assert.equal(summary.durationMinutes, 45);
  assert.equal(summary.durationSource, 'manual');
  assert.equal(summary.hasWorkout, true);
  assert.equal(summary.records.length, 0);
});

test('HIT-Finisher an einer Kraft-Session', () => {
  const summary = buildWorkoutSummary({
    session: {
      sessionMode: 'strength',
      exercises: [ex('Bankdrücken', [set(5, 60)])],
      activity: { type: 'hiit', duration: '5' },
    },
    date: DATE, sessionId: null, syncState: 'confirmed', history: [], today: TODAY,
  });
  assert.equal(summary.activity.type, 'hiit');
  assert.equal(summary.exercises.length, 1);
  assert.equal(summary.records.length, 1); // Erstbesteigung
});

test('Offline: Historie null → Summary ohne Rekord-Aussagen, recordsKnown false', () => {
  const summary = buildWorkoutSummary({
    session: { exercises: [ex('Bankdrücken', [set(10, 200)])] },
    date: DATE, sessionId: null, syncState: 'local', history: null, today: TODAY,
  });
  assert.equal(summary.syncState, 'local');
  assert.equal(summary.recordsKnown, false);
  assert.equal(summary.records.length, 0);
  assert.equal(summary.exercises[0].record, null);
  // Trotzdem Session-Fakten sichtbar:
  assert.equal(summary.exercises[0].setCount, 1);
  assert.ok(summary.totalVolume > 0);
});

test('Fehlende Werte klar markiert: Dauer/RPE/Notiz null statt erfunden', () => {
  const summary = buildWorkoutSummary({
    session: { exercises: [ex('Bankdrücken', [])] },
    date: DATE, sessionId: null, syncState: 'confirmed', history: [], today: TODAY,
  });
  assert.equal(summary.durationMinutes, null);
  assert.equal(summary.durationSource, null);
  assert.equal(summary.effort, null);
  assert.equal(summary.notes, null);
  assert.equal(summary.location, null);
  assert.equal(summary.block, null);
  // #186 Coaching-Logging: Übung ohne gültige Sätze bleibt sichtbar —
  // mit „keine Werte erfasst" (noValues), ohne erfundene Werte.
  assert.equal(summary.exercises.length, 1);
  const noVal = summary.exercises[0];
  assert.equal(noVal.setCount, 0);
  assert.equal(noVal.noValues, true);
  assert.equal(noVal.top, null);
  assert.equal(noVal.loadRange, null);
  assert.equal(noVal.record, null);
  assert.equal(summary.totalSets, 0);
  assert.equal(summary.hasWorkout, true);
});

test('Dauer aus Session-Gate (Stoppuhr) gewinnt über manuelle Angabe', () => {
  const startedAt = `${DATE}T09:00:00Z`;
  const endedAt = `${DATE}T09:52:00Z`;
  const summary = buildWorkoutSummary({
    session: {
      exercises: [ex('Bankdrücken', [set(5, 60)])],
      duration: '20',
      sessionGate: { startedAt, endedAt, status: 'completed' },
    },
    date: DATE, sessionId: null, syncState: 'confirmed', history: [], today: TODAY,
  });
  assert.equal(summary.durationSource, 'gate');
  assert.equal(summary.durationMinutes, 52);
});

test('Sync-State wird unverändert durchgereicht (keine falsche Erfolgsmeldung)', () => {
  const args = { session: { exercises: [] }, date: DATE, sessionId: null, history: [], today: TODAY };
  assert.equal(buildWorkoutSummary({ ...args, syncState: 'local' }).syncState, 'local');
  assert.equal(buildWorkoutSummary({ ...args, syncState: 'confirmed' }).syncState, 'confirmed');
});
