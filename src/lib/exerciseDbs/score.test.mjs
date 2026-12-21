// node --test src/lib/exerciseDbs/score.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { scoreNames, pruneWeak, compareRanked, pickConfidentHit, pickMuscleDonor, donorQueries, splitCompounds } from './score.js'

const EX = [
  'Klimmzüge', 'Klimmzüge an Maschine', 'Klimmzug an Leiste', 'Band Assisted Pull-Up',
  'Pull-up Isometric Hold', 'Face Pulls', 'Body-Ups', 'Pull-Over KH',
  'ROC-IT Pec Fly machine legs', 'Hoist ROC-IT Leg Extension', 'Machine Squat',
  'Latzug', 'Latzug Eng', 'Lat Pull Down (Leaning Back)', 'Kabelzug-Fly für die obere Brust',
  'Trizepsdrücken am Kabelzug', 'Bizeps am Kabel', 'Cable Curls', 'Support Squat', 'Cup Hold',
]

function rank(query, names = EX) {
  const rows = names.map((n) => ({ n, score: scoreNames(query, [n]) })).filter((r) => r.score > 0)
  rows.sort((a, b) => compareRanked(a, b, (r) => r.n))
  return pruneWeak(rows).map((r) => r.n)
}

test('Singular findet Plural/Umlaut: klimmzug → Klimmzüge', () => {
  const r = rank('klimmzug')
  assert.ok(r.includes('Klimmzüge'), r.join(' | '))
  assert.ok(r.includes('Klimmzüge an Maschine'))
  assert.ok(r.includes('Klimmzug an Leiste'))
})

test('Klimmzug Maschine: "Klimmzüge an Maschine" ganz oben, kein ROC-IT', () => {
  const r = rank('klimmzug maschine')
  assert.equal(r[0], 'Klimmzüge an Maschine')
  assert.ok(!r.some((n) => /ROC-IT/.test(n)), r.join(' | '))
})

test('pull up machine: ROC-IT Pec Fly (nur wegen "machine") verschwindet', () => {
  const r = rank('pull up machine')
  assert.ok(!r.some((n) => /ROC-IT/.test(n)), r.join(' | '))
})

test('Kurzes Token "up" matcht nicht mitten im Wort (Support, Cup)', () => {
  const r = rank('pull up')
  assert.ok(!r.includes('Support Squat') && !r.includes('Cup Hold'), r.join(' | '))
  assert.ok(r.includes('Band Assisted Pull-Up'))
  assert.ok(r.includes('Pull-up Isometric Hold'))
})

test('Kabelzug findet Kompositum, Kabel findet beides', () => {
  assert.ok(rank('kabelzug').includes('Trizepsdrücken am Kabelzug'))
  const r = rank('kabel')
  assert.ok(r.includes('Bizeps am Kabel') && r.includes('Kabelzug-Fly für die obere Brust'))
})

test('Exakter Name schlägt längere; kürzerer Name zuerst bei Gleichstand', () => {
  const r = rank('latzug')
  assert.equal(r[0], 'Latzug')
  assert.equal(r[1], 'Latzug Eng')
})

test('Ohne vollständigen Treffer bleiben sinnvolle Teiltreffer erhalten', () => {
  const r = rank('klimmzug seilzug')
  assert.ok(r.includes('Klimmzüge'), r.join(' | '))
})

test('Teiltreffer: gleiche Wörter schlagen bloße Wortanfänge (Pull-Up vor Pullover)', () => {
  const r = rank('pull up machine', ['Pullover Machine', 'Scapular Pull-Up'])
  assert.deepEqual(r, ['Scapular Pull-Up', 'Pullover Machine'])
})

test('Nur generisches Wort ("machine") reicht bei Mehrwort-Anfrage nicht', () => {
  assert.equal(scoreNames('bizeps machine', ['ROC-IT Pec Fly machine legs']), 0)
})

// Echter Fall vom 18.12.: Pulse-Log "Wide chin ups" wurde zu "ROC-IT Pec Fly machine legs"
test('"chin" steckt nicht in "machine" (Regression Pulse 18.12.)', () => {
  assert.equal(scoreNames('wide chin ups', ['ROC-IT Pec Fly machine legs']), 0)
  assert.equal(scoreNames('chin', ['Machine Squat']), 0)
})

test('Apostroph: "Reverse cable fly’s" = "Reverse Cable Fly"', () => {
  assert.ok(scoreNames('Reverse cable fly’s', ['Reverse Cable Fly']) >= 50)
  assert.ok(scoreNames("biceps curl's", ['Biceps Curl']) >= 50)
})

