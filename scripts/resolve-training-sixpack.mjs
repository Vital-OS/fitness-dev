// Meta kann 6Pack als direktes sibling src/apps/6pack auflösen. Die übrigen
// Nested-/Plan-/Legacy-Pfade bleiben für standalone Fitness-Checkouts Fallback.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

export function resolveTrainingSixpack(root) {
  const direct = resolve(root, '..', '6pack')
  if (existsSync(resolve(direct, 'catalogContent.mjs'))) return direct
  const own = resolve(root, 'training/6pack')
  if (existsSync(resolve(own, 'catalogContent.mjs'))) return own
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
