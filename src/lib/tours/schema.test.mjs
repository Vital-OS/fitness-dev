// node --test src/lib/tours/schema.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractTours, buildTourSessionPayload, findImportConflict,
} from './schema.js';

const fit = (over = {}) => ({
  source: 'fit',
  date: '2026-11-20',
  activityId: '2026-11-20T15:04:30.000Z',
  startIso: '2026-11-20T15:04:30.000Z',
  distanceKm: 42.5,
  durationMin: 95,
  avgSpeedKmh: 26.8,
  notes: 'Import aus FIT-Datei (ride.fit)',
  ...over,
});

test('wiederholter Import derselben Quelle: duplicate + stabile Session-ID', () => {
  const existing = extractTours([tourSession(fit())]);
  assert.equal(findImportConflict(fit(), existing)?.status, 'duplicate');

  const a = buildTourSessionPayload(fit());
  const b = buildTourSessionPayload(fit());
  assert.equal(a.id, b.id, 'gleiche Importreferenz → gleiche Session-ID → kein Zweit-Doc');
  assert.equal(a.id, 'tour_fit_2026-11-20T15-04-30-000Z');
  assert.equal(a.sessionData.activity._importRef.provider, 'fit');
  assert.equal(a.sessionData.activity._importRef.startIso, '2026-11-20T15:04:30.000Z', 'Original-Startzeit unkonvertiert (Zeitzone erhalten)');
});

test('Cross-Provider: FIT und GPX derselben Fahrt werden sicher zusammengeführt', () => {
  const existing = extractTours([tourSession(fit())]);
  const sameRideAsGpx = fit({
    source: 'gpx',
    activityId: '2026-11-20T15:05:20.000Z', // GPS-Start 50 s später
    startIso: '2026-11-20T15:05:20.000Z',
    distanceKm: 44.0, // +3,5 % Toleranz
  });
  const hit = findImportConflict(sameRideAsGpx, existing);
  assert.equal(hit.status, 'duplicate', 'Startzeit ±2 min + Distanz ±10 % = sichere Zuordnung');
});

test('Cross-Provider NICHT zusammenführen bei unsicherer Zuordnung', () => {
  const existing = extractTours([tourSession(fit())]);
  // Startzeit 20 Minuten daneben — trotz ähnlicher Distanz kein Merge:
  const otherRide = fit({
    activityId: '2026-11-20T15:25:00.000Z',
    startIso: '2026-11-20T15:25:00.000Z',
    distanceKm: 45.0,
  });
  const hit = findImportConflict(otherRide, existing);
  assert.equal(hit?.status, 'confirm', 'ähnlich, aber nicht sicher zuordenbar → zur Bestätigung');
});

test('ähnliche, aber getrennte Aktivitäten: anderes Datum = unbedenklich', () => {
  const existing = extractTours([tourSession(fit())]);
  const nextDay = fit({
    activityId: '2026-11-21T15:04:30.000Z',
    startIso: '2026-11-21T15:04:30.000Z',
    date: '2026-11-21',
    distanceKm: 42.0,
  });
  assert.equal(findImportConflict(nextDay, existing), null);
});

test('fehlende IDs: Fingerabdruck (Datum + Distanz + Dauer) erkennt die wiederholte Datei', () => {
  const noId = { source: 'gpx', date: '2026-11-20', distanceKm: 30.2, durationMin: 70 };
  const existing = extractTours([tourSession(noId)]);
  assert.equal(findImportConflict({ ...noId }, existing)?.status, 'duplicate', 'identische Datei ohne Zeitstempel');

  // Ohne Fingerprint-Übereinstimmung: stabile ID unmöglich → Zufalls-ID
  const a = buildTourSessionPayload(noId);
  const b = buildTourSessionPayload({ ...noId });
  assert.notEqual(a.id, b.id);
  assert.ok(a.id.startsWith('tour_'));
  assert.equal(a.sessionData.activity._importRef, undefined);
});

test('fehlende IDs + ähnliche Fahrt: Konflikt zur Bestätigung, nie still', () => {
  const existing = extractTours([tourSession({ source: 'gpx', date: '2026-11-20', distanceKm: 30.2, durationMin: 70 })]);
  const similar = { source: 'fit', date: '2026-11-20', distanceKm: 35.0, durationMin: 82, activityId: 'x', startIso: '2026-11-20T17:00:00.000Z' };
  const hit = findImportConflict(similar, existing);
  assert.equal(hit.status, 'confirm');
});

test('Nutzertrennung: Importreferenz trägt keine Nutzerdaten, Fremdliste matched nicht', () => {
  const ref = buildTourSessionPayload(fit()).sessionData.activity._importRef;
  assert.deepEqual(Object.keys(ref).sort(), ['activityId', 'provider', 'startIso'], 'keine uid im Payload');
  // Die Konfliktsuche läuft immer gegen die eigene Nutzer-Session-Liste
  // (Session-Docs liegen im uid-Namespace). Fremde Tour ohne Importreferenz:
  const foreign = extractTours([tourSession({ source: 'fit', date: '2026-11-20', distanceKm: 99.9, durationMin: 30 })]);
  assert.equal(findImportConflict(fit(), foreign), null);
});

test('verschiedene Quellen am selben Tag ohne Startzeiten: zwei getrennte Touren möglich', () => {
  const morning = { source: 'gpx', date: '2026-11-20', distanceKm: 20.0, durationMin: 50 };
  const evening = { source: 'fit', date: '2026-11-20', distanceKm: 21.0, durationMin: 55 };
  const existing = extractTours([tourSession(morning)]);
  // Distanz +5 %, Dauer +5 min → kein Fingerabdruck-Treffer, aber ähnlich → confirm
  assert.equal(findImportConflict(evening, existing)?.status, 'confirm');
  // Parallele Sessions am selben Tag bleiben nach Bestätigung möglich:
  const a = buildTourSessionPayload(morning);
  const b = buildTourSessionPayload(evening);
  assert.notEqual(a.id, b.id);
});

// ── Helfer: Session-Doc, wie es extractTours nach dem Import vorfindet ─────
function tourSession(tour) {
  const { date, id, sessionData } = buildTourSessionPayload(tour);
  return { date, id, exercises: [], sessionMode: 'cardio', activity: sessionData.activity };
}