test('pickConfidentHit: kein sicherer Treffer → null statt irgendeiner Übung', () => {
  const results = [{ id: 'wger_1769', name: 'ROC-IT Pec Fly machine legs' }, { id: 'x', name: 'Face Pulls' }]
  assert.equal(pickConfidentHit('Wide chin ups', results), null)
  assert.equal(pickConfidentHit('Kabelzug', results), null)
})

// Jeder Katalogeintrag ist eine eigene Übung: "Wide" ändert die Ausführung und darf
// nie auf "Chin-ups" zurückfallen (kein Abschneiden, keine geliehenen Muskeln).
test('pickConfidentHit: Zusatzwort wird NIE abgeschnitten ("Wide chin ups" ≠ "Chin-ups")', () => {
  const results = [
    { id: 'wger_152', name: 'Chin-ups' }, { id: 'wger_1563', name: 'Assisted chin-ups' },
    { id: 'wger_1488', name: 'Klimmzüge (weiter Griff)' }, { id: 'yuhonas_wide-grip_rear_pull-up', name: 'Wide-Grip Rear Pull-Up' },
  ]
  assert.equal(pickConfidentHit('Wide chin ups', results), null)
})

test('pickConfidentHit: Chin ups ≠ Assisted chin-ups, jede ist identisch nur mit sich selbst', () => {
  const results = [{ id: 'wger_1563', name: 'Assisted chin-ups' }, { id: 'wger_152', name: 'Chin-ups' }]
  const p = pickConfidentHit('Chin ups', results)
  assert.equal(p.hit.id, 'wger_152')
  assert.equal(p.identical, true)
  const q = pickConfidentHit('Assisted chin ups', results)
  assert.equal(q.hit.id, 'wger_1563')
  assert.equal(q.identical, true)
})

test('pickConfidentHit: mehrdeutig ("Biceps curls") → ambiguous, Maschine nie bevorzugt', () => {
  const results = [
    { id: 'm', name: 'Machine Bicep Curl' }, { id: 'd', name: 'Dumbbell Bicep Curl' },
    { id: 's', name: 'Standing Biceps Cable Curl' },
  ]
  const p = pickConfidentHit('Biceps curls', results)
  assert.equal(p.ambiguous, true)
  assert.notEqual(p.hit.id, 'm')
})

test('pickConfidentHit: eindeutiger exakter Name ist nicht mehrdeutig', () => {
  const p = pickConfidentHit('Hammer curls', [{ id: 'h', name: 'Hammer Curls' }, { id: 'x', name: 'Dumbbell Hammer Curls' }])
  assert.equal(p.hit.id, 'h')
  assert.equal(p.ambiguous, false)
})

test('Cable Reverse Flys = Reverse Cable Flye (Reihenfolge + y-Plural) → identisch', () => {
  const p = pickConfidentHit('Cable Reverse Flys', [
    { id: 'a', name: 'Reverse Cable Flye' }, { id: 'b', name: 'Cable Crossover' },
  ])
  assert.equal(p.hit.id, 'a')
  assert.equal(p.identical, true)
})

test('"Biceps curls" wird NICHT zu Langhantel-Bizepscurls/Dumbbell Curl gezwungen', () => {
  const p = pickConfidentHit('Biceps curls', [
    { id: 'lh', name: 'Langhantel Biceps Curls' }, { id: 'kh', name: 'Dumbbell Bicep Curl' },
  ])
  assert.equal(p.identical, false, 'Zusatzwort im Katalognamen → getippter Name bleibt')
})

test('Deutsch = Englisch: wide = weit, grip = Griff, cable = Kabel, biceps = Bizeps', () => {
  const kl = [{ id: 'wger_1488', name: 'Klimmzüge (weiter Griff)' }, { id: 'wger_475', name: 'Klimmzüge' }]
  const p = pickConfidentHit('Klimmzüge wide grip', kl)
  assert.equal(p.hit.id, 'wger_1488')
  assert.equal(p.identical, true)
  assert.equal(pickConfidentHit('weiter Griff Klimmzüge', kl).hit.id, 'wger_1488')
  assert.equal(pickConfidentHit('Klimmzüge', kl).hit.id, 'wger_475')
  assert.ok(scoreNames('cable curls', ['Kabel Curls']) >= 50)
  assert.ok(scoreNames('bizeps curl', ['Biceps Curl']) >= 50)
})

