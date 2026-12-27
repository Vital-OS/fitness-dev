import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prevSetsFromHistory, progressSets, formatPrevSummary } from './utils.js';

test('Letztes Mal: Zeit-Sätze bleiben erhalten und werden als Sekunden zusammengefasst', () => {
  const prev = { setsArray: [{ duration: '45' }, { duration: '45' }, { duration: '50' }] };
  assert.deepEqual(prevSetsFromHistory(prev).map((s) => s.duration), ['45', '45', '50']);
  assert.equal(formatPrevSummary({ setsArray: [{ duration: '45' }, { duration: '45' }] }), '2× 45 s');
  assert.equal(formatPrevSummary(prev), '45 s, 45 s, 50 s');
});

test('Progression: Zeit-Satz +5 s, Kraftsatz wie bisher', () => {
  assert.equal(progressSets([{ reps: '', weight: '', duration: '45' }])[0].duration, '50');
  assert.equal(progressSets([{ reps: '8', weight: '60' }])[0].weight, '62.5');
});
