# Plan-Quelle und Coach-Einbindung

- `~/plan-dev` besitzt Trainingsplan-/Programmeditor, Planlogik **und** die
  Produkt-Training-Apps unter `training/6pack/` (6Pack + Skills). Änderungen
  daran werden dort implementiert; Fitness pflegt keinen zweiten Editor und
  keine eingecheckte Training-/Plan-Kopie unter `src/views/`.
- Coach nutzt diesen Code über sein gepinntes Submodul `modules/plan` (inkl.
  `training/` nach Pin-Bump). Dort werden geprüfte Plan-Commits bewusst
  übernommen; Rollen und Klientenwahl bleiben Coach-Aufgaben. UI-Embedding von
  6Pack/Skills in Coach ist ein eigener Folgeschritt.
- Fitness bezieht Plan-dev als Git-Submodul unter `apps/plan`. In einem frischen
  Checkout lädt `git submodule update --init apps/plan` den gespeicherten Stand.
  Der Editor liegt unter `apps/plan/src/views/Plan`. Vite löst
  `@vos-plan/` zum Plan-Root auf. Lokale Nachbarn `../plan`, `../plan-app`
  und `../plan-dev` haben in dieser Reihenfolge Vorrang vor dem Submodul.
- Für ein Update aus Plan-dev bei sauberem Submodul
  `git submodule update --init --remote apps/plan` ausführen, mit
  `git diff --submodule=log -- apps/plan` prüfen und den Gitlink mit
  `git add apps/plan` in Fitness übernehmen. Änderungen am Editor gehören
  nach Plan-dev. Der Fitness-Live-Build lädt bei jedem Lauf Plan-master,
  der gespeicherte Gitlink ändert sich dabei nicht.
- Ein Coach-Pointer-Bump aktualisiert Fitness, die eigenständige Plan-Website
  und den VitalOS-Shell-Pointer nicht. Für Builds/Übernahmen immer den tatsächlich
  aufgelösten Plan-Checkout und dessen Commit prüfen.
- Klientenpläne bleiben unter `fitness/{uid}/macrocycles`, Workout-Vorlagen unter
  `routines` mit Übungs-Subcollections, Trainingslogs unter `workouts`. Entwurf,
  veröffentlichter Snapshot und absolvierte Trainings bleiben getrennt.

### Was Fitness wo zeigt

| Oberfläche | Komponente | Rolle |
|---|---|---|
| Session-Tab (Default) | Editor + SessionGate (`GateNextPlanCard`) | Bei Makrozyklus: Gate zuerst → Plan-Draft oder manuell. |
| Session-Tab (Opt-in) | `TodayPlan.jsx` Habit-Screen | Settings → **TodayPlan-Screen**; ersetzt „Heute“ bei Makrozyklus. |
| Inbox / Coach-Gespräch | `PlanDocument.jsx` aus plan-dev via `@vos-plan/` | Lesbares/druckbares Planblatt zu einer Nachricht mit Planbezug. |
| Solo-Plan-Site / Plan-Modus | `StrongApp.jsx` (`plan-main.jsx`) | Eigenständiger Plan-Editor auf vos-plan. |

Details: `plan-dev/docs/PLAN-COACH-INTEGRATION.md` und
`coach-dev/docs/COACH-PLAN-WORKFLOW.md`. Dieser Dokumentationsstand ändert keine
Fitness-Integration, Daten, Gitlinks oder Deployments.

## Planbezogenes Feedback (2026-11-01)

Die über den Mini-App-Resolver eingebundene PlanCard zeigt in Cloud-Modi den gemeinsamen PlanFeedback-Bereich aus Plan. Klient bestätigt explizit den Empfang und gibt Rückmeldung zur angezeigten freigegebenen Version; Coach antwortet am selben Plan. Es entsteht keine zusätzliche Fitness-Kopie. `planResponses/{uid}/plans/{id}/versions/vN` ist unabhängig von Katalog-Inbox und freiem Chat; die neuen zentralen Regeln müssen vor Veröffentlichung freigegeben sein. Bedienung, Daten und aktuelle Grenzen: `../plan-dev/docs/PLAN-FEEDBACK.md`. Noch kein Deployment.