test('Übersetzung legt keine Übungen zusammen: chin ≠ klimmzug, wide-grip ≠ Basisübung', () => {
  const r = [{ id: 'k', name: 'Klimmzüge' }, { id: 'w', name: 'Klimmzüge (weiter Griff)' }]
  assert.equal(pickConfidentHit('Chin ups', r), null)
  assert.equal(pickConfidentHit('Klimmzüge', r).hit.id, 'k')
})

test('pickConfidentHit: tied liefert alle gleich guten Kandidaten (für Muskel-Konsens)', () => {
  const p = pickConfidentHit('Kabelzug', [{ id: 'a', name: 'Kabelzug-Fly oben' }, { id: 'b', name: 'Kabelzug-Fly unten' }])
  assert.equal(p.tied.length, 2)
  assert.equal(p.ambiguous, true)
})

test('pickConfidentHit: ganzer Text passt → exact', () => {
  const p = pickConfidentHit('Klimmzüge', [{ id: 'k', name: 'Klimmzüge' }])
  assert.equal(p.hit.id, 'k')
  assert.equal(p.exact, true)
})

test('Leere Anfrage / leere Namen → 0', () => {
  assert.equal(scoreNames('', ['x']), 0)
  assert.equal(scoreNames('x', []), 0)
})

test('Plural kurzer Wörter: rows/ups/legs = row/up/leg', () => {
  assert.ok(scoreNames('Seated cable row', ['Seated Cable Rows']) >= 80)
  assert.ok(scoreNames('chin ups', ['Chin-Up']) >= 50)
})

test('Alias einer kuratierten Übung zählt als identisch', () => {
  const r = [{ id: '021', name: 'Untergriff-Klimmzug', english: 'Chin-Up', aliases: ['Chin ups'] }, { id: 'w', name: 'Chin-ups' }]
  assert.equal(pickConfidentHit('Wide chin ups', r), null)
  assert.ok(pickConfidentHit('Chin ups', r).identical)
})

test('splitCompounds trennt Bizepscurls, lässt Rest in Ruhe', () => {
  assert.equal(splitCompounds('Abwechselnde Bizepscurls'), 'abwechselnde bizeps curls')
  assert.equal(splitCompounds('Klimmzüge'), 'klimmzuege')
})

test('Muskel-Spender: nächstähnliche Übung mit Muskeln, Name bleibt', () => {
  const pool = [
    { id: 'a', name: 'Incline Inner Biceps Curl', primaryMuscles: ['bi'] },
    { id: 'b', name: 'Biceps Curl', primaryMuscles: ['bi2'] },
    { id: 'c', name: 'Hammer Curl', primaryMuscles: ['brachialis'] },
    { id: 'd', name: 'Bizepscurls leer', primaryMuscles: [] },
  ]
  assert.equal(pickMuscleDonor('Abwechselnde Bizepscurls', pool).hit.id, 'b')
  assert.equal(pickMuscleDonor('Hammer curls einarmig', pool).hit.id, 'c')
})

test('Muskel-Spender: kein Spender ohne Kernwort / ohne Muskeln', () => {
  const pool = [{ id: 'l', name: 'L-Sit', primaryMuscles: ['abs'] }, { id: 'x', name: 'Biceps Curl', primaryMuscles: [] }]
  assert.equal(pickMuscleDonor('L-Sit Pull-ups', pool), null)
  assert.equal(pickMuscleDonor('Bizepscurls', pool), null)
  assert.equal(pickMuscleDonor('Biceps Curl', pool, { excludeId: 'x' }), null)
})

test('donorQueries: ganzer Text zuerst, dann Teilphrasen', () => {
  const q = donorQueries('Abwechselnde Bizepscurls')
  assert.equal(q[0], 'abwechselnde bizeps curls')
  assert.ok(q.includes('bizeps curls'))
})

test('Getrennt/zusammen: "Hammer curls" = "Hammercurls", nicht Cross-Body (Pulse 18.12.)', () => {
  const cands = [
    { id: 'wger_272', name: 'Hammercurls' },
    { id: 'yuhonas_hammer_curls', name: 'Dumbbell Cross Body Hammer Curl', display_name: 'Kurzhantel-Kreuzkörper-Hammercurls' },
    { id: 'wger_275', name: 'Hammercurls am Seil' },
  ]
  for (const q of ['Hammer curls', 'Hammer curl', 'hammer-curls']) {
    const r = pickConfidentHit(q, cands)
    assert.equal(r.hit.id, 'wger_272', q)
    assert.equal(r.identical, true, q)
  }
  assert.equal(scoreNames('Pull up', ['Pull-Up']), 100)
  assert.ok(scoreNames('Hammer curls', ['Kurzhantel-Kreuzkörper-Hammercurls']) < 100)
})
