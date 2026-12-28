## App und Einstieg

**Fitness Centre (Vital-OS/fitness-dev)** – Klienten-PWA, Trainings-Journal und Analyse (nachträglich eintragen, kein Live-Tracker; `PRODUCT.md`, Abschnitt Product Purpose).

- Konfiguration: `.dashboard/inventory.yml` vorhanden. Quellwurzel `src/views`. Navigation: `src/constants/NavigationItems.js`, `src/App.jsx`, `src/views/Session/index.jsx`.
- Haupt-Tabs (`src/constants/NavigationItems.js:19-60`): Training (Heute, 6Pack, Skills, Plan, Logbuch), Review (Muskeln, Readiness, Protokoll), Lernen, dynamisch Anamnese oder Fokus (`:81-87`), Atlas, Radtouren, Setup. Zusätzlich gültige Route `inbox` (`:92-97`) ohne Menüeintrag.
- Rendering: `src/App.jsx:612-641` (Session, WeeklyReview, Learn, Touren, Exercises, Inbox, Anamnese, Fokus, Settings). Skills und 6Pack öffnen als Vollbild (`src/App.jsx:25`, `:577-580`).
- Solo-Mini-Apps entstehen aus derselben Quelle über `VITE_SOLO_TAB` (`src/constants/NavigationItems.js:64-72`, `vite.config.js:48-50`).
- Abgleich mit `PRODUCT.md`: bestätigte Funktionen (Session-Journal, Logbuch, Coverage, WeeklyReview, SessionGate, Atlas, Learn, Inbox, Settings, Solo-Builds) tauchen unten auf. Die Inventur widerspricht dem nicht. Plan-Editor gehört laut PRODUCT.md plan-dev, Fitness konsumiert ihn.
- Lücken: `./state/inventory.md` fehlt, also keine Vorgängerinventur. Die Stände der Audits sind nicht gegen die Laufzeit geprüft; ich habe nur statisch gelesen und nichts ausgeführt.

## Funktionen nach View

