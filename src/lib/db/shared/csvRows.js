/**
 * csvRows.js — gemeinsamer fachlicher Vertrag für CSV-Export (F01/#158).
 *
 * Firestore- und lokaler Export sollen dieselben Spalten liefern:
 * ein Row pro Satz (setsArray ausgerollt), nicht pro Übung. Legacy-Übungen
 * ohne setsArray fallen auf eine Row mit sets/reps/weight zurück.
 */

export const CSV_HEADER = ["date", "session_id", "block", "exercise", "set_index", "set_type", "rir", "reps", "weight", "note", "effort"];

function exerciseSets(ex) {
  if (Array.isArray(ex?.setsArray) && ex.setsArray.length) return ex.setsArray;
  if (Array.isArray(ex?.sets) && ex.sets.length) return ex.sets;
  return null;
}

/**
 * Eine Session → CSV-Rows (ohne Header). Mehrere Sessions pro Tag liefern
 * eigene Rows mit jeweiliger session_id (kanonisch: null → leere Spalte).
 */
export function sessionToCsvRows(date, session) {
  const rows = [];
  const base = {
    date: date || session?.date || "",
    session_id: session?.id ?? session?.session_id ?? "",
    block: session?.block || "",
    note: "",
    effort: session?.effort ?? "",
  };
  for (const ex of (session?.exercises || [])) {
    const sets = exerciseSets(ex);
    if (sets) {
      sets.forEach((s, idx) => {
        rows.push({
          ...base,
          exercise: ex.name || ex.exercise_id || "",
          set_index: s.setIndex ?? idx + 1,
          set_type: s.setType || "normal",
          rir: s.rir ?? "",
          reps: s.reps ?? "",
          weight: s.weight ?? "",
          note: ex.note || "",
        });
      });
    } else {
      rows.push({
        ...base,
        exercise: ex.name || ex.exercise_id || "",
        set_index: 1,
        set_type: "normal",
        rir: "",
        reps: ex.reps ?? "",
        weight: ex.weight ?? "",
        note: ex.note || "",
      });
    }
  }
  // Activity-only-Session (Cardio/Radtour, exercises leer): eine ehrliche
  // Zeile statt Complete-Ausfall — Typ als Übung, Dauer/Distanz in der Notiz
  // (reps/weight-Spalten bleiben frei, keine Spaltensemantik verbiegen).
  if (rows.length === 0 && session?.activity?.type) {
    const parts = [];
    if (session.activity.duration) parts.push(`${session.activity.duration} min`);
    if (session.activity.distanceKm) parts.push(`${session.activity.distanceKm} km`);
    rows.push({
      ...base,
      exercise: session.activity.type,
      set_index: 1,
      set_type: "normal",
      rir: "",
      reps: "",
      weight: "",
      note: parts.join(" · "),
    });
  }
  return rows;
}

/** CSV-serialisieren mit korrektem Quoting (Quotes verdoppeln). */
export function toCsv(rows, header = CSV_HEADER) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [header.map(esc).join(","), ...rows.map((r) => header.map((h) => esc(r[h])).join(","))].join("\n");
}
