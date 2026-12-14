import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

export function resolveFitnessKb(root) {
  const candidates = [
    process.env.FITNESS_KB_DIR,
    resolve(root, 'fitness/catalog/kb'),
    resolve(root, 'apps/kb'),
    resolve(root, '..', 'fitness'),
    resolve(root, '..', 'coach-dev/fitness/catalog/kb'),
  ].filter(Boolean)
  return candidates.find((candidate) => existsSync(candidate)) ?? null
}
