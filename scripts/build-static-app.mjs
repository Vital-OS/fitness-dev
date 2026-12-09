// Baut eine statische Mini-App (kind:"static" in scripts/miniapps.json).
//   node scripts/build-static-app.mjs <id>
// Ablauf: Pure-Logik-Tests -> Quelle kopieren -> JS mit esbuild bündeln (aus der
// Repo-eigenen Installation — keine neue Abhängigkeit) -> JS/CSS mit Content-Hash
// benennen (Hosting-Cache der Mini-Apps ist immutable, also brauchen Updates neue
// Dateinamen wie bei den vite-Solo-Builds) -> Referenzen in index.html/sw.js
// patchen -> Build-ID in sw.js und Manifest stempeln.
// firebase.config.js kommt aus dem Repo-Root (lokal aus der Vorlage kopiert, in
// CI via Secret FIREBASE_CONFIG bereitgestellt) und wird mitgebündelt.
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import * as esbuild from 'esbuild'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { apps } = JSON.parse(readFileSync(resolve(root, 'scripts/miniapps.json'), 'utf8'))
const id = process.argv[2]
const app = apps.find((a) => a.id === id)
if (!app) {
  console.error(`build-static-app: unbekannte App "${id}". Gültig: ${apps.map((a) => a.id).join(', ')}`)
  process.exit(1)
}
if (app.kind !== 'static' || !app.dir) {
  console.error(`build-static-app: "${id}" ist nicht kind:"static" (hat: kind=${app.kind}).`)
  process.exit(1)
}

const src = resolve(root, app.dir)
const out = resolve(root, `dist-${id}`)
const run = (cmd) => {
  console.log(`\n▶ [${id}] ${cmd}`)
  const r = spawnSync(cmd, { cwd: root, shell: true, stdio: 'inherit' })
  if (r.status !== 0) {
    console.error(`❌ build-static-app ${id}: Schritt fehlgeschlagen: ${cmd}`)
    process.exit(r.status || 1)
  }
}
const sha = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 10)

if (!existsSync(resolve(root, 'firebase.config.js'))) {
  console.error(
    '❌ firebase.config.js fehlt im Repo-Root (Vorlage: firebase.config.js.template; CI stellt es via Secret bereit).',
  )
  process.exit(1)
}
if (!existsSync(resolve(src, 'js', 'main.js'))) {
  console.error(`❌ build-static-app: ${app.dir}/js/main.js nicht gefunden.`)
  process.exit(1)
}

// 1) Pure Logik muss grün sein, sonst kein Build (kein Deploy kaputter Regeln).
run(
  `node --test ${readdirSync(resolve(src, 'tests'))
    .map((f) => `${app.dir}/tests/${f}`)
    .join(' ')}`,
)

// 2) Frisches dist: Shell + Icons + Kit; JS-Quelle und docs bewusst nicht kopiert.
rmSync(out, { recursive: true, force: true })
mkdirSync(resolve(out, 'design'), { recursive: true })
mkdirSync(resolve(out, 'icons'), { recursive: true })
cpSync(resolve(src, 'index.html'), resolve(out, 'index.html'))
cpSync(resolve(src, 'manifest.webmanifest'), resolve(out, 'manifest.webmanifest'))
cpSync(resolve(src, 'sw.js'), resolve(out, 'sw.js'))
cpSync(resolve(src, 'public', 'design', 'tokens.css'), resolve(out, 'design', 'tokens.css'))
cpSync(resolve(src, 'public', 'design', 'kit.css'), resolve(out, 'design', 'kit.css'))
for (const icon of readdirSync(resolve(src, 'icons'))) {
  cpSync(resolve(src, 'icons', icon), resolve(out, 'icons', icon))
}

// 3) Bundle: alle ESM-Module (inkl. Firebase-SDK aus node_modules) in eine Datei.
const r = await esbuild.build({
  entryPoints: [resolve(src, 'js', 'main.js')],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2019',
  outdir: out,
  entryNames: 'app-[hash]',
  logLevel: 'warning',
})
if (r.errors.length) process.exit(1)
const appJs = readdirSync(out).find((f) => /^app-.*\.js$/.test(f))
if (!appJs) {
  console.error('❌ build-static-app: esbuild hat kein app-<hash>.js erzeugt.')
  process.exit(1)
}

// 4) CSS-Dateien hashen (gleiche Immutable-Cache-Logik wie beim JS-Bundle).
const renameHashed = (rel) => {
  const from = resolve(out, rel)
  const to = resolve(out, `${rel.replace(/\.css$/, '')}-${sha(readFileSync(from))}.css`)
  renameSync(from, to)
  return `./${to.replace(out + '/', '')}`
}
const tokensCss = renameHashed('design/tokens.css')
const kitCss = renameHashed('design/kit.css')

// 5) Referenzen patchen + Build-ID stempeln (SW-Cache-Name, Manifest-Version).
const stamp = new Date().toISOString()
const patch = (file, replacements) => {
  let text = readFileSync(resolve(out, file), 'utf8')
  for (const [from, to] of replacements) text = text.split(from).join(to)
  writeFileSync(resolve(out, file), text)
}
patch('index.html', [
  // Quelle referenziert ./js/main.js (vite-dev-fähig); im dist zeigt sie auf das gebündelte Hash-File.
  ['./js/main.js', `./${appJs}`],
  ['./design/tokens.css', tokensCss],
  ['./design/kit.css', kitCss],
])
patch('sw.js', [
  ['__BUILD_ID__', stamp],
  ["'./app.js'", `'./${appJs}'`],
  ["'./design/tokens.css'", `'${tokensCss.replace('./', '')}'`],
  ["'./design/kit.css'", `'${kitCss.replace('./', '')}'`],
])
const manifestPath = resolve(out, 'manifest.webmanifest')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
manifest.version = stamp
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)

// 6) Versionen-Lane: /v1/ = diese App als eigenständig installierbare Sicherung
// (eigenes Manifest mit relativer Start-URL, eigener SW-Cache). Root bleibt die
// aktuelle Version; /v1/ ist die archivierte, unabhängig erreichbare Referenz.
const v1 = resolve(out, 'v1')
mkdirSync(v1)
for (const entry of readdirSync(out)) {
  if (entry === 'v1') continue
  cpSync(resolve(out, entry), resolve(v1, entry), { recursive: true })
}
const v1Manifest = JSON.parse(readFileSync(resolve(v1, 'manifest.webmanifest'), 'utf8'))
v1Manifest.start_url = './'
v1Manifest.scope = './'
v1Manifest.id = './'
writeFileSync(resolve(v1, 'manifest.webmanifest'), `${JSON.stringify(v1Manifest, null, 2)}\n`)
const v1SwPath = resolve(v1, 'sw.js')
let v1Sw = readFileSync(v1SwPath, 'utf8')
v1Sw = v1Sw.split('`vt-${VERSION}`').join('`vt-v1-${VERSION}`')
writeFileSync(v1SwPath, v1Sw)

console.log(`\n✅ ${id} -> dist-${id} (statisch, ${appJs}, Build ${stamp}, /v1/ gesichert)`)
