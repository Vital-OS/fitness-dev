/**
 * shared/externalCorrections.js — Muskel-Korrekturen für fehlerhafte wger/yuhonas-Rohdaten.
 *
 * SSOT ist fitness/catalog/kb/registry/external_corrections.yml (siehe dortigen Kopf). Der Build-Schritt
 * scripts/build-exercise-bulk-data.mjs wendet sie beim Erzeugen des Bulk-Bundles an; das Python-Pendant
 * ist fitness/catalog/core/external_corrections.py. Matching nur über IDs, nie über Namen.
 */

const keyOf = (source, id) => `${source}:${String(id).trim().toLowerCase()}`;

/** `entries` aus der Registry-Datei → Index {'wger:184': {...}, 'yuhonas:sumo_deadlift': {...}}. */
export function buildCorrectionIndex(entries) {
  const index = new Map();
  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!entry || !["wger", "yuhonas"].includes(entry.source)) continue;
    if (entry.id === undefined || entry.id === null || entry.id === "") continue;
    if (!Array.isArray(entry.primary_muscles) || entry.primary_muscles.length === 0) continue;
    index.set(keyOf(entry.source, entry.id), entry);
  }
  return index;
}

/** Gibt den Eintrag mit korrigierten Muskeln zurück (Original bleibt unverändert). */
export function applyExternalCorrection(ex, index) {
  if (!ex || !index || index.size === 0) return ex;
  let correction = null;
  if (ex.wger_id !== undefined && ex.wger_id !== null && ex.wger_id !== "") {
    correction = index.get(keyOf("wger", ex.wger_id)) || null;
  }
  if (!correction && ex.yuhonas_id) correction = index.get(keyOf("yuhonas", ex.yuhonas_id)) || null;
  if (!correction) return ex;
  const primary = correction.primary_muscles.map(String);
  const secondary = Array.isArray(correction.secondary_muscles)
    ? correction.secondary_muscles.map(String)
    : (ex.secondary_muscles || []).map(String).filter((m) => !primary.includes(m));
  for (const m of correction.add_secondary || []) {
    if (!primary.includes(String(m)) && !secondary.includes(String(m))) secondary.push(String(m));
  }
  return { ...ex, primary_muscles: primary, secondary_muscles: secondary };
}
