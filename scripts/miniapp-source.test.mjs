import { test } from 'node:test'
import vm from 'node:vm'
import path from 'node:path'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { miniAppSubmodulePlugin } from '../vite-miniapp-submodules.mjs'

test('Fitness resolves Skills from plan-*/training/6pack', async () => {
  const workspace = mkdtempSync(join(tmpdir(), 'fitness-shared-'))
  try {
    const root = join(workspace, 'fitness-dev')
    const plan = join(workspace, 'plan-dev')
    const shared = join(plan, 'training', '6pack')
    mkdirSync(root)
    mkdirSync(join(shared, 'skills'), { recursive: true })
    mkdirSync(join(workspace, '6pack-dev'))
    writeFileSync(join(shared, 'skills', 'CoreSkills.jsx'), 'shared')
    writeFileSync(join(workspace, '6pack-dev', 'CoreSkills.jsx'), 'legacy')
    const plugin = miniAppSubmodulePlugin(root)
    const importer = join(root, 'src', 'App.jsx')
    const actual = await plugin.resolveId.call({}, './views/Skills/CoreSkills.jsx', importer)
    assert.equal(actual, join(shared, 'skills', 'CoreSkills.jsx'))
    const alias = plugin.config().resolve.alias.find((item) => item.find.test('@vos-skills/skills.css'))
    assert.equal(alias.replacement, `${shared}/skills/`)
  } finally {
    rmSync(workspace, { recursive: true, force: true })
  }
})

test('Tailwind scans 6pack from its own training/6pack submodule', () => {
  const module = { exports: {} }
  const root = '/fixture/fitness-dev'
  vm.runInNewContext(readFileSync(new URL('../tailwind.config.cjs', import.meta.url), 'utf8'), {
    module,
    __dirname: root,
    require: (name) =>
      name === 'path'
        ? path
        : {
            existsSync: (dir) =>
              [
                '/fixture/plan-dev',
                '/fixture/fitness-dev/training/6pack',
                '/fixture/fitness-dev/training/6pack/catalogContent.mjs',
              ].includes(dir),
          },
  })
  assert(module.exports.content.includes('/fixture/fitness-dev/training/6pack/**/*.{js,jsx,ts,tsx}'))
  assert(!module.exports.content.some((pattern) => /skills-(dev|app)/.test(pattern)))
})

test('Fitness resolves Skills from suffix-free apps/plan/training/6pack', async () => {
  const workspace = mkdtempSync(join(tmpdir(), 'fitness-shared-'))
  try {
    const root = join(workspace, 'apps/fitness')
    const plan = join(workspace, 'apps/plan')
    const shared = join(plan, 'training', '6pack')
    mkdirSync(root, { recursive: true })
    mkdirSync(join(shared, 'skills'), { recursive: true })
    mkdirSync(join(workspace, '6pack-dev'))
    writeFileSync(join(shared, 'skills', 'CoreSkills.jsx'), 'shared')
    writeFileSync(join(workspace, '6pack-dev', 'CoreSkills.jsx'), 'legacy')
    const plugin = miniAppSubmodulePlugin(root)
    const importer = join(root, 'src', 'App.jsx')
    const actual = await plugin.resolveId.call({}, './views/Skills/CoreSkills.jsx', importer)
    assert.equal(actual, join(shared, 'skills', 'CoreSkills.jsx'))
    const alias = plugin.config().resolve.alias.find((item) => item.find.test('@vos-skills/skills.css'))
    assert.equal(alias.replacement, `${shared}/skills/`)
  } finally {
    rmSync(workspace, { recursive: true, force: true })
  }
})

test('Tailwind scans own training/6pack in a suffix-free apps layout', () => {
  const module = { exports: {} }
  const root = '/fixture/apps/fitness'
  vm.runInNewContext(readFileSync(new URL('../tailwind.config.cjs', import.meta.url), 'utf8'), {
    module,
    __dirname: root,
    require: (name) =>
      name === 'path'
        ? path
        : {
            existsSync: (dir) =>
              [
                '/fixture/apps/plan',
                '/fixture/apps/fitness/training/6pack',
                '/fixture/apps/fitness/training/6pack/catalogContent.mjs',
              ].includes(dir),
          },
  })
  assert(module.exports.content.includes('/fixture/apps/fitness/training/6pack/**/*.{js,jsx,ts,tsx}'))
  assert(!module.exports.content.some((pattern) => /skills-(dev|app)/.test(pattern)))
})

