// Gemeinsamer Vite-Resolver für Plan/6Pack/Skills.
// Plan bleibt Nachbar-Checkout; 6Pack/Skills liegen unter plan-*/training/6pack.
import { dirname, isAbsolute, relative, resolve, sep } from 'path'
import { existsSync, statSync, readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { resolveTrainingSixpack } from './scripts/resolve-training-sixpack.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))

function firstExisting(root, siblings) {
  for (const name of siblings) {
    const dir = resolve(root, '..', name)
    if (existsSync(dir)) return dir
  }
  const pinned = resolve(root, 'apps/plan')
  return existsSync(pinned) ? pinned : null
}

export function miniAppSubmodulePlugin(root = __dirname) {
  const planRoot = firstExisting(root, ['plan', 'plan-app', 'plan-dev'])
  const sixpackRoot = resolveTrainingSixpack(root)
  const skillsRoot = sixpackRoot ? resolve(sixpackRoot, 'skills') : null

  const maps = [
    planRoot && {
      local: resolve(root, 'src/views/Plan'),
      source: resolve(planRoot, 'src/views/Plan'),
    },
    sixpackRoot && {
      local: resolve(root, 'src/views/SixPack'),
      source: sixpackRoot,
    },
    // Identisch (eigenes Submodul): keine Umleitung nötig — sie würde ?inline/?raw-Queries verlieren.
    sixpackRoot && resolve(root, 'training/6pack') !== sixpackRoot && { local: resolve(root, 'training/6pack'), source: sixpackRoot },
    skillsRoot && {
      local: resolve(root, 'src/views/Skills'),
      source: skillsRoot,
    },
  ].filter(Boolean)

  const neighborRoots = [planRoot, sixpackRoot, skillsRoot].filter(Boolean)

  return {
    name: 'fitness-miniapp-submodule-source',
    enforce: 'pre',
    config() {
      const alias = []
      if (sixpackRoot) alias.push({ find: /^@vos-6pack\//, replacement: `${sixpackRoot}/` })
      if (skillsRoot) alias.push({ find: /^@vos-skills\//, replacement: `${skillsRoot}/` })
      if (planRoot) alias.push({ find: /^@vos-plan\//, replacement: `${planRoot}/` })
      return { resolve: { alias } }
    },
    generateBundle() {
      const worker = sixpackRoot && resolve(sixpackRoot, 'videoOfflineSW.js')
      this.emitFile({
        type: 'asset', fileName: 'video-offline-sw.js',
        source: worker && existsSync(worker) ? readFileSync(worker, 'utf8') : '// This build has no shared exercise-video worker.\n',
      })
    },
    async resolveId(source, importer) {
      if (!importer || importer.startsWith('\0')) return null
      const request = source.split('?')[0]
      const importerPath = importer.split('?')[0]

      if (!request.startsWith('.') && !isAbsolute(request)) {
        if (
          !importerPath.includes(`${sep}node_modules${sep}`) &&
          neighborRoots.some((dir) => importerPath.startsWith(`${dir}${sep}`))
        ) {
          const hit = await this.resolve(source, resolve(root, 'package.json'), { skipSelf: true })
          if (hit) return hit
        }
        return null
      }

      const target = isAbsolute(request)
        ? request
        : resolve(dirname(importerPath), request)

      if (
        sixpackRoot &&
        importerPath.startsWith(`${sixpackRoot}/`) &&
        request === './sixpackData.generated.js'
      ) {
        const fitnessData = resolve(root, 'src/views/SixPack/sixpackData.generated.js')
        if (existsSync(fitnessData)) return fitnessData
      }

      if (planRoot) {
        const planSrc = resolve(planRoot, 'src')
        const planViews = resolve(planSrc, 'views/Plan')
        if (importerPath.startsWith(`${planViews}${sep}`)) {
          const rel = relative(planSrc, target)
          if (rel && !rel.startsWith('..') && !isAbsolute(rel) && !(target === planViews || target.startsWith(`${planViews}${sep}`))) {
            const own = resolve(root, 'src', rel)
            for (const candidate of [own, `${own}.js`, `${own}.jsx`, `${own}/index.js`, `${own}/index.jsx`]) {
              if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
            }
          }
        }
      }

      for (const map of maps) {
        const pathFromView = relative(map.local, target)
        if (pathFromView === '..' || pathFromView.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`) || isAbsolute(pathFromView)) continue
        const submoduleFile = resolve(map.source, pathFromView)
        if (existsSync(submoduleFile)) return submoduleFile
      }
      return null
    },
  }
}
