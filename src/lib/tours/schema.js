/**
 * lib/tours/schema.js — Kanonisches Radtour-Zielschema + reine Aggregations-
 * Helfer. Kein I/O hier (kein fetch/localStorage/Firestore) — die eigentliche
 * CRUD-Anbindung sitzt in lib/db/local/tours.js bzw. lib/db/firestore/tours.js,
 * beide bauen auf getSessionHistory()/saveSession()/deleteSession() auf statt
 * eigene ~/.aos-Pfade zu konstruieren (siehe Pfad-Falle in ../CLAUDE.md).
 *
 * Session-JSON bleibt SOT: eine Radtour ist einfach eine Session mit
 * `sessionMode: 'cardio'` und `activity.type === 'cycling'` — exakt das
 * Format, das ActivitySection.jsx (Session/Ausdauertraining-Modal) bereits
 * schreibt. Diese Datei fügt dem `activity`-Objekt additiv drei neue,
 * optionale Felder hinzu (avgSpeedKmh, maxSpeedKmh, elevationGainM), analog
 * zu distanceKm (Commit 24e36a0).
 */

export const CYCLING_TYPE = 'cycling';

export function round1(v) {
  return v == null || Number.isNaN(v) ? null : Math.round(v * 10) / 10;
}
export function round2(v) {
  return v == null || Number.isNaN(v) ? null : Math.round(v * 100) / 100;
}

