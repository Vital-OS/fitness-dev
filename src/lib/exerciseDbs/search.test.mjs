import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreNames, mergeRanked, dropLegacyYuhonas, searchMirrors, isLegacyYuhonasId } from './search.js';

test('scoreNames: exakte/beginnende Treffer, Umlaut-Faltung und Alias-Namen', () => {
  assert.equal(scoreNames('Bankdrücken', ['Bankdrücken']), 100);
  assert.equal(scoreNames('bankdruecken', ['Bankdrücken']), 100, 'ä wird zu ae gefaltet');
  assert.equal(scoreNames('Knie', ['Kniebeuge']), 80, 'beginnender Treffer');
  assert.equal(scoreNames('squat', ['Kniebeuge', 'Squat']), 100, 'Alias-Name gefunden');
  assert.equal(scoreNames('BANK', ['bankdrücken']), 80, 'case-insensitive');
  assert.equal(scoreNames('liege', ['Bankdrücken']), 0, 'kein Treffer → 0');
  // Umlaute in beide Richtungen: query mit echtem Umlaut, Name gefaltet
  assert.equal(scoreNames('Übungen', ['Uebungen']), 100);
});

test('scoreNames: Multi-Token (jeder Token enthalten) und zusammenhängender Substring', () => {
  assert.equal(scoreNames('seated row', ['Seated Cable Row']), 50, 'beide Tokens, kein Substring');
  assert.equal(scoreNames('cable row', ['Seated Cable Row']), 60, 'zusammenhängender Substring schlägt Multi-Token');
});

test('mergeRanked: kuratierter Eintrag rangiert über Mirror-Duplikat gleicher Punktzahl', () => {
  const curated = { id: 'expert-1', exercise_id: 'expert-1', name: 'Nordic Curl', source: 'expert' };
  const mirrorDupe = { id: 'yuhonas_42', exercise_id: 'yuhonas_42', name: 'Nordic Curl', source: 'yuhonas' };
  const merged = mergeRanked([curated], [{ record: mirrorDupe, score: 100 }], 'nordic curl', 10);
  assert.equal(merged[0].id, 'expert-1', 'Expert-Tier-Bonus gewinnt');
  assert.equal(merged[1].id, 'yuhonas_42');
});

test('mergeRanked: gleiche Namen mit verschiedenen IDs bleiben getrennte Treffer', () => {
  const rows = [
    { id: 'a1', exercise_id: 'a1', name: 'Row', source: 'expert' },
    { id: 'b2', exercise_id: 'b2', name: 'Row', source: 'inbox' },
  ];
  const merged = mergeRanked(rows, [], 'row', 10);
  assert.equal(merged.length, 2);
  assert.deepEqual(merged.map((r) => r.id).sort(), ['a1', 'b2'], 'keine Namen-Zusammenführung');
});

test('mergeRanked: identische Roh-ID wird vom Katalog abgedeckt (skipIds vorher)', () => {
  // Der Skip passiert in searchMirrors (skipIds) — hier das Pendant:
  // die gemeinsame Rangliste selbst dedupliziert NICHT über Namen.
  const mirrorVariant = { id: 'yuhonas_43', exercise_id: 'yuhonas_43', name: 'Row', source: 'yuhonas' };
  const merged = mergeRanked([], [{ record: mirrorVariant, score: 60 }], 'row', 10);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].id, 'yuhonas_43');
});

test('dropLegacyYuhonas: Bulk-Records raus, kuratierte Drafts mit yuhonas_-ID bleiben', () => {
  const rows = [
    { id: 'yuhonas_001', name: 'Alt' },
    { id: 'yuhonas_002', name: 'Coach-Draft' },
    { id: 'expert-9', name: 'Expert' },
  ];
  const kept = dropLegacyYuhonas(rows, new Set(['yuhonas_002']));
  assert.deepEqual(kept.map((r) => r.id), ['yuhonas_002', 'expert-9']);
  assert.ok(isLegacyYuhonasId('yuhonas_001'));
  assert.ok(!isLegacyYuhonasId('expert-9'));
});

test('searchMirrors (ohne IndexedDB): fehlende Quelle wird gemeldet, deaktivierte nicht', async () => {
  // In node --test gibt es kein IndexedDB → jede aktivierte Quelle ist
  // "auf diesem Gerät fehlend" und landet in `missing`, Ergebnisse bleiben 0.
  const enabledOn = await searchMirrors('curl', { enabled: { yuhonas: true } });
  assert.deepEqual(enabledOn.results, []);
  assert.ok(enabledOn.missing.includes('yuhonas'), 'fehlender Mirror ≠ stillschweigend 0 Treffer');

  const enabledOff = await searchMirrors('curl', { enabled: { yuhonas: false } });
  assert.deepEqual(enabledOff.results, []);
  assert.deepEqual(enabledOff.missing, [], 'deaktivierte Quelle zählt nicht als fehlend');
});

test('searchMirrors: lokale Treffer wären offline nutzbar — fehlender Mirror triggert nur missing, keinen Fehler', async () => {
  const out = await searchMirrors('', {});
  assert.deepEqual(out.results, []);
  assert.ok(Array.isArray(out.missing));
});
