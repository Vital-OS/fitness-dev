# Fitness-App-Benchmark → umsetzbare Produkt-Roadmap

Stand: 04.12.2026. Epic: #157. Steuerung: [ELD-263](https://linear.app/eldanioo/issue/ELD-263).

## Problem und gewünschtes Ergebnis
Nachgetragene Workouts müssen schnell erfassbar, verlustfrei gespeichert, verständlich vergleichbar und vollständig exportierbar sein. Der Benchmark übersetzt Referenzfunktionen in überprüfbare Verbesserungen der bestehenden Fitness-App.

Dieser Draft liefert Spezifikation und Umsetzungspakete. Er behauptet keine ausgelieferten Features und keine bestandene mobile Abnahme.

## Referenzen und Evidenzgrenzen
- [Hevy Trainingsprotokoll](https://www.hevyapp.com/features/track-workouts/): Routinen, Satzvariablen, Vorwerte und Supersätze.
- [Strong](https://www.strong.app/): schlankes Trainingslog und Fortschrittsdarstellung.
- [Boostcamp Programmbibliothek](https://www.boostcamp.app/features/program-library): Programme nach Ziel, Erfahrung und Equipment auffindbar machen.
- [Fitbod My Plan](https://help.fitbod.me/hc/en-us/articles/34336407191191-My-Plan): Ziel, Ausstattung und Wochenrhythmus als Eingaben.

Referenzrecherche aus dem vorangegangenen Benchmark; keine erneute native App-Bedienprüfung in diesem PR. Keine quantitativen Produkt-Scores oder behaupteten Zeitgewinne. Konkrete Codebefunde und bestehende Akzeptanzkriterien siehe #157–#165. Vor Implementierung den aktuellen Stand erneut lesen.

## Bestehende Basis
- ExerciseCard und SetGridEditor besitzen Satzraster, NxM, Vorwertübernahme und Navigation.
- shared/previousExercise und progressTrend besitzen gemeinsame Identitäts-/Vergleichsregeln. Der Gewichtstrend ist kein vollständiger Leistungsindex.
- Logbuch besitzt bereits ExerciseCodex, Rekorde und Chronik; keine neue Statistikseite nötig.
- Offline-/Runtime-Drafts existieren; Speichervertrauen wird gezielt abgenommen statt Offline pauschal als fehlend zu deklarieren.
- Plan-/Programm-Editor gehört plan-dev, Coach betreut Klienten, Fitness besitzt Journal und Klientenanzeige, VitalOS Regeln und Shell.

## Produktgrenzen
Hevy Coach ist ausschließlich Produktbenchmark für Klientenübersicht, Programmverwaltung, Fortschritt und Kommunikation. Keine direkte Hevy-Nutzung, Migration oder Hevy-Integration. Issue #160 ist verworfen und kein Umsetzungspaket.

Session bleibt retrospektives Workout-Journal gemäß AGENTS.md. Live-Sätze, Resttimer-Pflicht und Social-Feed sind keine Anforderungen dieses Vorhabens. Supersatzmetadaten erst im Plan-/Satzvertrag klären; Session-Slots nicht als Supersatz-Engine ausgeben. Keine parallele Registry, Datenbank oder Editor-Kopie. Backend-Arbeit zum tatsächlichen Owner routen. Keine COROS-Recherche oder -Integration bis zu erneutem ausdrücklichem Bedarf.

## Umsetzungspakete

| Priorität | Issue | Paket | Abnahmefokus |
| --- | --- | --- | --- |
| P0 | #165 | Speichervertrauen | Queued, lokal und bestätigt auseinanderhalten; Offline/Reload/UID-Wechsel abnehmen. |
| P1 | #158 | Vollständiger Export | Zusatzsessions, Satzdetails, lokale Datumsbereiche, CSV-Escaping. |
| P1 | #159 | Vorwerte | Variable Sätze korrekt darstellen; Quelle und echte Übungsidentität erhalten. |
| P1 | #161 | Satztypen / RIR | Optionale tatsächliche Satzdaten, Ziel und Ist getrennt, Legacy-kompatibel. |
| P1 | Vital-OS/plan-dev#69 | Progressionsvertrag | Plan-Owner besitzt Vorgaben; keine zweite Progressionslogik im Client. |
| P1 | #170 | Mobile Eingabe | Satzraster, Fokus, Dezimalkomma und Tastatur anhand gleicher Aufgaben prüfen. |
| P1 | #171 | Übungssuche | Varianten und Quellen unterscheiden, IDs und Offline-Treffer bewahren. |
| P1 | #163 | Workout-Zusammenfassung | Optionaler Rückblick, korrekte einzelne Session und ehrlicher Speicherstatus. |
| P2 | #162 | Leistungsmetriken | Gewicht, Wiederholungen und e1RM-Schätzung differenzieren. |
| P2 | Vital-OS/plan-dev#70 | Session als Vorlage | Bestehende Bausteine und Plan-Editor verwenden. |
| P2 | #164 | Quellenabgleich | Bestehende FIT/GPX/TCX/Strava-Importe idempotent; keine neuen Provider. |
| P2 | #155 | Coach-Rückfluss | Freigegebene Programmversion und authentifizierte Session-Zuordnung abnehmen. |
| P2 | #172 | Benchmark-Abnahme | Reproduzierbare Nutzeraufgaben, Messung und Ergebnisprotokoll. |

## Reihenfolge und Abhängigkeiten
1. #165 und #158: Speicherintegrität und verlustfreie Mitnahme.
2. #159/#161 und plan-dev#69: gemeinsame Satz-/Vorwert-/Progressionsverträge; #170/#171 verbessern darauf die Eingabe und Auswahl.
3. #162/#163: bestehende Auswertungen und optionalen Rückblick verständlich verbinden.
4. #164 nach dem Herkunftsvertrag, ausschließlich bestehende Importpfade. COROS ist geparkt (Owner 04.12.2026), kein aktiver Auftrag.
5. plan-dev#70 und #155 verbinden Wiederverwendung und Betreuung ohne zweite Plan-SOT.
6. #172 liefert praktische Endabnahme; bereits früh gleiche Ausgangsaufgaben messen.

## Reproduzierbares Abnahmeszenario
Nur synthetische Daten: eine geplante Kraft-Einheit mit drei Übungen und variablen Sätzen übernehmen und nachtragen; zweite Session am selben Tag ergänzen; unterbrechen und wieder öffnen; exakte Einheit im Logbuch finden; alle Sätze exportieren. Offline-Reconnect, fehlende Vorwerte, unterschiedliche Übungs-IDs und Kontowechsel über bestehende Tests abdecken.

Ergebnisprotokoll pro Lauf: Commit, Runtime-Modus, Browser/Gerät, Aufgaben, Dauer/Bedienaktionen, erwartete/tatsächliche Session- und Satzanzahl, bestanden/offen/fehlgeschlagen und zugehöriger Fix-PR. Manuelle Schritte explizit markieren. Keine Trainingsinhalte, UIDs oder Klientendaten in Analytics.

## Liefer- und Reviewvertrag
Jedes Umsetzungspaket liefert einen kleinen reviewbaren Implementierungs-PR mit relevanten Tests und Nachweis. Statische Imports; untergeordnete AGENTS.md vor Codeänderungen lesen. Local und Firestore prüfen, wenn der Datenvertrag betroffen ist. Kein automatischer Shell-Pin oder Rules-Release. Dieser Dokumentations-PR schließt keine Implementierungsissues automatisch.

## Duplikatprüfung und Pflege
Am 04.12.2026 vorhandene Issues und offene PRs geprüft: #157 ist das vorhandene Epic; #155, #158–#165 sowie Plan/Coach-Verknüpfungen werden weiterverwendet. Neu sind nur #170–#172. Bestehende offene PRs #141/#152/#156/#166 haben andere Schwerpunkte. GitHub-Tasklisten bündeln die Pakete; native GitHub-Subissue-Relationen sind über den verfügbaren Connector nicht gesetzt. Linear ELD-263 bleibt der Steuerungsauftrag.
