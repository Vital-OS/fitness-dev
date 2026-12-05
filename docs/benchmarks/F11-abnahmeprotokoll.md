# F11 — Abnahmeprotokoll: Nachtragen, Wiederfinden, Datenmitnahme (#172)

**Datum:** 2026-12-05 · **Commit-Basis:** master (nach #187) · **Durchgeführt:** Agenten-Session (Mistral Vibe)

## Szenario (reproduzierbar, synthetisch)

Ein Tag (2026-12-04) mit zwei Einheiten:
1. **Kraft-Session** (Push): Bankdrücken mit 4 variablen Sätzen (Warmup → normal RIR 2 → failure RIR 0 → Drop), Dips 8× Körpergewicht — via Plan-Draft bzw. Schnell-Logging erfasst.
2. **Cardio-Session** (Radtour): 75 min, 30,5 km — als zweite Einheit desselben Tags.

Der Datenfluss-Test `src/lib/benchmarkFlow.test.mjs` prüft die Schritte S2–S7 gegen diese Fixture in derselben node --test-Infrastruktur wie alle Repo-Tests (keine zweite Testinfrastruktur; Speicher-/Importintegrität aus #165/#160 unverändert wiederverwendet).

## Ergebnis

| Schritt | Prüfung | Status | Beleg |
|---|---|---|---|
| S1 Plan übernehmen | `mergeDraftIntoExercises` liegt im plan-dev-Submodul (UI-Schritt) | **offen** (Geräteabnahme) | — |
| S2 Variable Sätze | Satztyp-Zyklus, RIR (0 gültig, leer/negativ = unbekannt), isWorkSet-Regeln | **bestanden** | benchmarkFlow.test.mjs S2, setTypes.test.mjs |
| S3 Vorwerte wiederfinden | formatPrevSummary: variable Sätze als ehrliche Liste | **bestanden** | S3, utils.test.mjs (#177) |
| S4 Frühere Einheit öffnen | previousExerciseEntries: Tages-/Zeit-Filter, eigene Session raus | **bestanden** | S4, previousExercise.test.mjs |
| S5 Zweite Session am Tag + CSV | beide Sessions exportierbar, stabile Identitäten, Satz-/RIR-Spalten | **bestanden** | S5, csvRows.test.mjs (#178) |
| S6 Summary nach dem Save | Sync-State (lokal vs. bestätigt), Rekorde relativ zur Historie, Offline ohne Schein-Rekorde | **bestanden** | S6, workoutSummary.test.mjs (#179) |
| S7 Datenmitnahme wiederholt | Import-Idempotenz: stabile Tour-Session-ID, duplicate-Erkennung | **bestanden** | S7, schema.test.mjs (#187) |

**Fixture-Fund beim Abnahmetest (gefixt):** Activity-only-Sessions (z. B. Radtour ohne Übungen) fehlten im CSV-Export komplett — `sessionToCsvRows` liefert jetzt eine ehrliche Zeile (Typ als Übung, Dauer/Distanz in der Notiz, Spaltensemantik nicht verbogen). Behebung in diesem PR, Test in benchmarkFlow S5 + csvRows.test.mjs.

## Offene Punkte (ehrlich)

1. **Geräte-/Browser-Abnahme der Bedienaktionen** (Abschlussdauer, Klicks, 320/430 px, Bildschirmtastatur): in dieser Agenten-Session **nicht durchgeführt** — kein Browser-Zugriff. Keine Zeitwerte erfunden. Nachholen: Preview-Deploy der gemergten PRs auf einem echten Gerät (Chrome/Android + iOS Safari), Szenario einmal durchklicken, Dauer notieren. Die Datenpfad-Seite ist bereits grün.
2. **CSV-Import-Vorschau** am Gerät (Import-Roundtrip über die UI): Datenpfad durch #160/#187 abgedeckt, UI-Fluss gehört zur Geräteabnahme.

## Datenschutz
Nur synthetische Fixture-Daten; keine Trainingsinhalte, UIDs oder Klientendaten verlassen das Repo; kein Analytics-Versand (PostHog ist noch nicht eingebaut, #183).

## Verknüpfte Umsetzungs-PRs
#175 (F07), #176 (F01a), #177 (F01b), #178 (CSV), #179 (F04), #180 (F09), #181 (F10), #184 (F03), #187 (F06b), #185 (Strava geparkt).
