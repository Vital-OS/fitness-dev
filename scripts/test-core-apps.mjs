import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveTrainingSixpack } from './resolve-training-sixpack.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const cwd = resolveTrainingSixpack(root)
if (!cwd) {
  console.error('Training source missing (plan-*/training/6pack)')
  process.exit(1)
}
for (const script of [
  'build-data.mjs',
  'scripts/test-video-cache.mjs',
  'scripts/test-exercise-details.mjs',
  'scripts/test-exercise-video.mjs',
  'scripts/test-skills.mjs',
]) {
  const result = spawnSync(process.execPath, [script], { cwd, stdio: 'inherit' })
  if (result.status !== 0) process.exit(result.status || 1)
}
