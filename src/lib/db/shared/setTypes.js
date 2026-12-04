/**
 * setTypes.js — kanonische Satztypen (F01a, Benchmark #157/#161).
 *
 * Konventionen (bestehend, hier zentralisiert):
 *  - normal  — Arbeitssatz
 *  - warmup  — Aufwärmsatz, zählt NICHT als Belastung (muscleSetVolume)
 *  - drop    — Dropsatz, gehört zum Satz davor, zählt nicht extra
 *  - failure — Arbeitssatz bis zum Muskelversagen, zählt voll als Belastung
 *
 * RIR (Reps in Reserve) ist ein optionales Attribut pro Satz: 0 ist gültig
 * (Satz bis zum Versagen), leer/undefined = unbekannt. Nie geschätzt.
 */
export const SET_TYPES = ['normal', 'warmup', 'drop', 'failure'];

export const SET_TYPE_LABELS = {
  normal: 'Arbeit',
  warmup: 'Warmup',
  drop: 'Drop',
  failure: 'Failure',
};

/** Nächster Typ beim Durchklicken in der UI (normal → warmup → drop → failure → normal). */
export function nextSetType(current) {
  const found = SET_TYPES.indexOf(String(current || 'normal'));
  const idx = found === -1 ? 0 : found; // unbekannt wird wie normal behandelt
  return SET_TYPES[(idx + 1) % SET_TYPES.length];
}

export function isValidSetType(value) {
  return SET_TYPES.includes(String(value ?? ''));
}

/** Normalisiert ein rohes setType-Attribut (Altformat/unbekannt/leer → normal). */
export function normalizeSetType(value) {
  const v = String(value ?? '');
  return SET_TYPES.includes(v) ? v : 'normal';
}

/**
 * Zählt ein Satz als Belastung (One-Set-to-Failure-Modell)?
 * Warmup und Drop zählen nicht; Failure ist ein vollwertiger Arbeitssatz.
 */
export function isWorkSet(set) {
  const t = normalizeSetType(set?.setType);
  return t === 'normal' || t === 'failure';
}

/** RIR normalisieren: Zahl ≥ 0 als String, leer/undefined → null (unbekannt). */
export function normalizeRir(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const n = Number(String(value).replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) return null;
  return String(n);
}
