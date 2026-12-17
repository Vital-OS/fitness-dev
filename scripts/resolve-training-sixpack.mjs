// Training-SOT liegt unter plan-dev/training/6pack (Owner 2026-12-02).
// Fitness und ältere Hosts lösen denselben Pfad über den Plan-Nachbar auf.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

export function resolveTrainingSixpack(root) {
  for (const name of ['plan', 'plan-app', 'plan-dev']) {
    const underPlan = resolve(root, '..', name, 'training/6pack')
    if (existsSync(underPlan)) return underPlan
  }
  const pinnedPlan = resolve(root, 'apps/plan/training/6pack')
  if (existsSync(pinnedPlan)) return pinnedPlan
  const local = resolve(root, 'training/6pack')
  if (existsSync(local)) return local
  for (const name of ['6pack-app', '6pack-dev']) {
    const legacy = resolve(root, '..', name)
    if (existsSync(legacy)) return legacy
  }
  return null
}
