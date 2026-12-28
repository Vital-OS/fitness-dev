#!/usr/bin/env node
/* eslint-env node */
// Bulk-JS aus:
//   - exercises/unreviewed_wger.yml  (wger API-Dump)
//   - vendor/free-exercise-db/dist/exercises.json  (yuhonas Pin — kein unreviewed_yuhonas.yml mehr)
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as yaml from 'js-yaml'
import { applyExternalCorrection, buildCorrectionIndex } from '../src/lib/db/shared/externalCorrections.js'
import { isNonExercise } from '../src/lib/db/shared/nonExercises.js'
import { resolveFitnessKb } from './resolve-fitness-kb.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = join(__dirname, '..')
const KB_DIR = resolveFitnessKb(REPO_ROOT)
if (!KB_DIR) {
  throw new Error('Fitness-KB nicht gefunden. FITNESS_KB_DIR, fitness/catalog/kb und apps/kb geprüft.')
}
const EXERCISES_DIR = join(KB_DIR, 'exercises')
const YUHONAS_JSON = join(KB_DIR, 'vendor/free-exercise-db/dist/exercises.json')
const OUT_FILE = join(REPO_ROOT, 'src/lib/db/firestore/exerciseBulkData.generated.js')

const NON_EXERCISES_FILE = join(KB_DIR, 'registry/non_exercises.yml')
const CORRECTIONS_FILE = join(KB_DIR, 'registry/external_corrections.yml')
const NON_EXERCISES_OUT = join(REPO_ROOT, 'src/lib/db/shared/nonExercises.generated.js')

function loadYaml(path) {
  return yaml.load(readFileSync(path, 'utf-8'))
}

function normalizeBulkExercise(exercise) {
  const tags = Array.isArray(exercise?.tags) ? exercise.tags : []
  const nextTags = tags.filter((tag) => tag !== 'unreviewed')
  if (!nextTags.includes('bulk_import')) nextTags.push('bulk_import')
  return {
    ...exercise,
    tags: nextTags,
    review_state:
      exercise?.review_state?.status === 'draft'
        ? { ...exercise.review_state, status: 'imported' }
        : exercise?.review_state,
  }
}

function readReviewedExercises(directory) {
  const reviewed = new Map()
  function visit(path) {
    if (!existsSync(path)) return
    for (const entry of readdirSync(path, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const file = join(path, entry.name)
      if (entry.isDirectory()) visit(file)
      else if (entry.isFile() && entry.name.endsWith('.yml') && !entry.name.startsWith('unreviewed_')) {
        const records = loadYaml(file)?.exercises
        if (!Array.isArray(records)) continue
        for (const exercise of records) {
          const id = exercise?.exercise_id || exercise?.id
          if (id && exercise.review_state?.status === 'approved' && !reviewed.has(id)) reviewed.set(id, exercise)
        }
      }
    }
  }
  visit(directory)
  return [...reviewed.values()]
}

function fromYuhonasRaw(item) {
  const id = item?.id
  const name = item?.name
  if (!id || !name) return null
  const exercise_id = `yuhonas_${String(id).toLowerCase().replace(/ /g, '_')}`
  return {
    exercise_id,
    display_name: name,
    english: name,
    category: item.category || 'other',
    primary_muscles: item.primaryMuscles || [],
    secondary_muscles: item.secondaryMuscles || [],
    equipment: item.equipment ? [item.equipment] : [],
    coaching_notes: item.instructions || [],
    original_description: item.instructions || [],
    instructions: item.instructions || [],
    images: item.images || [],
    tags: ['bulk_import', 'yuhonas'],
    yuhonas_id: id,
    level: item.level || null,
    force: item.force || null,
    mechanic: item.mechanic || null,
  }
}

const nonExercises = (existsSync(NON_EXERCISES_FILE) ? loadYaml(NON_EXERCISES_FILE)?.entries : []) || []
const nonExerciseBlock = {
  ids: nonExercises
    .map((e) => e.exercise_id)
    .filter(Boolean)
    .map(String),
  wger: nonExercises
    .map((e) => e.wger_id)
    .filter((v) => v != null)
    .map(String),
  yuhonas: nonExercises
    .map((e) => e.yuhonas_id)
    .filter(Boolean)
    .map((v) => String(v).toLowerCase()),
}

const corrections = buildCorrectionIndex(
  existsSync(CORRECTIONS_FILE) ? loadYaml(CORRECTIONS_FILE)?.entries : [],
)

const exercises = []

const wgerPath = join(EXERCISES_DIR, 'unreviewed_wger.yml')
if (existsSync(wgerPath)) {
  const doc = loadYaml(wgerPath)
  for (const ex of doc?.exercises || []) {
    if (!ex || (!ex.exercise_id && !ex.id)) continue
    if (isNonExercise(ex, nonExerciseBlock)) continue
    exercises.push(normalizeBulkExercise(applyExternalCorrection(ex, corrections)))
  }
} else {
  console.warn(`warn: missing ${wgerPath}`)
}

if (!existsSync(YUHONAS_JSON)) {
  throw new Error(
    `Yuhonas vendor JSON fehlt: ${YUHONAS_JSON}\n` + 'In der KB: git submodule update --init vendor/free-exercise-db',
  )
}
const yuhonasRaw = JSON.parse(readFileSync(YUHONAS_JSON, 'utf-8'))
if (!Array.isArray(yuhonasRaw)) {
  throw new Error(`Unerwartetes Yuhonas-Format in ${YUHONAS_JSON}`)
}
for (const item of yuhonasRaw) {
  const ex = fromYuhonasRaw(item)
  if (!ex) continue
  if (isNonExercise(ex, nonExerciseBlock)) continue
  exercises.push(normalizeBulkExercise(applyExternalCorrection(ex, corrections)))
}

const banner = `// AUTO-GENERATED — nicht manuell editieren.
// Quellen: unreviewed_wger.yml + vendor/free-exercise-db/dist/exercises.json
// Neu erzeugen: pnpm run build:kb-data / build:bulk-data
`

writeFileSync(
  OUT_FILE,
  `${banner}
export const EXERCISE_BULK_DATA = ${JSON.stringify(exercises, null, 2)};

export const EXPERT_EXERCISES = ${JSON.stringify(readReviewedExercises(EXERCISES_DIR), null, 2)};

export default EXERCISE_BULK_DATA;
`,
)
writeFileSync(
  NON_EXERCISES_OUT,
  `// AUTO-GENERATED — nicht manuell editieren.
// Quelle: fitness/catalog/kb/registry/non_exercises.yml (SSOT).
export const NON_EXERCISE_BLOCK = ${JSON.stringify(nonExerciseBlock, null, 2)};
`,
)
console.log(`exerciseBulkData.generated.js geschrieben: ${exercises.length} Bulk-Übungen.`)
