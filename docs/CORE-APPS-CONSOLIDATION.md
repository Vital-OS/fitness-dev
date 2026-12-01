# 6Pack und Core Skills aus einer Fitness-Quelle

Stand 2026-12-01. Die vollständige gemeinsame Quelle wurde mitsamt Git-Historie
mit `git subtree add` aus 6Pack `1613cea4` unter `training/6pack/` übernommen.
Das ist ein normaler Ordner dieses Repos, kein neuer Gitlink und kein neuer Clone.

- Entwicklung: dieses Repo, `master`. Coach ist fachlich der Workspace darüber.
- 6Pack: `pnpm run build:6pack`, Output `training/6pack/dist/`.
- Skills: `pnpm run build:skills`, Output `training/6pack/dist-skills/`.
- Fitness baut dieselben Dateien direkt ein; Vite/Tailwind/Generatoren bevorzugen
  die lokale Quelle. Der Nachbar-Fallback bleibt nur für ältere Host-Integrationen.
- `pnpm run test:core-apps` prüft die tatsächliche übernommene Quelle inklusive
  Offline-Cache, Upload-/Schnittvertrag und Skills-Runner/Designs.
- Drei unabhängige Hosting-Workflows, dieselben bestehenden Sites und Datenpfade.
  Die Trainings-Workflows laufen bei Änderungen unter `training/6pack/`; ein
  gemeinsamer Source-Commit ist kein zwingender gemeinsamer App-Release.
- `training/6pack` behält seine eigenständige Paket-/Build-Grenze. CI installiert
  seine Dependencies separat. Lokale Dependency-Symlinks sind nicht getrackt.

Die alten Skills-Deploys sind nach erfolgreichem neuen Preview/Live-Deploy aus
6Pack deaktiviert. Die Trainings-Deploys **aus Fitness** sind grün; die alten 6Pack-Hosting-Workflows
sind ebenfalls deaktiviert. Altrepos/Checkouts mit fremden
Portal-/Kalenderänderungen nicht löschen oder still in diesen Commit aufnehmen.
Native/Calendar-Deploys sind eigene Freigaben; dieser Umzug deployt keine Functions.

Fitness ist fachlich Teil des Coach-Workspace; die Quellenkarte steht in
`coach-dev/coach-workspace.json`. Ein weiterer physischer Repo-Umzug wurde nicht vorgenommen.
Vercel ist für Dev/Previews vorgesehen, Firebase bleibt Stable-Prod. Ein Wechsel
der Hosting-Umgebung allein trennt keine Daten: Test-Backend explizit konfigurieren.

Vercel-Testprojekte: `vos-fitness-preview`, `vos-sixpack-preview`, `vos-skills-preview`
unter Team `vitalos1`, mit bestehender Firebase-Anbindung und aktivem Zugriffsschutz.
