// Pure Logik der Klienten-App — läuft im Build (scripts/build-static-app.mjs)
// und manuell: node --test client-plan/tests/schedule.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  localDay, weekdayIndex, todaySession, doneIdsOn, isDoneOn,
  setsSummary, versionOf, currentWeek, routinesOf,
} from '../js/schedule.js';

const plan = (routines, extra = {}) => ({
  id: 'p1', status: 'published', coachUid: 'coach',
  published: { version: 3, routines }, ...extra,
});

const r = (id, label, weekdays, exercises = []) => ({ id, label, weekdays, exercises, order: 1 });

// Di, 8. Dez 2026 (weekdayIndex 1) als „jetzt"
const TUE = new Date(2026, 11, 8, 15, 0);
// Fr, 11. Dez 2026
const FRI = new Date(2026, 11, 11, 9, 0);
const TUE_KEY = localDay(TUE);

test('weekdayIndex: Montag=0 … Sonntag=6', () => {
  assert.equal(weekdayIndex(new Date(2026, 11, 7)), 0); // Mo
  assert.equal(weekdayIndex(new Date(2026, 11, 8)), 1); // Di
  assert.equal(weekdayIndex(new Date(2026, 11, 13)), 6); // So
});

test('Heute geplant und offen → open', () => {
  const p = plan([r('t1', 'Tag 1', [1, 3]), r('t2', 'Tag 2', [4])]);
  const s = todaySession(p, [], TUE);
  assert.equal(s.state, 'open');
  assert.equal(s.routine.id, 't1');
});

test('Heute geplant und abgeschlossen (unser Tages-Doc) → done + nächste', () => {
  const p = plan([r('t1', 'Tag 1', [1, 3]), r('t2', 'Tag 2', [4])]);
  const comps = [{ routineId: 't1', date: TUE_KEY, doneExerciseIds: ['e1'], completedAt: `${TUE_KEY}T18:00:00.000Z` }];
  const s = todaySession(p, comps, TUE);
  assert.equal(s.state, 'done');
  assert.equal(s.routine.id, 't1');
  assert.equal(s.next.routine.id, 't1'); // t1 läuft Di+Do → nächste Wiederholung am Do
  assert.equal(s.next.inDays, 2);
  assert.deepEqual(doneIdsOn(comps, 't1', TUE_KEY), ['e1']);
});

test('plan-dev-completeRoutine-Doc (completedAt, ohne date) zählt als heute erledigt', () => {
  const p = plan([r('t1', 'Tag 1', [1, 3])]);
  const comps = [{ routineId: 't1', completedAt: `${TUE_KEY}T19:30:00.000Z` }];
  const s = todaySession(p, comps, TUE);
  assert.equal(s.state, 'done');
  assert.equal(isDoneOn(comps, 't1', TUE_KEY), true);
  assert.deepEqual(doneIdsOn(comps, 't1', TUE_KEY), []);
});

test('Heute nicht geplant → rest mit nächster Einheit', () => {
  const p = plan([r('t1', 'Tag 1', [4])]);
  const s = todaySession(p, [], TUE);
  assert.equal(s.state, 'rest');
  assert.equal(s.routine.id, 't1');
  assert.equal(s.inDays, 3); // Di → Fr
});

test('Heute erledigt, morgen wieder geplant → done zeigt heutige', () => {
  const p = plan([r('t1', 'Tag 1', [1]), r('t2', 'Tag 2', [2])]);
  const comps = [{ routineId: 't1', date: TUE_KEY, doneExerciseIds: [], completedAt: `${TUE_KEY}T07:00:00.000Z` }];
  const s = todaySession(p, comps, TUE);
  assert.equal(s.state, 'done');
  assert.equal(s.next.inDays, 1);
});

test('ohne Wochentage → Rotationsmodell über completions.length', () => {
  const p = plan([r('t1', 'Tag 1', []), r('t2', 'Tag 2', null), r('t3', 'Tag 3', [])]);
  let s = todaySession(p, [], FRI);
  assert.equal(s.state, 'open');
  assert.equal(s.routine.id, 't1');
  assert.equal(s.rotation, true);
  s = todaySession(p, [{ routineId: 't1', date: localDay(FRI), doneExerciseIds: [], completedAt: `${localDay(FRI)}T18:00:00.000Z` }], FRI);
  assert.equal(s.routine.id, 't2');
});

test('keine Routinen → none', () => {
  assert.equal(todaySession(plan([]), [], TUE).state, 'none');
});

test('setsSummary: templateSets mit reps/weight, target_sets, note-frei', () => {
  assert.equal(setsSummary({ templateSets: [{ reps: 10, weight: 40 }, { reps: 10, weight: 40 }, { reps: 10, weight: 40 }] }), '3 × 10 · 40 kg');
  assert.equal(setsSummary({ target_sets: 4 }), '4 Sätze');
  assert.equal(setsSummary({}), '3 Sätze');
  assert.equal(setsSummary({ templateSets: [{ reps: '8–12' }] }), '1 × 8–12');
});

test('versionOf: published.version, sonst headVersion, sonst 1', () => {
  assert.equal(versionOf(plan([])), 3);
  assert.equal(versionOf({ headVersion: 7 }), 7);
  assert.equal(versionOf({}), 1);
  assert.equal(versionOf({ published: { version: 'x' } }), 1);
});

test('routinesOf sortiert nach order', () => {
  const p = plan([{ id: 'b', order: 2 }, { id: 'a', order: 1 }]);
  assert.deepEqual(routinesOf(p).map((x) => x.id), ['a', 'b']);
});

test('currentWeek: Startdatum vorhanden → Woche 1-basiert', () => {
  const p = plan([], { startDate: '2026-11-30' });
  assert.equal(currentWeek(p, TUE), 2); // 9. Dez = Tag 10 → Woche 2
  assert.equal(currentWeek({}), null);
});
