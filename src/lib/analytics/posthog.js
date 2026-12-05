// Anonyme, cookieless Produkt-Analytics für die Fitness-PWA (Issue #183).
//
// Produktfrage: Welche Tabs/Features werden genutzt, wo brechen Leute ab?
// Datenschutz-Vertrag (Owner-Entscheid 2026-12-05):
// - Ohne Key (VITE_POSTHOG_KEY) wird NICHTS initialisiert — kein Request,
//   kein Script-Netzwerkverkehr, Dev/Mini-App-Builds bleiben stumm.
// - cookieless_mode 'always': keine Cookies, kein localStorage/sessionStorage,
//   Identität = serverseitiger Privacy-Hash (PostHog, EU-Cloud).
// - KEIN identify-Call, kein Session-Recording, kein Autocapture — Autocapture
//   würde DOM-Texte (Übungen, Notizen = Gesundheitsdaten) mitschicken.
// - Kein Pageview-Tracking: Hash-Router, Tab-Wechsel sind explizite Events.
// - Properties nur aus dem Katalog (events.js), nie Klienten-/Trainingswerte.
//
// Offline: posthog-js retried gesteckte Events im Speicher nach Reconnect;
// beim App-Schließen werden sie verworfen (cookieless = keine persistente
// Queue). Kein Eigenbau, kein Datenverlust-Risiko für die App selbst.
import posthog from 'posthog-js'

const env = import.meta.env || {}

// EU-Cloud als Default: Klienten sitzen in AT/DE. Anderer Host nur via
// VITE_POSTHOG_HOST (z. B. Reverse-Proxy, Owner-Entscheid).
const DEFAULT_HOST = 'https://eu.i.posthog.com'

export const analyticsConfig = {
  key: String(env.VITE_POSTHOG_KEY || '').trim(),
  host: String(env.VITE_POSTHOG_HOST || DEFAULT_HOST).trim(),
  enabled: false,
}
analyticsConfig.enabled = analyticsConfig.key !== ''

let initialized = false

export function initAnalytics() {
  if (!analyticsConfig.enabled || initialized || typeof window === 'undefined') return
  initialized = true
  posthog.init(analyticsConfig.key, {
    api_host: analyticsConfig.host,
    cookieless_mode: 'always', // Projekt-Setting "Enable cookieless tracking" nötig, sonst verwirft PostHog alles
    autocapture: false,
    capture_pageview: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_web_experiments: true,
    mask_personal_data_properties: true, // gclid/fbclid & Co. in URLs maskiert
    respect_dnt: true,
  })
}

/** Event feuern — No-op ohne Key/Init, darf die App nie werfen. */
export function track(event, properties) {
  if (!initialized || typeof window === 'undefined') return
  try {
    posthog.capture(event, properties || {})
  } catch {
    /* Analytics darf niemals die App brechen */
  }
}
