# „Mein Training" — Konzept für vos-training.web.app

Stand: 2026-12-09 (Vibe). Erst blind entworfen (Owner-Weisung: frisch denken, weg
vom Session-Tab-Schlammasel), danach an die bestehenden Org-Verträge angeglichen.
Design-Kit: `../public/design/README.md`.

## Leitgedanke

**Die App IST der Plan.** Ein Klient, ein Plan, ein Bildschirm im Fokus.
Daniel schreibt am Laptop den Trainingsplan (plan-dev-Editor → veröffentlichen →
zuweisen) → der Klient öffnet die App auf dem Handy und sieht genau diesen Plan.
Nichts sonst.

## Persona / Nutzungskontext

Krafttrainings-Klient:in, 40+, kein Fitness-App-Poweruser. Öffnet die App im
Studio zwischen den Sätzen: eine Hand, schweißige Finger, Kellerfunkloch.
Frage im Kopf: „Was ist heute dran?"

## Kernprinzipien

1. Ein Bildschirm pro Moment (Heute ODER Plan, nie beides)
2. Große Ziele (48 px Touch-Flächen, große Schrift, Floor 320 px)
3. Ruhig & premium statt bunt & laut (Teal = Aktion, Gold = „erledigt")
4. Offline-first (App-Shell-SW + Firestore-Persistenz)
5. Erster Kontakt ohne Reibung: Google-Anmeldung (wie Fitness-PWA), danach
   dauerhaft angemeldet — kein Login-Wiederholen, keine Passwörter
6. Deutsch, per Du, kein Motivations-Floskel-Ton — Coaching-Stimme von Daniel

## Jobs-Map (ein Job = ein Screen)

| Job (Worte des Klienten) | Screen | Eine Frage des Screens | Primäraktion |
|---|---|---|---|
| „Ich bin zum ersten Mal hier" | Willkommen | Wie komme ich an meinen Plan? | Mit Google anmelden |
| „Was ist heute dran?" | HEUTE | Welche Einheit ist dran, wie weit bin ich? | Übung antippen = erledigt |
| „Wie ist mein Plan insgesamt aufgebaut?" | PLAN | Wie sieht der ganze Plan aus? | (Lesen; Tage aufklappen) |
| „Einstellungen / Hilfe / Rückmeldung" | Blatt (⚙) | Wie bleibe ich verbunden? | Notiz an Daniel, Abmelden |

## Screens (v1)

**Willkommen:** Logo, „Willkommen", ein Satz Kontext, Google-Button, Hinweis
„Nur beim ersten Mal. Danach bleibst du angemeldet — auch offline."

**HEUTE (Herzstück):**
- Kopf: „Heute · Mi, 9. Dez" (bei ungetakteten Plänen: „Deine nächste Einheit")
- Titel der Einheit (routine.label, z. B. „Tag 2 — Beine & Core"), Chips (Planname,
  Übungsanzahl), Fortschrittsbalken „2/4 erledigt"
