// node --test src/views/Logbuch/logbookStats.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLogbook, sessionToDigest, muscleWeekly, weekWindow, weeklyIntensity, mondayOf, isoWeekNumber, fmtTop, fmtAgo,
  LOGBOOK_DIGEST_SCHEMA,
} from './logbookStats.js';

const bench = (date, sets, extra = {}) => ({
  date, block: 'Push',
  exercises: [{ exercise_id: 'bench', name: 'Bankdrücken', setsArray: sets, ...extra }],
});

test('zuletzt, Gipfel und Abstand', () => {
  const book = buildLogbook([
    bench('2026-09-01', [{ reps: '5', weight: '80' }]),
    bench('2026-09-08', [{ reps: '5', weight: '90' }, { reps: '3', weight: '70' }]),
    bench('2026-09-15', [{ reps: '5', weight: '85' }]),
  ], '2026-09-20');
  const ex = book.byKey.get('id:bench');
  assert.equal(ex.count, 3);
  assert.equal(ex.mode, 'load');
  assert.equal(ex.peak.date, '2026-09-08');
  assert.equal(ex.last.date, '2026-09-15');
  assert.equal(fmtTop(ex.peak, 'load'), '90 kg × 5');
  assert.ok(Math.abs(ex.gap - (1 - 85 / 90)) < 1e-9);
  assert.equal(ex.status, 'nah');
  assert.equal(ex.dormant, false);
});

test('Rekorde: Erstbesteigung, echter Rekord, Rauschen zählt nicht', () => {
  const book = buildLogbook([
    bench('2026-09-01', [{ reps: '5', weight: '80' }]),
    bench('2026-09-08', [{ reps: '5', weight: '80.2' }]), // +0,25 % → kein Rekord
    bench('2026-09-15', [{ reps: '5', weight: '85' }]),
  ], '2026-09-20');
  const kinds = book.byKey.get('id:bench').records.map((r) => r.kind);
  assert.deepEqual(kinds, ['erst', 'rekord']);
  assert.equal(book.kpis.recordsTotal, 1);
  assert.equal(book.kpis.records30, 1);
});

test('Körpergewicht-Übung wird über Wiederholungen gewertet', () => {
  const pull = (date, reps) => ({ date, block: 'Pull', exercises: [{ name: 'Klimmzug', setsArray: [{ reps, weight: '' }] }] });
  const ex = buildLogbook([pull('2026-09-01', '6'), pull('2026-09-08', '9'), pull('2026-09-15', '8')], '2026-09-16').byKey.get('n:klimmzug');
  assert.equal(ex.mode, 'reps');
  assert.equal(ex.peak.maxReps, 9);
  assert.equal(fmtTop(ex.last, 'reps'), '8 Wdh.');
});

test('Alt-Format sets/reps/weight und Aufwärmsätze', () => {
  const book = buildLogbook([
    { date: '2026-09-01', exercises: [{ name: 'Kniebeuge', sets: '3', reps: '5', weight: '100' }] },
    { date: '2026-09-08', exercises: [{ name: 'Kniebeuge', setsArray: [{ reps: '10', weight: '40', setType: 'warmup' }, { reps: '5', weight: '102.5' }] }] },
  ], '2026-09-09');
  const ex = book.byKey.get('n:kniebeuge');
  assert.equal(ex.first.setCount, 3);
  assert.equal(ex.last.setCount, 1); // Aufwärmsatz ignoriert
  assert.equal(ex.peak.date, '2026-09-08');
});

test('mehrere Docs am selben Tag werden zusammengelegt, leere Sätze ignoriert', () => {
  const book = buildLogbook([
    bench('2026-09-01', [{ reps: '5', weight: '80' }]),
    bench('2026-09-01', [{ reps: '5', weight: '82.5' }, { reps: '', weight: '' }]),
  ], '2026-09-02');
  const ex = book.byKey.get('id:bench');
  assert.equal(ex.count, 1);
  assert.equal(ex.first.setCount, 2);
  assert.equal(book.dayRows.length, 1);
});

