/**
 * firestore/utils.js — CSV export, parseQuick, coach feed, and multi-user helpers.
 */

import { downloadText, todayISO } from "../shared/utils.js";
import { listSessionsForDate } from "./sessions.js";
import { sessionToCsvRows, toCsv } from "../shared/csvRows.js";

export { getWeekDates, downloadText, num, todayISO, localToday } from "../shared/utils.js";
export { parseQuick } from "../shared/parse.js";

// Coach-Feed-Funktionen (getGlobalJournalFeed, getAllUserProfiles,
// saveCoachFeedback) leben jetzt in ./coach.js.

// ── CSV export ────────────────────────────────────────────────────────────────

export async function exportCsv(days = 14) {
  const today = new Date();
  const dates = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    dates.push(d.toISOString().slice(0, 10));
  }
  // F01/#158: ALLE Sessions pro Tag (listSessionsForDate), ein Row pro Satz
  // (setsArray ausgerollt inkl. setType/rir) — gleicher Vertrag wie lokal.
  const rows = [];
  for (const date of dates) {
    const sessions = await listSessionsForDate(date);
    for (const sess of (sessions || [])) {
      rows.push(...sessionToCsvRows(date, sess));
    }
  }
  const csv = toCsv(rows);
  downloadText(`fitness-${days}d-${todayISO()}.csv`, csv, "text/csv;charset=utf-8");
}