| Bereich | Einstieg / Nutzeraufgabe | Stand | Was fehlt | Beleg |
|---|---|---|---|---|
| Training → Heute (Session) | Menü Training → Heute. Workout eintragen oder nachtragen. Bei aktivem Makrozyklus wählt SessionGate zwischen Planübernahme und freiem Loggen. | benutzbar | Optionaler TodayPlan-Screen hängt an einer Einstellung. Echte Konto-/Geräteabnahme nicht belegt. Es gibt `PHASE1-4_TODO.md`. | `src/constants/NavigationItems.js:21`; `src/App.jsx:612`; `src/views/Session/index.jsx:31-73`; `src/views/Session/PHASE1_TODO.md` |
| Training → Plan | Plan- und Routinenansicht im Trainingseinstieg. | benutzbar, extern geliefert | Quelle liegt in plan-dev. `src/views/Plan` existiert lokal nicht und wird per Alias aufgelöst. Die Session-View importiert es trotzdem statisch (`../Plan/index.jsx`). Ob der Alias in jedem Build greift, habe ich nicht geprüft. | `src/constants/NavigationItems.js:24`; `src/views/Session/index.jsx:12,73`; `vite.config.js:37`; `PRODUCT.md` (Plan-Ownership) |
| Training → 6Pack / Skills | Vollbild-Ansicht. Abgeschlossenes Workout wird ins Tageslog übernommen. | benutzbar, extern geliefert | `src/views/Skills` existiert lokal nicht; `CoreSkills` kommt über Alias. `src/views/Session/AUDIT.md` (Stand 2026-10-30) beschreibt Weiterleitung an Standalone-Apps. Der Code in `App.jsx` rendert dagegen eingebettet. Der Audit ist veraltet. | `src/constants/NavigationItems.js:22-23`; `src/App.jsx:24-25,577-580`; `src/views/Session/AUDIT.md:6` |
| Training → Logbuch | Historie nach Kodex, Rekorden, Rhythmus, Chronik und Muskelbelastung auswerten. | benutzbar | Die fünf Linsen sind Modi einer Ansicht. Hash-Routing für Linse und Übung ist vorhanden, mit Tests. | `src/constants/NavigationItems.js:25`; `src/App.jsx:48,194-197`; `src/views/Logbuch/index.jsx`; `src/views/Logbuch/logbuchRoute.test.mjs` |
| Review (Bericht) | Monats-/Wochenverlauf, Belastung, Deload. | benutzbar | – | `src/constants/NavigationItems.js:33`; `src/App.jsx:608`; `src/views/WeeklyReview/index.jsx:23,31` |
| Review → Muskeln | Muskelabdeckung mit Body-Map. | benutzbar (nur als Review-Unteransicht) | Die View `Muscles` ist kein eigener Tab mehr. Sie wird von WeeklyReview eingebunden. | `src/views/WeeklyReview/index.jsx:18,21,112`; `src/constants/NavigationItems.js:34` |
| Review → Readiness / Protokoll | Trainingsbereitschaft und Protokoll (Pflichtaufgaben-Export laut PRODUCT.md). | benutzbar | Protokoll-Inhalt im Detail nicht geprüft. | `src/constants/NavigationItems.js:35-36`; `src/views/WeeklyReview/TrainingProtocol.jsx`; `src/views/WeeklyReview/ReviewReadiness.jsx` |
| Lernen (Übungen, Anatomie, Quiz, Stärke) | Nachschlagen von Übung zu Muskeln und Biomechanik, Body-Map 2D/3D, Quiz, 1RM-Matrix. | benutzbar | Import als `@learn/views/Learn/index.jsx`. Alias `@learn` zeigt auf lokales `src`, also dieselbe Quelle. `apps/learn` ist die Standalone-Shell. | `src/App.jsx:7,609`; `vite.config.js:38`; `src/views/Learn/index.jsx:1-12`; `apps/learn/PRODUCT.md` |
| Atlas | Gespiegelte Übungs-DBs durchsuchen, filtern, Details öffnen. | benutzbar | – | `src/constants/NavigationItems.js:49`; `src/App.jsx:611`; `src/views/Exercises/index.jsx` |
| Radtouren | Touren verwalten, Ziele, Statistik, GPX/TCX/FIT-Import mit Duplikaterkennung. | benutzbar | Strava-Import ist laut Audit geparkt (#185). | `src/constants/NavigationItems.js:58`; `src/App.jsx:610`; `src/views/Touren/index.jsx`; `src/views/Touren/TourImportPanel.jsx`; `src/views/Touren/AUDIT.md` (F06b) |
| Anamnese | Basisanamnese in zwei Stufen. | benutzbar | – | `src/constants/NavigationItems.js:85`; `src/App.jsx:638`; `src/views/Anamnese/index.jsx`; `src/views/Anamnese/Level1.jsx`, `Level2.jsx` |
| Fokus | Fokusarbeit mit Profilbezug, sobald `focusReady`. | benutzbar | Layer-Routing über `focusLayer`. | `src/constants/NavigationItems.js:83-84`; `src/App.jsx:639`; `src/views/Fokus/index.jsx` |
| Setup | Profil, Training, Darstellung, Update, Benachrichtigungen, erweitert. | benutzbar | Optionen je nach Host unterschiedlich. | `src/constants/NavigationItems.js:59`; `src/App.jsx:640`; `src/views/Settings/index.jsx` |
| Inbox / Coach-Konversation | Klient liest und beantwortet Coach-Nachrichten, mit Planbezug. Route `inbox`, Ungelesen-Zähler in der Sidebar. | benutzbar (mit Login) | Ohne Login nur Login-Schranke. Kein Eintrag in `baseItems`. `src/views/DISCONNECTED.md` (Punkt 1) beschreibt die Inbox noch als falsch konzipiert und widerspricht dem Audit vom 2026-11-01. | `src/constants/NavigationItems.js:92-97`; `src/App.jsx:14,246,612-626`; `src/views/Inbox/Inbox.jsx:4,12`; `src/views/Inbox/AUDIT.md:1` |
| Session-Gate (AppGate) | Startmenü im Modus `home`. | benutzbar | Nur im Navigationsmodus `home`. | `src/App.jsx:38,597-602`; `src/views/AppGate.jsx` |

## Nicht erreichbare oder unklare Views

| View | Befund | Stand | Beleg |
|---|---|---|---|
| `src/views/Coach/` (Coach-Konsole) | `App.jsx` rendert sie nicht und enthält keinen Coach-Tab. Eingebunden wird sie nur von `src/coach-main.jsx` (eigener Einstieg, `coach.html`, Build-Modus `coach`, Site `vos-coach`) mit UID-Gate. Das Audit nennt zusätzlich `#coach` und einen VitalOS-Sidebar-Button; beides habe ich in diesem Repo nicht gefunden. Laut `CLAUDE.md` läuft der Coach-Tab standalone aus coach-dev. Im Hauptbundle der Klienten-PWA ist sie also nicht erreichbar. | Gerüst im Hauptbundle; im Coach-Standalone-Build vermutlich benutzbar, nicht belegt. Offene Aufräumung laut `CLAUDE.md` (Coach-Tab-Gesamtaufräumung, „noch nicht begonnen“). | `src/coach-main.jsx:4,20,25,66`; `vite.config.js:92,187`; `src/views/Coach/AUDIT.md:3`; `src/views/Coach/index.jsx` |
| `src/views/Muscles/` als eigener Tab | Kein Menüeintrag, keine Route in `App.jsx`. Nur als Unteransicht von Review erreichbar. `DISCONNECTED.md` (Punkt 2) und das Muscles-Audit sind insofern veraltet: die View ist angeschlossen. | erreichbar über Review → Muskeln | `src/views/WeeklyReview/index.jsx:18,112`; `src/views/Muscles/AUDIT.md:4`; `src/views/DISCONNECTED.md` |
| `src/views/Coach/ClientPlan.jsx`, `Inbox.jsx` Verweise | `Inbox.jsx` und `ClientPlan.jsx` referenzieren Coach-Code. Welche Teile der Klienten-App davon erreichbar sind, habe ich nicht im Einzelnen verfolgt. | unklar | `src/views/Inbox/Inbox.jsx`; `src/views/Coach/ClientPlan.jsx` |
| Doku-Altlasten | `src/views/DISCONNECTED.md` nennt `getFavourites`/`toggleFavourite` (ExerciseSearchOverlay) und `Session/ExerciseItem.jsx`; ob diese noch bestehen, habe ich nicht geprüft. | unklar | `src/views/DISCONNECTED.md` |

## Änderungen seit letzter Inventur

Entfällt: `./state/inventory.md` existiert nicht (nur `dashboard.json`, `index.html`, `README.md`, `inventory.meta.json`). Das ist die erste Inventur ohne Textvorgänger.