test('schläft nach 42 Tagen, leere Eingabe crasht nicht', () => {
  const ex = buildLogbook([bench('2026-01-01', [{ reps: '5', weight: '80' }])], '2026-09-01').byKey.get('id:bench');
  assert.equal(ex.dormant, true);
  assert.equal(ex.status, 'neu');
  const empty = buildLogbook([], '2026-09-01');
  assert.equal(empty.exercises.length, 0);
  assert.equal(empty.kpis.trainingDays, 0);
});

test('Rhythmus-Raster markiert die Gipfel-Woche', () => {
  const book = buildLogbook([
    bench('2026-09-01', [{ reps: '5', weight: '80' }]),
    bench('2026-09-08', [{ reps: '5', weight: '90' }]),
  ], '2026-09-14');
  const weeks = weekWindow('2026-09-14', 4);
  assert.deepEqual(weeks, ['2026-08-24', '2026-08-31', '2026-09-07', '2026-09-14']);
  const cells = weeklyIntensity(book.byKey.get('id:bench'), weeks);
  assert.equal(cells.find((c) => c.isPeak).week, '2026-09-07');
  assert.ok(cells.find((c) => c.week === '2026-08-31').ratio < 1);
});

test('Datums-Helfer', () => {
  assert.equal(mondayOf('2026-09-13'), '2026-09-07'); // Sonntag → Montag davor
  assert.equal(mondayOf('2026-09-07'), '2026-09-07');
  assert.equal(isoWeekNumber('2026-01-05'), 2);
  assert.equal(isoWeekNumber('2025-12-29'), 1); // gehört schon zu KW 1/2026
  assert.equal(fmtAgo(0), 'heute');
  assert.equal(fmtAgo(30), 'vor 4 Wo.');
});

test('Digest: buildLogbook liefert aus Digests dasselbe wie aus vollen Sessions', () => {
  const full = [
    { date: '2026-09-01', block: 'Push', saved_at: 'x', notes: 'lang', exercises: [
      { exercise_id: 'bench', name: 'Bankdrücken', primaryMuscles: ['chest'], instructions: 'viel Text', setsArray: [
        { reps: '10', weight: '40', setType: 'warmup' }, { reps: '5', weight: '80', setType: 'normal', note: 'n' },
      ] },
      { id: 'dips', name: 'Dips', sets: '3', reps: '12', weight: '' },
      { name: 'Leer' },
    ] },
    { date: '2026-09-08', block: 'Pull', activity: { type: 'cardio', duration: 20 }, sessionGate: { startedAt: 'a', endedAt: 'b', gps: { lat: 1 } },
      exercises: [{ exercise_id: 'bench', name: 'Bankdrücken', setsArray: [{ reps: '5', weight: '90' }] }] },
    { date: '2026-09-08', exercises: [{ exercise_id: 'bench', name: 'Bankdrücken', setsArray: [{ reps: '3', weight: '95' }] }] },
    { date: '2026-09-10', block: 'Rest', exercises: [] },
  ];
  const digests = full.map((s) => sessionToDigest(s));
  const strip = (book) => JSON.parse(JSON.stringify(book, (k, v) => (k === 'exercises' && Array.isArray(v) && v[0] && 'setsArray' in v[0] ? undefined : v)));
  const a = buildLogbook(full, '2026-09-20');
  const b = buildLogbook(digests, '2026-09-20');
  assert.deepEqual(strip(b.kpis), strip(a.kpis));
  assert.deepEqual(b.records.map((r) => [r.key, r.date, r.score]), a.records.map((r) => [r.key, r.date, r.score]));
  assert.deepEqual(b.exercises.map((e) => [e.key, e.count, e.mode, e.peak?.score, e.last.date, e.status]),
                   a.exercises.map((e) => [e.key, e.count, e.mode, e.peak?.score, e.last.date, e.status]));
  assert.deepEqual(b.dayRows.map((d) => [d.date, d.hasWorkout, d.exerciseCount, d.volume, d.records]),
                   a.dayRows.map((d) => [d.date, d.hasWorkout, d.exerciseCount, d.volume, d.records]));
  // schlank: keine Warm-ups, keine Freitexte
  assert.equal(digests[0].exercises[0].setsArray.length, 1);
  assert.equal(digests[0].notes, undefined);
  assert.equal(digests[1].sessionGate.gps, undefined);
});

