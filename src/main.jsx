import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import '@src/styles.css'
import { UserProvider } from './contexts/UserContext.jsx'
import { SettingsProvider } from './contexts/SettingsContext.jsx'
import { initAnalytics, track } from './lib/analytics/posthog.js'
import { EVENTS } from './lib/analytics/events.js'

// Anonyme Analytics: ohne VITE_POSTHOG_KEY (Dev/Mini-App) passiert hier nichts.
initAnalytics()
track(EVENTS.app_opened)

createRoot(document.getElementById('root')).render(
  <UserProvider>
    <SettingsProvider>
      <App />
    </SettingsProvider>
  </UserProvider>
)
