# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Daniel (Owner)** — Hauptnutzer und Athlet: trägt Kraft- und Ausdauer-Einheiten nachträglich ins Journal ein und analysiert Coverage und Verlauf.
- **Daniels Coaching-Klienten** — heute live mit eigenem Cloud-Konto (Firebase Auth) in der App: übernehmen Pläne, lesen Coach-Nachrichten, antworten mit Planbezug über die Inbox (Owner-Entscheid 2026-12-05: „Ich + Klienten live").

## Product Purpose

Fitness Centre ist das Trainings-Journal- und Analysesystem des VitalOS-Ökosystems — kein Live-Tracker. Der Hauptjob heute (Owner-Entscheid 2026-12-05): nachträgliches, ehrliches Journal (Garderobe/abends) und Analyse (Muscle-Coverage, WeeklyReview, Logbuch). Die Ausbildungs-Vision „Training als angewandte Anatomie — ein System, das dich lehrt, was du tust" (Diplom Präventiver Vitaltrainer) bleibt der Rahmen: jedes Feature kann lehren, aber der Alltagserfolg misst sich am Journal.

## Positioning

Fitness verbindet als einziges System Daniels reale Trainingsdaten, die kuratierte YAML-KB (Übungen, Anatomie-Teaching), Plan-Erstellung/-Übernahme und die Coach-Klienten-Kommunikation in einem Ökosystem — bei vollem Datenbesitz (lokal `~/.aos/fitness` oder eigenes Firebase). Ein generischer Workout-Tracker oder eine reine Coach-SaaS könnte einzelne Bausteine kopieren, nicht die gekoppelte Kette Log → Coverage → Anatomie → Plan → Klient. Architekturell ist Fitness die **User-Shell um plan-dev**: der Plan-Editor gehört Plan (Nachbar-Owner), Fitness konsumiert ihn (Owner-Modell 2026-12-05).

## Operating Context

- **Session-Produktvertrag (Owner 2026-11-10):** nachträgliches Eintragen, kein Live-Gym-Logger. SessionGate-Verzweigung (Plan übernehmen / manuell loggen) bei aktivem Makrozyklus; optionaler TodayPlan-Screen über Settings.
- **Ökosystem-Rollen:** dieses Repo ist die Klienten-PWA. KB-Daten-SOT: `~/dev/fitness` (YAML); Python/API: `~/dev/coach-dev` (:9150); Plan-Editor: `plan-dev` (geteilter Code); Node-Backend: `~/dev/backend`. Hier wird kein Coach-/Catalog-Python gepflegt.
- **Zwei getrennte Deployments:** Firebase-Hosting (`fitness-vos`, client) via CI auf master-Push; lokales Produkt via `deploy.sh` (staging/prod, `/opt/fitness`, Daten in `~/.aos/fitness`). TWA-APK als Android-Wrapper derselben Web-App.
- **Mini-App-Familie:** Solo-PWAs (Training/Logbuch/Review/Atlas/Touren) bauen aus derselben Quelle (`VITE_SOLO_TAB`); Learn/Plan/6Pack/Skills haben eigene Sites. Strategisch ist die Mono-App das Herz, die Mini-Apps sind Auszüge (Owner-Entscheid 2026-12-05).
- **Schichtenmodell (Owner 2026-12-05):** journal-dev und vitalos/shell bilden die gemeinsame Grundlage aller User-Apps („smartes Logging"); Fitness ist darauf die **tägliche Fitness-Notiz als Logger/Tracker** — wie Fuel die Ernährungs-Notiz und Relax die Relax-Notiz. coach-dev ist Daniels Backdoor-Shell: täglicher Zugang zu allen User-Daten und Bedienung der C-Suites.
- **Klienten-Kommunikation:** Inbox/Coach-Konversation fest an die Firebase-Auth-UID gebunden; neue Regeln brauchen vor Veröffentlichung die VitalOS-Owner-Freigabe; keine offenen Fallback-Regeln, keine zweite Klienten-Registry.
- **Ausbildungs-Rahmen:** Pflichtaufgaben-Exporte (CSV), Anatomie-Teaching-Layer, 12 Trainingsprinzipien (Grosser/Weineck/Gottlob) als Fundament der Übungs- und Planlogik.
- Deutschsprachige UI.

## Capabilities and Constraints

Bestätigte Funktion: Session-Journal (Kraft/Ausdauer, Multi-Session pro Tag, freie Slots, Autosave), Logbuch/Chronik, Muscle-Coverage mit Body-Map, WeeklyReview, Plan-Übernahme (SessionGate), Atlas/Übungssuche mit Quellen (wger/yuhonas/coach), Learn-Tab, Inbox/Coach-Konversation, Exporte (u. a. Pflichtaufgaben-CSV), Settings, Solo-Mini-App-Builds aus derselben Quelle.

Dauerhafte Constraints:

- **Keine dynamischen Imports** (Owner-Regel, repo-weit): statische Imports; Bundle-Größe ist nachrangig; Rolldown auf Vite-kompatibles 1.2.x gepinnt; Preload-Marker-Guard (`fix-vite-preload-markers`) bleibt.
- **Plan-Ownership:** Plan ist die Quelle für Trainingsplan-/Programmeditor und Planlogik; Coach nutzt eigenen Pin unter `coach-dev/modules/plan` — daraus folgt kein automatisches Fitness-Update.
- **6Pack und Core Skills** werden in diesem Repo unter `training/6pack/` gepflegt; Plan bleibt Nachbar-Checkout; keine zweite Trainingscode-Kopie.
- **Session-Vertrag einhalten:** keine Live-Satz-/Stoppuhr-Pflicht-Features bauen.
- **Coach-Kommunikation-Regeln** (keine offenen Fallbacks, keine Testnachrichten, keine zweite Registry).
- **Release-Weg:** Branch → PR gegen `master` → Org-Bot bei grünen Checks → CI Live-Deploy; Shell-Pin (`vos-release`) ist ein separater Schritt.
- **View-Doc-Pflicht** (`src/views/AGENTS.md`): ARCHITECTURE.md/AUDIT.md je View im selben Zug bei strukturellen Änderungen.

## Brand Commitments

- Name **Fitness Centre**; Akzentfarbe `#e8a020`; deutschsprachige UI.
- Fitness definiert die `fit-*`-Token-Familie und Themes — die Mini-Apps (Learn, Training, Atlas, …) erben daraus, kein Token-Drift.

## Evidence on Hand

- Reale Trainingsdaten: Sessions/Logs im System; `docs/MUSCLE_COVERAGE_REPORT.md` als Coverage-Auswertung.
- Kuratierte YAML-KB in `~/dev/fitness` (Übungen, Muskeln, Anatomie-Teaching, Regeln); App-Defaults via wger/yuhonas-Pins.
- Pflichtaufgaben-CSV-Exporte für die Diplom-Ausbildung (40 Einheiten-Protokoll).
- Installations-Audits der Learn-PWA (`docs/APP-INSTALLATION-AUDIT.md`).
- Keine Testimonials, Nutzerzahlen oder Benchmarks — nicht erfinden.

## Product Principles

1. **Journal zuerst, ehrlich.** Der Alltagserfolg ist das vollständig nachgetragene Journal; Analyse und Lernen bauen darauf auf.
2. **Lehren durchs eigene Training.** Die Ausbildungs-Vision bleibt „Training als angewandte Anatomie" — ohne den Journal-Alltag zu stören.
3. **Eine Quelle, viele Türen.** Die Mono-App ist das Herz; Mini-Apps sind Auszüge derselben Quelle und bleiben mit ihr identisch.
4. **Datenbesitz und Ehrlichkeit.** Volle Datenkontrolle (lokal/Firebase), keine Fake-Daten, keine offenen Fallbacks — erst recht bei Klienten-Kommunikation.
5. **Stabilität vor Optimierung.** Statische Imports, eine React-Runtime, etablierter Release-Weg — funktionierendes Live geht vor Bundle-Größe.
