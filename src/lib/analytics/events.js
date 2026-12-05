// Event-Katalog der anonymen Produkt-Analytics (Issue #183).
//
// Regeln für JEDES Event:
// - Nur coarse Properties (Tab-/Quell-/Art-IDs), NIE: uid, Klientennamen,
//   Datum, Notizen, Gewichte, Reps, Suchtexte, freie Strings aus Nutzereingaben.
// - Namen kleinbuchstaben + Unterstriche, Vergangenheitsform.
// - Neue Events nur mit Katalog-Eintrag + Dokuzeile in docs/ANALYTICS.md —
//   der Sourceguard-Test (posthog.test.mjs) lehnt Events außerhalb des
//   Katalogs und track-Aufrufe mit rohen String-Literalen ab.

export const EVENTS = {
  /** App einmalig pro Seitenladung geöffnet. Keine Properties. */
  app_opened: 'app_opened',
  /** Ansicht gewechselt. { tab: string, sub: string|null } */
  tab_switched: 'tab_switched',
  /** Session explizit gespeichert (nicht Auto-Save). { offline: boolean } */
  session_saved: 'session_saved',
  /** Übungssuche geöffnet. Keine Properties. */
  exercise_search_opened: 'exercise_search_opened',
  /** Übung aus der Suche gewählt. { source: string } — DB-ID wie 'yuhonas'/'recent'. */
  exercise_search_selected: 'exercise_search_selected',
  /** Workout-Zusammenfassung (F04) geöffnet. Keine Properties. */
  workout_summary_opened: 'workout_summary_opened',
  /** Session exportiert. { kind: 'obsidian' | 'markdown' } */
  session_exported: 'session_exported',
  /** Übungs-DB-Spiegel heruntergeladen. { source: string } — Quell-ID. */
  mirror_downloaded: 'mirror_downloaded',
}