function toNum(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Ist dieses activity-Objekt eine Radtour? */
export function isCyclingActivity(activity) {
  return !!activity && activity.type === CYCLING_TYPE;
}

/**
 * Extrahiert alle Radtouren aus einer Liste von Session-Objekten (wie sie
 * getSessionHistory()/getRecentSessions() liefern). Eine Session kann eine
 * Radtour über zwei Wege enthalten:
 *  - als Haupt-Activity (sessionMode === 'cardio', activity.type === 'cycling')
 *  - als Finisher-Addon nach einem Krafttraining (activityAddons[])
 * Beide Fälle werden bereits von ActivitySection.jsx/useSession.js erzeugt —
 * hier wird nur gelesen, nichts Neues erfunden.
 */
export function extractTours(sessions) {
  const list = Array.isArray(sessions) ? sessions : [];
  const tours = [];

  for (const session of list) {
    if (!session || !session.date) continue;
    const candidates = [];
    if (isCyclingActivity(session.activity)) candidates.push(session.activity);
    if (Array.isArray(session.activityAddons)) {
      for (const addon of session.activityAddons) {
        if (isCyclingActivity(addon) && addon !== session.activity) candidates.push(addon);
      }
    }
    for (const activity of candidates) {
      tours.push(normalizeTourFromActivity(session, activity));
    }
  }

  return tours.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function normalizeTourFromActivity(session, activity) {
  const distanceKm = toNum(activity.distanceKm);
  const durationMin = toNum(activity.duration);
  let avgSpeedKmh = toNum(activity.avgSpeedKmh);
  if (avgSpeedKmh == null && distanceKm != null && durationMin) {
    avgSpeedKmh = round1(distanceKm / (durationMin / 60));
  }
  return {
    date: session.date,
    sessionId: session.id || null,
    source: activity._importSource || 'manual',
    importRef: activity._importRef || null,
    distanceKm,
    durationMin,
    avgSpeedKmh,
    maxSpeedKmh: toNum(activity.maxSpeedKmh),
    elevationGainM: toNum(activity.elevationGainM),
    notes: activity.notes || '',
    muscleTarget: activity.muscleTarget || null,
  };
}

// ── F06b: kanonische Importreferenz + Idempotenz ────────────────────────────
// Eine Importreferenz identifiziert EINE Aktivität EINES Providers für EINEN
// Nutzer (das Session-Doc liegt ohnehin im uid-Namespace — lokal unter
// ~/.aos/fitness/users/<uid>/, Firestore unter fitness/<uid>/sessions/). Sie
// wird im `activity._importRef` persistiert und macht wiederholte Imports
// derselben Quelle erkennbar, ohne Sessions anhand des Namens oder Datums
// zusammenzuführen.

function importRefOf(tour) {
  if (!tour || !tour.source || tour.source === 'manual') return null;
  // Strava-Touren kommen (serverseitig) mit eigener id; interne Tour-ids
  // (tour_*) sind niemals Provider-Activity-IDs.
  const rawId = tour.activityId ?? (
    tour.id != null && !String(tour.id).startsWith('tour_') ? tour.id : null
  );
  if (rawId == null || rawId === '') return null;
  return {
    provider: String(tour.source),
    activityId: String(rawId),
    startIso: tour.startIso ? String(tour.startIso) : null,
  };
}

function refSlug(s) {
  return String(s).replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

/**
 * Vergleicht eine importierte Tour gegen die vorhandenen Touren desselben
 * Nutzers. Ergebnis:
 *  - { status: 'duplicate', tour } — exakt dieselbe Aktivität (Provider-
 *    Activity-ID, sicherer Cross-Provider-Startzeit-Match FIT↔Strava oder
 *    identischer Fingerabdruck ohne IDs). Kein zweiter Import.
 *  - { status: 'confirm', tour }  — ähnliche, aber nicht sicher zuordbare
 *    Aktivität: Konflikt zur Bestätigung durch den Nutzer, nie still.
 *  - null — neue Tour, unbedenklich importieren.
 * Manuelle Sessions werden nie überschrieben — geprüft wird nur, ob eine
 * NEUE Import-Session angelegt wird.
 */
export function findImportConflict(incoming, existingTours) {
  const list = Array.isArray(existingTours) ? existingTours : [];
  const ref = importRefOf(incoming);
  const startMs = ref?.startIso ? Date.parse(ref.startIso) : NaN;

  for (const t of list) {
    if (ref && t.importRef && t.importRef.provider === ref.provider
      && t.importRef.activityId === ref.activityId) {
      return { status: 'duplicate', tour: t };
    }
  }
  // Sicherer Cross-Provider-Match (z. B. FIT-Datei zur selben Strava-Fahrt):
  // Startzeit ±2 min UND Distanz ±10 % — nur dann wird zusammengeführt.
  for (const t of list) {
    const tStartMs = t.importRef?.startIso ? Date.parse(t.importRef.startIso) : NaN;
    if (!Number.isFinite(startMs) || !Number.isFinite(tStartMs)) continue;
    if (Math.abs(startMs - tStartMs) > 120000) continue;
    const dist = toNum(incoming.distanceKm);
    const tDist = toNum(t.distanceKm);
    if (dist != null && tDist != null && Math.abs(dist - tDist) / Math.max(tDist, dist) <= 0.1) {
      return { status: 'duplicate', tour: t };
    }
  }
  // Fingerabdruck ohne IDs (alte GPX ohne Zeitstempel, wiederholte Datei):
  // gleiches Datum + praktisch identische Distanz UND Dauer → dieselbe Quelle.
  for (const t of list) {
    if (t.date !== incoming.date) continue;
    const dist = toNum(incoming.distanceKm);
    const tDist = toNum(t.distanceKm);
    const dur = toNum(incoming.durationMin);
    const tDur = toNum(t.durationMin);
    if (dist == null || tDist == null || Math.abs(dist - tDist) > 0.05) continue;
    if (dur == null || tDur == null || Math.abs(dur - tDur) > 1) continue;
    return { status: 'duplicate', tour: t };
  }
  // Ähnlich, aber nicht sicher zuordenbar (Datum + Distanz ±25 %, keine
  // Startzeit-Übereinstimmung): Konflikt zur Bestätigung, nie still anlegen.
  for (const t of list) {
    if (t.date !== incoming.date) continue;
    const dist = toNum(incoming.distanceKm);
    const tDist = toNum(t.distanceKm);
    if (dist == null || tDist == null) continue;
    if (Math.abs(dist - tDist) / Math.max(tDist, dist) > 0.25) continue;
    const tStartMs = t.importRef?.startIso ? Date.parse(t.importRef.startIso) : NaN;
    if (Number.isFinite(startMs) && Number.isFinite(tStartMs) && Math.abs(startMs - tStartMs) <= 120000) continue;
    return { status: 'confirm', tour: t };
  }
  return null;
}

/** Distanz-gewichtete Durchschnittsgeschwindigkeit über mehrere Touren. */
export function aggregateTours(tours) {
  const list = Array.isArray(tours) ? tours : [];
  const totalKm = round2(list.reduce((sum, t) => sum + (t.distanceKm || 0), 0));
  const totalDurationMin = list.reduce((sum, t) => sum + (t.durationMin || 0), 0);
  const totalElevationM = list.reduce((sum, t) => sum + (t.elevationGainM || 0), 0);
  const bestMaxSpeedKmh = list.reduce((max, t) => (t.maxSpeedKmh != null && t.maxSpeedKmh > max ? t.maxSpeedKmh : max), 0) || null;
  const longestKm = list.reduce((max, t) => (t.distanceKm != null && t.distanceKm > max ? t.distanceKm : max), 0) || null;
  const avgSpeedKmh = totalDurationMin > 0 ? round1(totalKm / (totalDurationMin / 60)) : null;
  return {
    count: list.length,
    totalKm,
    totalDurationMin,
    totalElevationM: totalElevationM || null,
    avgSpeedKmh,
    bestMaxSpeedKmh,
    longestKm,
  };
}

/**
 * Baut aus einer geparsten/manuellen Tour einen speicherbaren Session-Payload
 * inkl. eindeutiger id (damit mehrere Touren am selben Tag nicht denselben
 * Datei-Slot überschreiben, siehe server.mjs sessionFileName()).
 *
 * F06b: Hat die Tour eine Importreferenz (Provider-Activity-ID), wird die
 * Session-ID stabil daraus abgeleitet — ein wiederholter Import derselben
 * Quelle trifft dasselbe Doc statt eine Zweit-Session anzulegen. Ohne
 * Referenz (manuelle Tour, GPX ohne Zeitstempel) bleibt der bisherige
 * Zufalls-Suffix. Die Importreferenz selbst wird unverändert in
 * `activity._importRef` persistiert (inkl. Original-Startzeit — die
 * Zeitzone der Quelle bleibt erhalten, das Datum wird nicht umgerechnet).
 */
export function buildTourSessionPayload(tour, { idPrefix = 'tour' } = {}) {
  const date = tour.date || new Date().toISOString().slice(0, 10);
  const ref = importRefOf(tour);
  const id = tour.id
    || (ref ? `${idPrefix}_${ref.provider}_${refSlug(ref.activityId)}` : `${idPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const activity = {
    type: CYCLING_TYPE,
    duration: tour.durationMin != null ? String(tour.durationMin) : '',
    distanceKm: tour.distanceKm != null ? String(tour.distanceKm) : '',
    avgSpeedKmh: tour.avgSpeedKmh != null ? String(tour.avgSpeedKmh) : '',
    maxSpeedKmh: tour.maxSpeedKmh != null ? String(tour.maxSpeedKmh) : '',
    elevationGainM: tour.elevationGainM != null ? String(tour.elevationGainM) : '',
    notes: tour.notes || '',
    muscleTarget: tour.muscleTarget || 'full',
  };
  if (ref) {
    activity._importSource = ref.provider;
    activity._importRef = ref;
  } else if (tour.source && tour.source !== 'manual') {
    activity._importSource = tour.source;
  }

  const sessionData = {
    date,
    block: 'Radtour',
    sessionMode: 'cardio',
    exercises: [],
    activity,
    effort: null,
    mood: '',
    notes: tour.notes || '',
    saved_at: new Date().toISOString(),
  };
  return { date, id, sessionData };
}
