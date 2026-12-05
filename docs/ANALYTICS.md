# Anonyme Produkt-Analytics (PostHog) — #183

Produktfrage: **Welche Tabs/Features werden tatsächlich genutzt, wo brechen
Nutzer ab?** — ohne Klienten-Identifizierung.

## Modus (Owner-Entscheid 2026-12-05)

| Regel | Umsetzung |
|---|---|
| Cookieless, anonym | `cookieless_mode: 'always'` — keine Cookies, kein localStorage/sessionStorage, Identität = serverseitiger Privacy-Hash (PostHog EU-Cloud) |
| Kein `identify()` | verboten; Sourceguard-Test lehnt es ab (`src/lib/analytics/posthog.test.mjs`) |
| Kein Session-Recording, kein Autocapture | `disable_session_recording`, `autocapture: false` — Autocapture würde DOM-Texte (Übungen, Notizen = Gesundheitsdaten) mitschicken |
| Kein Pageview-Tracking | Hash-Router → Tab-Wechsel sind explizite `tab_switched`-Events |
| Persönliche Daten maskiert | `mask_personal_data_properties: true` (gclid/fbclid & Co.), Do-Not-Track wird respektiert |
| Aus ohne Key | `VITE_POSTHOG_KEY` leer = kein `init()`, kein Request, nichts. Dev/Mini-App-Builds bleiben stumm |

**Caveat:** PostHog markiert den Cookieless-Modus (Stand 1.457.9) intern als
*PREVIEW*. Die Version ist im Lockfile gepinnt — Verhalten ändert sich nur bei
einem bewussten posthog-js-Bump.

## Event-Katalog (`src/lib/analytics/events.js`)

| Event | Properties | Quelle |
|---|---|---|
| `app_opened` | — | `main.jsx` (einmal pro Laden) |
| `tab_switched` | `tab`, `sub\|null` | `App.jsx` (View-Effekt) |
| `session_saved` | `offline` | `useSession.js` (nur expliziter Save, nicht Auto-Save) |
| `exercise_search_opened` | — | `ExerciseSearchOverlay.jsx` (Mount) |
| `exercise_search_selected` | `source` (DB-ID) | `ExerciseSearchOverlay.jsx` (`pick`) |
| `workout_summary_opened` | — | `WorkoutSummarySheet.jsx` (bedingter Mount = geöffnet) |
| `session_exported` | `kind` (`obsidian`\|`markdown`) | `useSessionExport.js` |
| `mirror_downloaded` | `source` | `exerciseDbs/mirror.js` |

Property-Vertrag: **nur coarse IDs** (Tab-/Quell-/Art-Namen). NIE: uid,
Klientennamen, Datum, Notizen, Gewichte, Reps, Suchtexte. Der Sourceguard-Test
erzwingt Katalog-Events (`track(EVENTS.*)`) und lehnt Roh-Strings,
`posthog.capture` außerhalb des Wrappers und jedes `identify()` ab.

## Offline

posthog-js stuckt gescheiterte Requests im Speicher und retried nach Reconnect;
beim App-Schließen werden sie verworfen (cookieless = keine persistente Queue).
Bewusst kein Eigenbau („keine Queue-Eigenbauschweinerei") — Worst Case ist ein
verlorenes Analytics-Event, nie ein App-Datenverlust.

## Konfiguration

- **CI (Live Deploy):** Secret `VITE_POSTHOG_KEY` im Repo
  (`deploy-master.yml` reicht es an `build:firebase` durch). Ohne Secret =
  Analytics aus.
- **Lokaler Build:** `VITE_POSTHOG_KEY=…` in `.env.firebase.local`
  (gitignored, wird von `--mode firebase` geladen).
- **Host-Default:** `https://eu.i.posthog.com` (EU-Cloud, Klienten in AT/DE).
  Override via `VITE_POSTHOG_HOST` (z. B. Reverse-Proxy — Owner-Entscheid,
  PostHog empfiehlt das vor Produktion, ~10–30 % mehr Events).
- **CSP:** `firebase.json` (Target `client`) pinnt `connect-src` auf die
  PostHog-EU-Origin + alle belegten Laufzeit-Endpoints. Evidenzliste und
  Regressionstest: `src/lib/analytics/csp.test.mjs`.

## Owner-Steps bis Events fließen (manuell, Daniel)

1. **PostHog-Projekt in der EU-Cloud anlegen** (eu.posthog.com).
2. **Projekt-Setting „Enable cookieless tracking"** einschalten
   (Settings → Project → Web analytics) — sonst verwirft PostHog alle
   cookieless Events.
3. **API-Key** als GitHub-Secret `VITE_POSTHOG_KEY` im fitness-dev-Repo
   hinterlegen (Repo-Settings → Secrets → Actions). Lokal zusätzlich in
   `.env.firebase.local`.
4. **Consent-Frage klären** (ePrivacy-Auslegung für anonyme, cookieless
   Erfassung — mit Rat): bis dahin läuft die Erfassung nur mit Deiner
   Freigabe des Secrets. Der Settings-Hinweis (`PrivacySection`) benennt
   die Erfassung nur, solange sie aktiv ist.
5. **Agenten-Leseweg:** PostHog MCP read-only für die Dev-Runden:
   `claude mcp add --transport http --scope user posthog "https://mcp.posthog.com/mcp?readonly=true"`
   (OAuth oder Personal-API-Key vom *MCP Server*-Preset).

## Was NICHT erfasst wird

- Keine Klienten-Verknüpfung (kein `identify`, keine persistenten IDs).
- Keine Trainings-/Gesundheitsdaten in Properties.
- Keine Session-Recordings, keine Screenshots, keine Formularinhalte.
- Strava (geparkt, #185) bleibt aus — dessen Endpoints sind nicht in der
  CSP-Whitelist; ein Revive braucht ein bewusstes CSP-Update.