- Übungskarten: Name, Sätze („3 × 10 · 40 kg"), Daniels Tipp-Notiz; Antippen =
  erledigt (Gold-Häkchen + „erledigt"-Wort + Vibration; niemals nur Farbe)
- Alles abgehakt → ruhige Bestätigung „Erledigt — gut gemacht." + nächste Einheit
- Ruhetag: „Heute Pause." + „Nächste Einheit am Fr: Tag 3 — Zug & Schultern"
- Neue Plan-Version: Karte „Neu · Plan-Version 3" mit „Gelesen — bestätigen"
  (schreibt Empfangsbestätigung, s. Datenvertrag unten)

**PLAN:** Titel, Version/Woche/Trainingstage-Chips, „Hinweis von Daniel"
(description), je Trainingstag eine aufklappbare Karte (Wochentage, Übungen, Sätze).
Wie ein bedruckter Plan-Zettel — read-only.

**Blatt (⚙):** Konto, Install-Hilfe (iOS/Android erkannt), „Rückmeldung an
Daniel" (kurze Notiz an die aktuelle Version), Abmelden, Fußzeile.

**Zustände:** Laden, Offline-Banner („Änderungen werden später gespeichert"),
„Noch kein Plan für dich" (freundlich, kein Dead-End), Fehler mit Retry.

## Was bewusst NICHT drin ist (v1)

Session-Tabs, Katalog-Browsing, Video-Bibliothek, Historie/Statistiken/Graphen,
Ernährung, Push, Chat, Bezahlung, Streaks/Badges, Analytics, Frageböge. Die App
zeigt den Plan — die Fitness-PWA bleibt für alles andere.

## Datenvertrag (bestehende Collections, keine neuen)

| Zweck | Pfad | Regeln |
|---|---|---|
| Plan (veröffentlicht) | `fitness/{uid}/macrocycles/{planId}` — Klient liest `published` (Snapshot, unveränderlich; `routines[].label/weekdays/exercises[]`) | Owner liest; Coach schreibt |
| Übungen abhaken | `fitness/{uid}/macrocycles/{planId}/completions/{YYYY-MM-DD}` — `{routineId, date, doneExerciseIds[], completedAt}` | Owner frei (offen) |
| Gesehen (alt) | `fitness/{uid}/macrocycles/{planId}/receipts/v{n}` — `{planId, version, readAt}` | Shape aus Rules |
| Empfang bestätigt (V3) | `planResponses/{uid}/plans/{planId}/versions/v{n}` — `{readerUid, readAt}` (einmalig) | Rules plan-dev |
| Rückmeldung | `…/versions/v{n}/entries/{id}` — `{body ≤2000, senderUid, senderRole:'client', createdAt}` | unveränderlich |

Ein Tag = ein Completions-Doc (id = Datum): idempotent, offline-fähig und für
plan-dev zählbar (routineId/completedAt wie `completeRoutine`). Die
„nächste Einheit" folgt dem plan-dev-Modell: Wochentage, wenn der Plan sie hat,
sonst Rotation (`completions.length % routines.length`).

## Auth

Google (gleich wie Fitness-PWA, gleiche UIDs, `browserLocalPersistence`,
Popup mit Redirect-Fallback). Klienten-Accounts existieren bereits im
Onboarding-Prozess von Coach — die App zeigt bis zur ersten Zuweisung den
freundlichen Leerzustand. **V2-Idee (bewusst nicht v1):** Zugang per
Kurzcode über coach-api (Custom Token) — wäre noch reibungsloser, braucht
aber einen Coach-API-Endpunkt (separater Auftrag).

## Form & Hosting

- Statische Mini-App im fitness-dev-Repo (`client-plan/`), Build über
  `scripts/build-static-app.mjs` (Copy + esbuild-Bundle + SW/Manifest-Stempel),
  Deploy bestehende Pipeline (`deploy-miniapps.yml`, Hosting-Target `training`,
  Site `vos-training`, Projekt `fitness-aos`).
- **Pfad-Kontinuität:** App liegt unter `/` wie bisher — bestehende Lesezeichen
  und installierte PWAs (start_url `/`) landen direkt im neuen Onboarding.
  Gleicher SW-Dateiname, gleiche Icons → Home-Screens bleiben vertraut.
- Manifest-Name wird „Mein Training" (vorher „Fitness Centre") — das Icon bleibt.

## Offen / nächste Schritte

- V2: Zugang per Kurzcode (coach-api Custom Token), mehrere aktive Pläne,
  Mikrozyklus-/Deload-Anzeige, Wochenfortschritt-Übersicht.
- Coach-Seite bleibt plan-dev/coach-dev (Editor, Veröffentlichen, Zuweisen) —
  diese App konsumiert nur.
- Abnahme: `?demo` für den Review ohne Konto; live Deploy nur nach Freigabe.