test('Digest trägt Dauer, Trainingsart, Finisher-Addons und Gate-Zeiten (Protokoll/Touren)', () => {
  const d = sessionToDigest({
    date: '2026-09-02', duration: 55, trainingsart: 'Hypertrophie', effort: 8, notes: 'x',
    activityAddons: [{ type: 'cycling', distanceKm: '30' }],
    sessionGate: { startedAt: 'a', endedAt: 'b', gps: { lat: 1 } }, exercises: [],
  });
  assert.equal(d.duration, 55);
  assert.equal(d.trainingsart, 'Hypertrophie');
  assert.equal(d.effort, 8);
  assert.equal(d.activityAddons[0].type, 'cycling');
  assert.deepEqual(d.sessionGate, { startedAt: 'a', endedAt: 'b' });
  assert.equal(d.notes, undefined);
});

test('Muskel-Belastung: eine Übung = eine Belastung, Satzzahl nur als Warnung', () => {
  const book = buildLogbook([
    bench('2026-09-08', [{ reps: '10', weight: '40', setType: 'warmup' }, { reps: '5', weight: '80' }, { reps: '5', weight: '80' }], { primaryMuscles: ['Brust'] }),
    bench('2026-09-15', [{ reps: '5', weight: '82' }], { primaryMuscles: ['Brust'] }),
  ], '2026-09-17');
  const rows = muscleWeekly(book.exercises, weekWindow('2026-09-17', 4));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].muscle, 'Brust');
  assert.deepEqual(rows[0].cells.map((c) => c.hits), [0, 0, 1, 1], 'zwei Sätze zählen wie einer');
  assert.equal(rows[0].total, 2);
  assert.equal(rows[0].last4, 2);
  assert.equal(rows[0].warn, false);
});

test('Muskel-Belastung: Dropsätze zählen zum Satz, viele Sätze warnen', () => {
  const sets = (n) => Array.from({ length: n }, () => ({ reps: '8', weight: '60' }));
  const drops = [{ reps: '8', weight: '60' }, { reps: '4', weight: '45', setType: 'drop' }, { reps: '3', weight: '30', setType: 'drop' }, { reps: '2', weight: '20', setType: 'drop' }];
  const win = weekWindow('2026-09-17', 4);
  const calm = muscleWeekly(buildLogbook([bench('2026-09-15', drops, { primaryMuscles: ['Brust'] })], '2026-09-17').exercises, win);
  assert.equal(calm[0].warn, false, 'Dropsätze lösen keine Volumen-Warnung aus');
  const three = muscleWeekly(buildLogbook([bench('2026-09-15', sets(3), { primaryMuscles: ['Brust'] })], '2026-09-17').exercises, win);
  assert.equal(three[0].warn, false);
  const four = muscleWeekly(buildLogbook([bench('2026-09-15', sets(4), { primaryMuscles: ['Brust'] })], '2026-09-17').exercises, win);
  assert.equal(four[0].warn, true);
  assert.equal(four[0].cells[3].warn, true);
  assert.equal(four[0].total, 1, 'vier Sätze bleiben eine Belastung');
});

// ── F03 (#162): Metrikwahl differenzieren ───────────────────────────────────

