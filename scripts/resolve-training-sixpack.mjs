// 6Pack ist ein direktes Submodul von fitness-dev (training/6pack -> Vital-OS/6pack-dev, master).
// Plan-Nachbarn und Legacy-Checkouts sind nur noch Fallback, falls das Submodul nicht ausgecheckt ist.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

export function resolveTrainingSixpack(root) {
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
