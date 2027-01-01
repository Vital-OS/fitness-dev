## Zusammenführung seit 2026-11-06

## Gemeinsames Frontend von Fitness, Plan und Coach

- Bei jeder Quellcodeänderung die betroffenen Aufrufer und ähnliche Implementierungen
  in den drei Projekten prüfen. Im berührten Bereich schrittweise Duplikate abbauen.
  Gleiche Dateinamen allein belegen keine Austauschbarkeit.
- Fitness-dev pflegt gemeinsame Fitness-UI wie ExerciseSearchInput, Anatomie und
  Trainingsprotokoll. Plan-dev pflegt Editor und Planlogik. Coach-dev verantwortet
  Klientenauswahl, Rechte und Zuweisung. App-spezifische Daten und Aktionen über
  Props oder Adapter anbinden. Keine gegenseitigen Importzyklen einführen.
- Gemeinsamen Code an der Quelle ändern und Importpfad, Schnittstelle und Beispiel
  dort dokumentieren. Tatsächliche Alias-Auflösung prüfen. Erst die Quelle testen
  und veröffentlichen, dann betroffene Verbraucher gezielt aktualisieren und testen.
  Keine ganzen Quellbäume kopieren. Im Abschlussbericht die Wiederverwendung oder
  den Grund für getrennte Implementierungen nennen.
- Geprüfte Änderungen mit origin/master abgleichen und direkt auf master pushen.
  Keine neuen PRs anlegen, keine Force-Pushes. Anschließend CI prüfen.

**Simplicity (Owner 2026-11-11):** So simpel wie möglich. Ausnahme nur `vitalos/prod`. CI-Spine seit 30.11.2026: Check und Deploy bei Push auf `master`. `automerge-pr` und `automerge` liegen unter `.github/workflows.disabled/`.

**Klienten-Gespräch → Workspace (Owner 2026-12-08):** Spricht Daniel über einen
konkreten Klienten → Substanz in `~/.local/Klienten/<slug>/`, **nicht nur**
`KLIENT.md` (auch `ANAMNESE.md`, `NOTES-*`/`STRATEGIE-*`, Maps, `client.json`/
`client.env` je Thema). Coach-Muster → `~/.local/Klienten/COACH.md`. SOT:
`~/.local/Klienten/AGENTS.md` / `~/AGENTS.md` §5. Nicht nur Chat.

Learn gehört jetzt zu diesem Repo (`apps/learn`). Node-Backend-Entwicklung gehört ausschließlich nach `~/dev/backend/`. Siehe `docs/CONSOLIDATION.md`; alte Backend-/Release-Stände werden nicht mehr fachlich erweitert.

# Fitness Dev

## Frontend bei jeder Quellcodeänderung schrittweise wiederverwendbar machen

1. Vor dem Edit die betroffene Funktion, ihre Aufrufer und ähnliche Lösungen suchen.
   Im [Frontend-Verzeichnis](src/components/README.md) und in den bestehenden
   Komponenten, Hooks und Hilfsfunktionen nachsehen. Passendes direkt verwenden.
2. Im berührten Code bei jeder Änderung einen sinnvollen Schritt umsetzen.
   Duplikate zusammenführen, eine Abhängigkeit lösen oder eine bestehende
   Schnittstelle verständlicher machen. Ist der Code bereits gut getrennt,
   die Grenze erhalten. Keine fachfremden Umbauten oder spekulativen Abstraktionen.
3. UI erhält Werte und Callbacks über Props. Datenzugriff, Navigation und
   Analytics bleiben beim Aufrufer oder im zuständigen Hook. Gemeinsame UI
   unter src/components, Hooks unter src/hooks und reine Logik unter src/lib
   fachlich benennen. Bestehende Modulgrenzen und statische Imports beachten.
4. Neue oder geänderte gemeinsame Bausteine im Verzeichnis mit Importpfad,
   kurzem Beispiel, Abhängigkeiten und echten Einsatzorten dokumentieren.
   Betroffene Aufrufer prüfen. Im Abschlussbericht kurz festhalten, was wiederverwendet
   oder verbessert wurde und wie es geprüft wurde. Falls kein sinnvoller
   Schritt möglich war, den Grund nennen.

## Dokumentationsvertrag

- Jede Verhaltensänderung, Erweiterung, Architektur-, Datenvertrags- oder
  Releaseänderung wird im selben Commit in der zuständigen Doku beschrieben.