test('F03: gemischte Satztypen — warmup raus, drop/failure zählen, topReps gehört zum richtigen Satz', () => {
  const ex = buildLogbook([
    bench('2026-09-08', [
      { reps: '10', weight: '40', setType: 'warmup' },
      { reps: '5', weight: '100', setType: 'normal' },
      { reps: '5', weight: '100', setType: 'failure' },
      { reps: '6', weight: '80', setType: 'drop' },
    ]),
  ], '2026-09-09').byKey.get('id:bench');
  const e = ex.entries[0];
  assert.equal(e.setCount, 3, 'Warmup zählt nicht, drop/failure zählen');
  assert.equal(e.sets.filter((s) => s.drop).length, 1, 'Drop behält drop:true');
  assert.equal(ex.heaviest.heaviest.weight, 100);
  assert.equal(ex.bestReps.reps, 6, 'meiste Wdh. im Drop-Satz');
  assert.equal(ex.bestReps.weight, 80, 'Gewicht gehört genau diesem Satz — keine Vermischung');
  // e1RM-Schätzung nur aus dem besten gewichteten Satz: 100×5 → 116,7
  assert.ok(Math.abs(ex.peak.score - 100 * (1 + 5 / 30)) < 1e-9);
});

test('F03: Körpergewicht-Übung — bestReps ohne Zusatzlast, kein e1RM erfunden', () => {
  const pull = (date, sets) => ({ date, block: 'Pull', exercises: [{ name: 'Klimmzug', setsArray: sets }] });
  const ex = buildLogbook([
    pull('2026-09-01', [{ reps: '6', weight: '' }]),
    pull('2026-09-08', [{ reps: '12', weight: '' }, { reps: '5', weight: '', setType: 'drop' }]),
  ], '2026-09-09').byKey.get('n:klimmzug');
  assert.equal(ex.mode, 'reps');
  assert.equal(ex.bestReps.reps, 12);
  assert.equal(ex.bestReps.weight, null, 'ohne Zusatzlast bleibt ohne — keine erfundene Last');
  assert.equal(ex.peak.score, 12, 'Score = max Wdh., kein e1RM aus Nichts');
});

test('F03: fehlendes Gewicht bei Last-Übung — Volume nur aus gewichteten Sätzen, topReps ehrlich', () => {
  const ex = buildLogbook([
    bench('2026-09-08', [{ reps: '6', weight: '' }, { reps: '5', weight: '60' }]),
  ], '2026-09-09').byKey.get('id:bench');
  assert.equal(ex.last.setCount, 2, 'Satz ohne Gewicht zählt als Satz');
  assert.equal(ex.last.volume, 300, 'Volumenlast nur aus gewichteten Sätzen');
  assert.equal(ex.bestReps.reps, 6);
  assert.equal(ex.bestReps.weight, null, 'bester Wdh.-Satz ist der ungewichtete — keine Vermischung mit der 60er-Last');
});

test('F03: Digest und Vollsession liefern identische Metriken (auch topReps/bestReps)', () => {
  const full = [{
    date: '2026-09-08', block: 'Push',
    exercises: [{
      exercise_id: 'bench', name: 'Bankdrücken', setsArray: [
        { reps: '10', weight: '40', setType: 'warmup' },
        { reps: '5', weight: '80' },
        { reps: '8', weight: '60', setType: 'drop' },
      ],
    }],
  }];
  const digests = full.map(sessionToDigest);
  const a = buildLogbook(full, '2026-09-09').byKey.get('id:bench');
  const b = buildLogbook(digests, '2026-09-09').byKey.get('id:bench');
  const pick = (ex) => [ex.mode, ex.peak?.score, ex.heaviest?.date, ex.totalVolume,
    ex.bestReps?.date, ex.bestReps?.reps, ex.bestReps?.weight, ex.records.length];
  assert.deepEqual(pick(b), pick(a), 'LOGBOOK_DIGEST_SCHEMA unverändert — neue Felder sind rein abgeleitet');
});

test('F03: mehrere Sessions am selben Tag — bestReps über den zusammengelegten Tag, nur ein Entry', () => {
  const ex = buildLogbook([
    bench('2026-09-08', [{ reps: '5', weight: '80' }], { note: 'Vormittag' }),
    bench('2026-09-08', [{ reps: '9', weight: '60' }], { note: 'Nachmittag' }),
  ], '2026-09-09').byKey.get('id:bench');
  assert.equal(ex.count, 1, 'gleicher Tag = ein Entry (bestehende Regel bewahrt)');
  assert.equal(ex.entries[0].setCount, 2);
  assert.equal(ex.bestReps.reps, 9);
  assert.equal(ex.bestReps.weight, 60);
});

