// CSP-Pins für die Analytics (#183): connect-src lässt NUR die PostHog-EU-Origin
// durch (kein Wildcard, kein US-Default), und alle im Code belegten
// Laufzeit-Endpoints bleiben erlaubt — damit der Header nichts bricht.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const firebaseJson = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../../firebase.json', import.meta.url)), 'utf8'),
)

function clientHeaders() {
  const target = firebaseJson.hosting.find((h) => h.target === 'client')
  assert.ok(target, 'Hosting-Target "client" muss existieren')
  const header = target.headers
    .flatMap((rule) => rule.headers)
    .find((h) => h.key === 'Content-Security-Policy')
  assert.ok(header, 'Content-Security-Policy-Header fehlt für Target client')
  return header.value
}

function directive(csp, name) {
  const match = csp.match(new RegExp(`(?:^|;\\s*)${name}\\s+([^;]+)`))
  return match ? match[1].trim() : null
}

// Laufzeit-Endpoints aus Code-Evidenz (grep über src/ + Neighbor-Bundles).
// Neue externe fetch()-Ziele → hier UND in firebase.json nachziehen.
const EVIDENCE_CONNECT = [
  "'self'",
  'https://eu.i.posthog.com', // Analytics (dieses Issue)
  'https://*.googleapis.com', // Firestore, Firebase Auth, FCM
  'https://api.github.com', // Mirror-Versionscheck (exerciseDbs)
  'https://raw.githubusercontent.com', // yuhonas-Übungsdaten/-Bilder
  'https://cdn.jsdelivr.net', // gepinnte yuhonas-Daten (yuhonas.pin.js)
  'https://nominatim.openstreetmap.org', // Touren-Geocoding
  'https://overpass-api.de', // Touren-POIs
  'https://tile.openstreetmap.org', // Touren-Kartenkacheln (Leaflet <img>, der Vollständigkeit halber)
]

test('CSP: connect-src deckt alle belegten Endpoints ab', () => {
  const connect = directive(clientHeaders(), 'connect-src')
  assert.ok(connect, 'connect-src muss gesetzt sein')
  for (const origin of EVIDENCE_CONNECT) {
    assert.ok(connect.includes(origin), `connect-src muss ${origin} erlauben`)
  }
})

test('CSP: PostHog nur EU-Origin, kein Wildcard/US-Default', () => {
  const csp = clientHeaders()
  assert.ok(!csp.includes('*.posthog.com'), 'Kein PostHog-Wildcard')
  assert.ok(!/(^|[\s;])https:\/\/i\.posthog\.com/.test(csp), 'US-Cloud-Default ist verboten')
})

test('CSP: kein unsafe-eval, Inhalte breit genug um nichts zu brechen', () => {
  const csp = clientHeaders()
  assert.ok(!csp.includes('unsafe-eval'), 'unsafe-eval braucht niemand')
  for (const [name, must] of [
    ['img-src', 'https:'], // Übungsbilder aus DB-Hosts
    ['media-src', 'https:'], // Übungsvideos (YouTube/athleanx)
    ['frame-src', 'https:'], // YouTube-Embeds + 6Pack/Skills-IFrames
    ['worker-src', 'blob:'], // BP3D-Three.js-Worker
    ['script-src', "'self' 'unsafe-inline'"], // Vite-Bundle + Inline-Theme-Bootstrap
  ]) {
    const value = directive(csp, name)
    assert.ok(value && value.includes(must), `${name} muss "${must}" enthalten (ist: ${value})`)
  }
})