test('Fitness prefers direct sibling 6pack over plan fallback', async () => {
  const workspace = mkdtempSync(join(tmpdir(), 'fitness-direct-6pack-'))
  try {
    const root = join(workspace, 'apps/fitness')
    const direct = join(workspace, 'apps/6pack')
    const shared = join(workspace, 'apps/plan/training/6pack')
    mkdirSync(root, { recursive: true })
    mkdirSync(join(direct, 'skills'), { recursive: true })
    mkdirSync(join(shared, 'skills'), { recursive: true })
    writeFileSync(join(direct, 'catalogContent.mjs'), 'export {}')
    writeFileSync(join(shared, 'catalogContent.mjs'), 'export {}')
    writeFileSync(join(direct, 'skills/CoreSkills.jsx'), 'direct')
    writeFileSync(join(shared, 'skills/CoreSkills.jsx'), 'plan')
    const { resolveTrainingSixpack } = await import('./resolve-training-sixpack.mjs')
    assert.equal(resolveTrainingSixpack(root), direct)
    const plugin = miniAppSubmodulePlugin(root)
    const actual = await plugin.resolveId.call({}, './views/Skills/CoreSkills.jsx', join(root, 'src/App.jsx'))
    assert.equal(actual, join(direct, 'skills/CoreSkills.jsx'))
    const alias = plugin.config().resolve.alias.find((item) => item.find.test('@vos-skills/skills.css'))
    assert.equal(alias.replacement, `${direct}/skills/`)
  } finally {
    rmSync(workspace, { recursive: true, force: true })
  }
})

test('Tailwind scans direct sibling 6pack', () => {
  const module = { exports: {} }
  const root = '/fixture/apps/fitness'
  vm.runInNewContext(readFileSync(new URL('../tailwind.config.cjs', import.meta.url), 'utf8'), {
    module,
    __dirname: root,
    require: (name) =>
      name === 'path'
        ? path
        : {
            existsSync: (dir) =>
              [
                '/fixture/apps/plan',
                '/fixture/apps/6pack',
                '/fixture/apps/6pack/catalogContent.mjs',
              ].includes(dir),
          },
  })
  assert(module.exports.content.includes('/fixture/apps/6pack/**/*.{js,jsx,ts,tsx}'))
})

test('Fitness generator preserves every shared workout block, including new weeks', async () => {
  const { existsSync } = await import('node:fs')
  const { spawnSync } = await import('node:child_process')
  const { pathToFileURL } = await import('node:url')
  const yaml = await import('js-yaml')
  const { resolveTrainingSixpack } = await import('./resolve-training-sixpack.mjs')
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
  const shared = resolveTrainingSixpack(root)
  assert(shared, 'plan-*/training/6pack required')
  const generated = spawnSync(process.execPath, [join(root, 'scripts/build-sixpack-data.mjs')], { encoding: 'utf8' })
  assert.equal(generated.status, 0, generated.stderr)
  const data = await import(pathToFileURL(join(root, 'src/views/SixPack/sixpackData.generated.js')).href)
  const { readdirSync } = await import('node:fs')
  const catalogDir = existsSync(join(shared, 'kb/6pack')) ? join(shared, 'kb/6pack') : join(shared, 'catalog/6pack')
  for (const file of readdirSync(catalogDir).filter((name) => /^week\d+_workouts.yml$/.test(name))) {
    const week = Number(file.match(/week(\d+)/)[1])
    const doc = yaml.load(readFileSync(join(catalogDir, file), 'utf8'))
    for (const [day, workout] of Object.entries(doc.verified_days)) {
      const actual = data.SIXPACK_VERIFIED_WORKOUTS[(week - 1) * 7 + Number(day)]
      assert.equal(actual.totalSeconds, workout.total_seconds)
      assert.deepEqual(
        actual.items.map((item) => [item.exerciseId, item.seconds]),
        workout.items.map((item) => [item.exercise_id, item.duration_seconds]),
      )
      for (const item of actual.items)
        if (item.type === 'exercise') assert(data.SIXPACK_EXERCISE_DETAILS[item.exerciseId])
    }
  }
})

test('Fitness resolves direct training imports after removing its local training copy', async () => {
  const workspace = mkdtempSync(join(tmpdir(), 'fitness-training-import-'))
  try {
    const root = join(workspace, 'fitness-dev')
    const shared = join(workspace, 'plan-dev/training/6pack')
    mkdirSync(root)
    mkdirSync(join(shared, 'skills/designs'), { recursive: true })
    const target = join(shared, 'skills/designs/index.js')
    writeFileSync(target, 'export const DESIGNS = []')
    const plugin = miniAppSubmodulePlugin(root)
    const actual = await plugin.resolveId.call(
      {},
      '../../../training/6pack/skills/designs/index.js',
      join(root, 'src/views/Session/SessionGateSheet.jsx'),
    )
    assert.equal(actual, target)
  } finally {
    rmSync(workspace, { recursive: true, force: true })
  }
})