// ── #186 Coaching-Logging: Übungen ohne Sätze/Ranges als Bürger erster Klasse ──

test('#186: Coaching-Einheit ohne Sets/Reps — Übungen bleiben sichtbar und zählen als Belastung', () => {
  // Matthias-Szenario (04.12.2026): 40 min Kreuzheben in Varianten 80–120 kg,
  // T-Bar Rudern 20 kg, Langhantelrudern ohne Werte, Cable Flys 10 kg.
  // Weder Sets noch Reps sind erfasst — die Rows sind das Log.
  const session = {
    date: '2026-12-04', block: 'Pull', duration: 40,
    exercises: [
      { exercise_id: 'deadlift', name: 'Kreuzheben (Varianten)', primaryMuscles: ['erector_spinae', 'gluteus_maximus'], weight: '80-120', loadRange: '80–120 kg' },
      { exercise_id: 'tbar', name: 'T-Bar Rudern', primaryMuscles: ['latissimus_dorsi'], weight: '20' },
      { exercise_id: 'lhtt', name: 'Langhantelrudern (Obergriff)', primaryMuscles: ['latissimus_dorsi', 'trapezius'] },
      { exercise_id: 'cablefly', name: 'Cable Flys einarmig', primaryMuscles: ['deltoideus_posterior'], weight: '10' },
    ],
  };
  const book = buildLogbook([session], '2026-12-05');
  assert.equal(book.exercises.length, 4, 'keine Übung verschwindet mehr');
  const dl = book.byKey.get('id:deadlift');
  assert.equal(dl.count, 1);
  assert.equal(dl.last.noValues, true);
  assert.equal(dl.last.setCount, 0);
  assert.equal(dl.last.loadRange, '80–120 kg');
  assert.equal(dl.last.score, null, 'kein erfundener Score');
  assert.equal(dl.records.length, 0, 'kein Rekord aus Nichts');
  assert.equal(fmtTop(dl.last, dl.mode), 'keine Werte erfasst');
  // Nur-Gewicht-Übungen zählen weiterhin als gültige Sätze (Bestand vor #186).
  const tbar = book.byKey.get('id:tbar');
  assert.equal(tbar.last.noValues, false);
  assert.equal(tbar.last.setCount, 1);
  assert.equal(tbar.last.heaviest.weight, 20);
  // Belastung je Hauptmuskel: noValues-Entry zählt wie ein Satz.
  const weeks = weekWindow('2026-12-05', 8);
  const rows = muscleWeekly(book.exercises, weeks);
  const hits = Object.fromEntries(rows.map((r) => [r.muscle, r.total]));
  assert.equal(hits['latissimus_dorsi'], 2, 'T-Bar (mit Werten) + Langhantelrudern (ohne Werte)');
  assert.equal(hits['erector_spinae'], 1);
  assert.equal(book.dayRows[0].hasWorkout, true, 'Trainingstag bleibt sichtbar');
});

test('#186: Digest führt loadRange und noValues weiter (Schema 4)', () => {
  const full = [bench('2026-12-04', [], { loadRange: '80–120 kg', weight: '80-120' })];
  const digests = full.map(sessionToDigest);
  assert.equal(LOGBOOK_DIGEST_SCHEMA, 4);
  assert.equal(digests[0].exercises[0].loadRange, '80–120 kg');
  const fromDigest = buildLogbook(digests, '2026-12-05').byKey.get('id:bench');
  assert.equal(fromDigest.last.noValues, true);
  assert.equal(fromDigest.last.loadRange, '80–120 kg');
});

test('#186: warmup-only Übung wird als noValues geloggt, nicht weggeworfen', () => {
  const book = buildLogbook([
    bench('2026-12-04', [{ reps: '10', weight: '40', setType: 'warmup' }]),
  ], '2026-12-05');
  const ex = book.byKey.get('id:bench');
  assert.equal(ex.count, 1);
  assert.equal(ex.last.noValues, true);
  assert.equal(ex.last.setCount, 0, 'Warmup bleibt kein Arbeitssatz');
});
