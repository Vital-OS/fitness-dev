# Training unter Plan (vormals Fitness-Subtree)

Stand 2026-12-02. 6Pack und Core Skills wurden zuerst per `git subtree add` aus
6Pack `1613cea4` unter `training/6pack/` in Fitness übernommen und danach
**path-scoped** nach `plan-dev/training/6pack/` verschoben.

- SOT: `plan-dev/training/6pack/` (Skills darunter). Keine zweite Kopie in Fitness.
- Fitness löst die Quelle über den Plan-Nachbar (`plan-app`/`plan-dev`) auf
  (`scripts/resolve-training-sixpack.mjs`, `vite-miniapp-submodules.mjs`).
- Builds weiterhin aufrufbar: `pnpm run build:6pack`, `build:skills`,
  `test:core-apps` (lesen Plan-Nachbar).
- Deploys: `plan-dev` Workflows `deploy-sixpack.yml` / `deploy-core-skills.yml`.
  Die früheren Fitness-Workflows liegen unter `.github/workflows.disabled/`.
- Coach erbt den Tree über den Pin `modules/plan` (kein Auto-Bump).
- Altrepos `6pack-dev` / `skills-dev` bleiben Legacy; nicht weiter pflegen.

Siehe auch `plan-dev/docs/TRAINING-UNDER-PLAN.md`.
