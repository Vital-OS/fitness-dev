// Tests für die anonyme PostHog-Analytics (#183): Aus-ohne-Key-Vertrag,
// EU-Default-Host, Event-Katalog-Disziplin im Source.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { analyticsConfig, initAnalytics, track } from './posthog.js'
import { EVENTS } from './events.js'

const SRC_ROOT = fileURLToPath(new URL('../../..', import.meta.url))
const SRC_DIR = `${SRC_ROOT.replace(/\/$/, '')}/src`

test('ohne VITE_POSTHOG_KEY bleibt Analytics vollständig aus', () => {
  assert.equal(analyticsConfig.key, '')
  assert.equal(analyticsConfig.enabled, false)
})

test('EU-Cloud ist der Default-Host (Klienten in AT/DE)', () => {
  assert.equal(analyticsConfig.host, 'https://eu.i.posthog.com')
})

test('init/track sind ohne Window-Umgebung ein sicheres No-op', () => {
  assert.doesNotThrow(() => initAnalytics())
  assert.doesNotThrow(() => track('whatever', { a: 1 }))
})

test('Event-Katalog: Namen kleinbuchstaben+Unterstriche, nicht leer', () => {
  for (const [name, value] of Object.entries(EVENTS)) {
    assert.equal(value, name, `Katalogwert von ${name} muss dem Schlüssel entsprechen`)
    assert.match(name, /^[a-z][a-z_]*[a-z]$/, `${name} muss snake_case sein`)
  }
})

function collectSourceFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = `${dir.replace(/\/$/, '')}/${entry}`
    const stat = statSync(full)
    if (stat.isDirectory()) collectSourceFiles(full, out)
    else if (/\.(js|jsx)$/.test(entry) && !/\.test\./.test(entry)) out.push(full)
  }
  return out
}

test('Sourceguard: track() nur mit Katalog-Events, keine Roh-Strings', () => {
  const files = collectSourceFiles(SRC_DIR)
  assert.ok(files.length > 50, `Quell-Scan muss die App erreichen (${files.length} Dateien)`)
  for (const file of files) {
    const src = readFileSync(file, 'utf8')
    for (const match of src.matchAll(/track\(\s*(EVENTS\.([A-Za-z_]+)|['"][^'"]*['"])/g)) {
      if (match[2]) {
        assert.ok(EVENTS[match[2]], `${file}: track(EVENTS.${match[2]}) fehlt im Katalog (events.js)`)
      } else {
        assert.fail(`${file}: Roh-String track(${match[1]}) — nur EVENTS.* aus dem Katalog erlaubt`)
      }
    }
    assert.ok(!/posthog\.capture\(/.test(src) || file.endsWith('/lib/analytics/posthog.js'),
      `${file}: posthog.capture nur im Analytics-Wrapper erlaubt`)
    assert.ok(!/posthog\.identify\(/.test(src), `${file}: identify() ist verboten (Anonymitäts-Vertrag #183)`)
    assert.ok(!/\bidentify\(/.test(src) || file.endsWith('/lib/analytics/posthog.test.mjs'),
      `${file}: identify() ist verboten (Anonymitäts-Vertrag #183)`)
  }
})
