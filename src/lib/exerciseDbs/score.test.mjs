// node --test src/lib/exerciseDbs/score.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { scoreNames, pruneWeak, compareRanked } from './score.js'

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

test('Leere Anfrage / leere Namen → 0', () => {
  assert.equal(scoreNames('', ['x']), 0)
  assert.equal(scoreNames('x', []), 0)
})
