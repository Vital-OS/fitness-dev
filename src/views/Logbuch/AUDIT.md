# Audit: Logbuch

## Zweck
Makro-Sicht auf alle Sessions: pro Übung zuletzt/Gipfel/Rekorde, Rhythmus über Wochen, Wochen-Chronik.

## Komponenten
| Datei | Zweck |
|-------|-------|
| `index.jsx` | Shell, Linsen, Filter, KPIs |
| `useLogbook.js` | Historie laden + aggregieren |
| `logbookStats.js` / `.test.mjs` | Aggregation + 8 Unit-Tests (`node --test`) |
| `ExerciseCodex.jsx` | Übungs-Kodex + Dossier |
| `PeakProfile.jsx` | Gipfel-Profil (SVG) |
| `RecordChronicle.jsx` | Rekord-Chronik |
| `RhythmGrid.jsx` | Stempelkarte Übung × Woche |
| `WeekChronik.jsx` | Wochen-Timeline mit Verwaltung einzelner Sessions (Öffnen, Datum ändern, Löschen) |

## Stand 2026-10-31 (Erstversion)
- Geprüft: ESLint sauber, `vite build` ok, Unit-Tests grün, SSR-Screenshot mit echten lokalen Daten.
- **Nicht** gegen Firestore-Prod-Daten oder im laufenden Dev-Server getestet (`:9100` war nicht gestartet).

## Auffälligkeiten / offen
- Übungen werden nach `exercise_id` bzw. Namens-Slug gruppiert: dieselbe Übung unter zwei Namen
  (Sprachmix, mit/ohne ID) erscheint doppelt. Zusammenführen bewusst nicht automatisiert.
- Körpergewicht-Übungen mit eingetragenem Körpergewicht als `weight` (z. B. Dips 84 kg) laufen im
  Modus `load` — der Score ist dann das Körpergewicht-1RM, nicht die Wiederholungszahl.
- `getSessionHistory(2000)` ist lokal ein Sessions-Limit, in Firestore ein Tage-Limit.
- Kodex rendert alle Übungen ohne Virtualisierung — bei mehreren hundert Übungen Pagination ergänzen.

## Update 2026-11-08 — Datenquelle-Kennzeichnung (HOTLIST task 115)

Kopfzeile zeigt jetzt Cloud/Lokal-Badge aus `useLogbook().dataOrigin`
(`_origin` der Digest-Sessions, gesetzt im `@db`-Barrel). Offen bewusst:
Badge nur, wenn Sessions geladen sind (leeres Logbuch → keine Angabe).

2026-11-28: Die bewusste Read-only-Abspaltung ist aufgehoben. SessionActions lädt vollständige Dokumente je Datum/Kennung; sessionActions.js verhindert das Zurückschreiben aggregierter Digest-Daten. Belegte Zielkennungen werden durch relocateSession abgewiesen.

## F03 (2026-12-05) — Metrikwahl im Kodex-Dossier differenziert (#162)

- `logbookStats.js`: `makeEntry` liefert jetzt `topReps` (Satz mit den meisten Wdh. inkl. genau dessen Gewicht), `finishExercise` daraus `bestReps: {date, reps, weight}` je Übung. Alle neuen Felder sind rein abgeleitet — `LOGBOOK_DIGEST_SCHEMA` bleibt 3, Vollsession und Digest rechnen identisch (Test pinnt das).
- `ExerciseCodex.jsx` Dossier: neue Stat-Kacheln „e1RM ≈" (nur `mode === 'load'`, Epley-Schätzung aus gewichteten Sätzen, als Schätzung gekennzeichnet) und „Beste Wdh." (Untertitel nennt Datum + Gewicht genau dieses Satzes, „ohne Zusatzlast" bei Körpergewicht) — gleichnamige Varianten und Last-/Körpergewicht-Metrike sind so nicht vermischt darstellbar.
- Bewusst NICHT ergänzt: Haltedauer/Skillstufe-Metriken — Sessions führen keine Zeitfelder, also werden keine erfunden. Volumenlast bleibt Kennzahl, wird nirgends als Recovery-Score benutzt (muscleWeekly zählt Belastungen, unverändert).
- Bestehende Regeln bewahrt: Warmups raus, Drops mit `drop:true`, failure = Arbeitssatz, Gipfel/Chronik/Records unverändert, mehrere Docs am selben Tag = ein Entry.
- Tests (5 neue in `logbookStats.test.mjs`): gemischte Satztypen, Körpergewicht ohne erfundene Last, fehlendes Gewicht (Volumen nur aus gewichteten Sätzen), Digest-Identität inkl. topReps/bestReps, mehrere Sessions am selben Tag.

## #186 (2026-12-05) — Coaching-Logging: Übungen ohne Sätze als Bürger erster Klasse

- Produktentscheid (Owner, aus Coaching-Praxis): Reale Einheiten haben oft keine zählbaren Sets/Reps (40 min Kreuzheben-Varianten 80–120 kg, T-Bar, Rudern). Die gespeicherte Übungs-Row ist das Log — Hevy-Style Set-Zwang ist bewusst abgelehnt.
- `logbookStats.js`: `makeEntry` liefert für Übungen ohne gültige Sätze jetzt einen `noValues`-Entry (setCount 0, kein top/heaviest/score, kein Rekord) statt `null` — die Übung verschwindet nicht mehr aus Logbuch/Muskel-Load/F04. `muscleWeekly` zählt sie wie gehabt als eine Belastung je Hauptmuskel (der `|| 1`-Fall greift jetzt tatsächlich). `fmtTop` zeigt „keine Werte erfasst".
- `loadRange` („80–120 kg") je Übung: Anzeige-Only, fließt in keinen Score/Volumen; `LOGBOOK_DIGEST_SCHEMA` → 4 (Digest führt `loadRange` fort, Roundtrip getestet).
- `muscleSetVolume.js`: `isLoggedExercise` zählt identifizierte Rows (Name/ID) als Log — konsistent mit `sessionHasLoggedWorkout`, das Sessions mit Übungs-Rows ohnehin zählt. Nackte leere Objekte ohne Identität bleiben „nicht geloggt".
- `ExerciseCodex.jsx`-Zeilen: noValues-Entry zeigt „keine Werte erfasst · <Lastbereich>" statt leerer Sätzliste.
- Alt-Vertrag-Tests bewusst umgestellt („leere Planzeile zählt nicht" → zählt als Log): sie wachten über genau das Verhalten, das #186 per Owner-Entscheid abschafft.
