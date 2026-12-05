// adapters/index.js — Registry der Radtour-Importer. Erweiterbares
// Adapter-Pattern: FILE_ADAPTERS parsen tatsächlich lauffähig (kein
// externer API-Zugang nötig, reiner Client-seitiger Datei-Parse).
// LIVE_ADAPTERS sind Stubs mit `configured: false` — ehrlich markiert,
// bis echte API-Keys/OAuth-Clients existieren (siehe live/liveAdapter.js).
import { parseGpxFile } from './gpx.js';
import { parseTcxFile } from './tcx.js';
import { parseFitFile } from './fit.js';
import { googleFitAdapter } from './live/googleFit.js';
import { garminAdapter } from './live/garmin.js';
import { appleHealthAdapter } from './live/appleHealth.js';
import { huaweiAdapter } from './live/huawei.js';

// Strava ist GEPARKT (Owner-Entscheidung 2026-12-05): der zugehörige
// Server (server.mjs/Cloud Functions) ist obsolet — der Adapter zeigte
// einen toten OAuth-Pfad als nutzbares Feature an. Dateien (live/strava.js,
// live/strava.firestore.js) und der @tours-strava-Alias bleiben liegen,
// der Adapter ist nur aus der Registry genommen, bis es einen echten,
// lebenden Server-SOT gibt.

export const FILE_ADAPTERS = [
  { id: 'gpx', label: 'GPX', extensions: ['.gpx'], parse: parseGpxFile },
  { id: 'tcx', label: 'TCX', extensions: ['.tcx'], parse: parseTcxFile },
  { id: 'fit', label: 'FIT', extensions: ['.fit'], parse: parseFitFile },
];

// Alle Live-Adapter bleiben ehrliche Stubs (configured: false) — kein
// toter OAuth-Pfad mehr im Touren-Tab.
export const LIVE_ADAPTERS = [
  googleFitAdapter,
  garminAdapter,
  appleHealthAdapter,
  huaweiAdapter,
];

export function findFileAdapterFor(filename) {
  const lower = String(filename || '').toLowerCase();
  return FILE_ADAPTERS.find((a) => a.extensions.some((ext) => lower.endsWith(ext))) || null;
}

/** Alle unterstützten Datei-Endungen, z.B. für <input accept="..."> */
export function fileAdapterAccept() {
  return FILE_ADAPTERS.flatMap((a) => a.extensions).join(',');
}