- Einstieg und Ownership-Karte:
  [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
- Firebase-Client und Hosting:
  [`docs/FIREBASE.md`](docs/FIREBASE.md); Firestore-Daten und Rules:
  [`docs/FIRESTORE.md`](docs/FIRESTORE.md).
- Fitness-Cloud-Functions gehören in
  [Vital-OS/fitness-functions](https://github.com/Vital-OS/fitness-functions),
  nicht in `fitness-dev/functions/`. Dort liegen
  [`Architektur`](https://github.com/Vital-OS/fitness-functions/blob/master/docs/ARCHITECTURE.md),
  [`Firebase`](https://github.com/Vital-OS/fitness-functions/blob/master/docs/FIREBASE.md)
  und [`Cloud Functions`](https://github.com/Vital-OS/fitness-functions/blob/master/docs/CLOUD-FUNCTIONS.md).
- Release, Shell-Pin und Integrationsgrenzen stehen in
  [`docs/DEPLOY.md`](docs/DEPLOY.md),
  [`docs/6pack-integration.md`](docs/6pack-integration.md) und
  [`docs/BACKEND-MOVED.md`](docs/BACKEND-MOVED.md). Dort statt in diesem AGENT
  ausführliche Zustandsberichte pflegen.

## Repo- und Branch-Rollen

- Änderungen nach lokalen Prüfungen direkt auf `master` pushen. Keine PRs erstellen. Vorher mit `origin/master` abgleichen, fremde Änderungen erhalten und niemals force-pushen.
- `vitalos` ist Legacy und kein Pin-Ziel.
- In `~/vitalos` liegt dasselbe Repo als Submodul `fitness-app`; dessen Gitlink pinnt den Fitness-Commit, den die VitalOS-Shell verwendet.
- Ein Push auf `master` aktualisiert den `fitness-app`-Gitlink in `~/vitalos` nicht selbst. Für einen neuen Shell-Quellstand muss dieser Pointer separat aktualisiert werden.

## Keine Dynamic Imports (Owner-Regel)

- **`React.lazy()` und `import()` zur Laufzeit sind in diesem Repo verboten** für Views, Sheets, Plan und schwere Libs (three, Bulk-Daten). Agenten dürfen sie nicht „zur Bundle-Optimierung“ wiedereinbauen — Live bricht daran regelmäßig (Vite-Preload/`__VITE_PRELOAD__`-Marker, Rolldown-Skew).
- Immer **statische** `import … from '…'`. Bundle-Größe ist nachrangig gegenüber einem funktionierenden Plan-/Tab-Load.
- Ausnahme nur mit expliziter Owner-Freigabe. `rolldown` bleibt auf Vite-kompatiblem `1.2.x` gepinnt (`pnpm-workspace.yaml`); nicht auf 1.3+ heben ohne Vite-Fix für gehashte Preload-Marker.

## Session-Produktvertrag

- Der Session-Tab ist ein **nachträgliches** Workout-Journal (Garderobe/abends), **kein** Live-Gym-Logger. Agenten dürfen keine Features darauf bauen, die Live-Sätze, Stoppuhr-Pflicht oder Habit-Abhaken ohne Log voraussetzen. Details: `src/views/Session/ARCHITECTURE.md`, `src/views/Session/AUDIT.md`.
- Bei aktivem Makrozyklus: SessionGate zuerst (Plan übernehmen / manuell). Optional Habit-Screen über Settings → TodayPlan-Screen. Siehe `docs/PLAN-OWNERSHIP.md`.

## Mini-App-Integration

- `vos-training` (`~/.local/dev/vos-training`, `vos-training.web.app`) ist die
  einfache Klienten-App für den Einstieg und neue Klienten. Sie baut auf
  Fitness und Plan auf, konsumiert den in Plan veröffentlichten Trainingsplan
  und bleibt eine eigene Oberfläche; nicht mit dem Fitness-Session-Tab
  verwechseln oder dort hineinverlagern.
- Plan ist die Quelle für Trainingsplan-/Programmeditor, Planlogik **und** die
  Produkt-Training-Apps (`training/6pack/`: 6Pack + Skills). Coach pinnt Plan unter
  `modules/plan`; daraus folgt kein automatisches Fitness-Update.
- Fitness löst Plan/Training zuerst über die lokalen Nachbar-Checkouts auf
  (`vite-miniapp-submodules.mjs` / `scripts/resolve-training-sixpack.mjs`). Für
  frische Checkouts und CI liegen Plan und KB zusätzlich als Gitlinks unter
  `apps/plan` und `apps/kb`; `training/6pack` bleibt der verschachtelte Plan-Gitlink.
  CI aktualisiert Plan und 6Pack auf `master`, die KB auf `main`.
- Wrapper-Builds: `pnpm run build:6pack`, `build:skills`, `test:core-apps` (lesen
  `plan-*/training/6pack`). Standalone-Deploys laufen in **plan-dev**.
- Veröffentlichungen: `deploy-master.yml` für Fitness; 6Pack/Skills/Calendar in
  plan-dev. Details: `docs/CORE-APPS-CONSOLIDATION.md`, `docs/PLAN-OWNERSHIP.md`.
- Vor Builds den tatsächlich aufgelösten Plan-Checkout samt Commit prüfen.
  Lokale Geschwister bleiben die Entwicklungsquelle; die Gitlinks liefern den
  reproduzierbaren Fallback für CI und neue Checkouts.

## Fitness-Release

- Prod-Weg: Direkt auf `master` pushen. CI übernimmt den Live-Deploy.
- **Deploy-Doku:** `docs/DEPLOY.md` (Lockfile, Standalone-Zielbild, Shell-Kopplung, Fehlerbild→Ursache). Der dort beschriebene Promote `dev` → `master` gilt seit 30.11.2026 nicht mehr; maßgeblich ist dieser Abschnitt.
- **Shell-Pin** bleibt ein eigener Schritt: `vos-release` pinnt `origin/master` und bumpt den Meta-Pointer. `fitness-ship` / `vos-ship` (alter Lauf `dev` → `master` → `vitalos`) startet dieses Repo nicht mehr; `scripts/ship-after-push.sh` liegt unter `scripts/disabled/`. `--yes` nur nach ausdrücklicher Freigabe, falls der Shell-Pin von Hand läuft.
- **Lockfile (Stand 2026-11-01):** `Live Deploy (Fitness master)` baut seit der Umschaltung **standalone**: eigener `pnpm-lock.yaml` plus die `master`-Checkouts der Nachbarn (`plan-dev`, `6pack-dev`, `skills-dev`, `learn-dev`, `relax-dev`), kein Meta-Repo. Der frühere Stolperstein (erster Live-Deploy rot mit `ERR_PNPM_OUTDATED_LOCKFILE` gegen den Root-Lockfile von `~/vitalos`) entfällt für Fitness. Voraussetzung: jedes Nachbar-Repo ist auf `master` mit `pnpm install --frozen-lockfile` standalone installierbar. Der Root-Lockfile von `~/vitalos` bleibt Sache der Shell: `vos-release`/`vos-ship` ziehen ihn bei Dependency-Änderungen nach, Lockfile und Pointer müssen in **einem** Push raus (`deploy-shell.yml` läuft bei jedem Push auf `vitalos master` außer reiner Doku mit `--frozen-lockfile` gegen die gepinnten Submodule). Test einer Workflow-Änderung ohne Deploy: Branch `ci-test/<name>` pushen. Details: `docs/DEPLOY.md`.
- **Erledigt (2026-11-01):** `@vos/cross-app-aliases` ist aus `fitness-dev` entfernt (nur `@relax`/`@learn` gebraucht, Auflösung über `siblingDir()`); damit kippt der pfadabhängige `link:` im Lockfile nicht mehr zwischen `~/dev/fitness-dev` und `~/vitalos/fitness-app`. Zusätzlich toleriert `vos-release` im `-app`-Worktree eine reine `link:`-Umschreibung in `pnpm-lock.yaml` (Option A, nur wenn ausschließlich `link:`-Zeilen geändert sind).

<!-- release-weg:start -->
## Release-Weg und Branches (Fitness)

**Lokal prüfen → direkt auf `master` pushen → CI prüfen**

| Branch | Rolle | Lokal |
|---|---|---|
| `master` | Einziger Hauptbranch. Check auf jedem PR dagegen und auf jedem Push. Live-Deploy nur per CI (`Live Deploy (Fitness master)`, Hosting-Target `client`) | Default |
| `dev` | Entfällt. Nicht neu anlegen, nicht löschen. In diesem Repo fehlt er | — |
| `vitalos` | Legacy, kein Pin-Ziel | nicht für Shell nutzen |

- Kein Promote `dev` → `master`. `automerge.yml` und `automerge-pr.yml` liegen unter `.github/workflows.disabled/`.
- Auch für Hotfixes direkt pushen. Falls Branch-Schutz den Push blockiert, Blockade melden und keinen PR anlegen.
- Shell: `vos-release` pinnt `origin/master` (detached im `*-app`) und bumpt den Meta-Pointer → `deploy-shell.yml`. Ein Push auf `master` pinnt die Shell nicht selbst. Vorher `vos-overview`.
- `.gitmodules` im Meta-Repo: `branch = master`. Kein Auto-Vorspulen eines App-Branches `vitalos` mehr.
- Parallel-Branches/Worktrees nur mit Owner-Ausnahme.
- Default-Branch des Repos ist `master`; die Workflows auf `master` bestimmen das Live-Verhalten.
<!-- release-weg:end -->

## Coach ↔ Klienten-Kommunikation (2026-11-01)

Details: [docs/COACH-COMMUNICATION.md](docs/COACH-COMMUNICATION.md). Fitness besitzt
die Klienten-Inbox und bindet deren Gesprächspfad an die tatsächliche Firebase-
Auth-UID. Coach besitzt seine Klientenauswahl; VitalOS besitzt die Regeln.
`coachConversations` nicht mit Katalog-Inbox/Enrichment oder Session-Kommentaren
vermischen. Neue Rules müssen vor App-Veröffentlichung im VitalOS-Owner freigegeben
sein. Keine offenen Fallback-Regeln, automatische realen Testnachrichten oder
zweite Klienten-Registry. Aktuelle Limits/Release-Nachweise im gemeinsamen Runbook.

## Org-Taskwarrior (global) — gilt fuer alle Agenten der VitalOS-Org

Verbindlich fuer alle Agenten (Vibe, Claude, Codex, Gemini) in Org-Kontexten
(Owner-Weisung 2026-11-07):

1. EINE globale Org-Task-DB — KEINE eigenen Rollen- oder Repo-DBs mehr:
   `TASKRC=~/.local/state/vitalos-org/taskrc` (DB liegt daneben in `task/`).
   Alte Repo-DBs sind archiviert unter `~/.local/state/vitalos-org/archive-repodb/`.
2. Daniels private Taskwarrior-DB (`~/.task`, u. a. Hotlist `+hot`) bleibt
   TABU fuer Schreibzugriffe — nur lesend (CEO-Runde: Task `status:pending +hot`).
3. Rolle = Tag: Jeder Agent taggt seine eigenen Aufgaben mit seiner Rolle:
   `+ceo`, `+cto`, `+al`, `+pm`, `+alpha`, `+betta` …
4. Abteilung/Repo = project: `project:fitness-dev`, `project:journal-dev`,
   `project:vitalos-prod`, `project:dotfiles`, `project:aos` …
5. Prio-Encoder (in der Org-taskrc verankert):
   - `+hit` und `+br` sind EIN Tier (Hits = Big Rocks, Koeffizient 8.0) —
     hoechste Dringlichkeit, `+hit` = `+br`.
   - `+lr` 2.0 (Little Rocks).
   - `+hot` 1.0 — NUR Potential/Sichtbarkeit, wird NIE automatisch ausgefuehrt;
     ob ein Potential jetzt anfaellt, entscheidet der Door War (Sonntagsrunde).
   - `+s` -1.0 (Sand, Zeitverschwendungsroutine).
   - `+go` ist KEINE Prioritaet und bewirkt nichts — Freigaben laufen ueber
     die Rollen (CTO-Freigabeprozess), nicht ueber Urgency.
6. Aufgaben IMMER per UUID anfassen (`task <uuid> modify|done|info`), NIE per
   ID — IDs renummerieren sich nach jedem `done` (Fehltreffer-Gefahr).
7. Guard: orgsh und die Runner verweigern den Lauf, wenn die Org-taskrc fehlt —
   kein stiller Rueckfall auf die Privat-DB.
8. Uebersicht/Rang: `TASKRC=~/.local/state/vitalos-org/taskrc \
   ~/.org/venv/bin/python ~/aos/bin/aos door plan quadrants --json`
   (Eisenhower-Sicht Q1–Q4).

## Python-`fitness.*` (Stand 2026-11-09)

SOT: `~/dev/coach-dev/fitness` — dieses Repo hält **keine** Kopie mehr (war ~identisch, 174/176). `deploy.sh` synct aus Coach. Sessions-Backend: `~/dev/coach-dev/backend`. anatomy-kb Symlink → coach-dev.

## Commit-Nachrichten für das VOS-Changelog

- Formuliere den Titel so, dass Nutzer die sichtbare Änderung ohne Commit-Diff verstehen. Nenne die betroffene Ansicht oder Aktion und das konkrete Ergebnis, etwa `fix(workout): Trainingsentwurf nach Reload wiederherstellen`.
- Verwende `feat` für neue Funktionen und `fix` für Fehlerkorrekturen. Kennzeichne reine Technik- oder Doku-Änderungen entsprechend, damit sie aus dem Changelog herausgefiltert werden können.
- Prüfe bei einem Squash den endgültigen Commit-Titel auf `master`. Der Changelog übernimmt die Titel der dort veröffentlichten Änderungen.
