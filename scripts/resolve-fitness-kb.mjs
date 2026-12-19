import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

// Bevorzugt einen KB-Checkout, dessen Vendor-Submodul (yuhonas) geklont ist: `apps/kb` ist
// ohne `submodule update --recursive` leer im vendor-Teil (CI, frische Worktrees) und würde
// sonst den vollständigen Checkout unter fitness/catalog/kb verdecken.
const YUHONAS = 'vendor/free-exercise-db/dist/exercises.json'

export function resolveFitnessKb(root) {
  const candidates = [
    process.env.FITNESS_KB_DIR,
    resolve(root, 'apps/kb'),
    resolve(root, 'fitness/catalog/kb'),
    resolve(root, '..', 'fitness'),
    resolve(root, '..', 'coach-dev/fitness/catalog/kb'),
  ].filter(Boolean)
  return (
    candidates.find((candidate) => existsSync(resolve(candidate, YUHONAS))) ??
    candidates.find((candidate) => existsSync(candidate)) ??
    null
  )
}
