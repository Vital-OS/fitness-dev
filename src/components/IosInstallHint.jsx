import { useEffect, useState } from 'react'

export function IosInstallHint() {
  const [showHint, setShowHint] = useState(false)

  useEffect(() => {
    // Nur auf iOS Safari zeigen (nicht im Standalone-Modus)
    const isIos = /iP(hone|od|ad)/.test(navigator.userAgent)
    const isStandalone = navigator.standalone === true
    const isDismissed = localStorage.getItem('fitness-ios-hint-dismissed')

    if (isIos && !isStandalone && !isDismissed) {
      setShowHint(true)
    }
  }, [])

  if (!showHint) return null

  const handleDismiss = () => {
    localStorage.setItem('fitness-ios-hint-dismissed', 'true')
    setShowHint(false)
  }

  return (
    <div
      className="fixed inset-x-3 z-50 flex items-center justify-between gap-3 rounded-2xl bg-blue-600 p-3 text-sm text-white"
      style={{ bottom: 'calc(9.75rem + env(safe-area-inset-bottom))' }}
    >
      <div className="flex-1">
        <p className="font-medium">App installieren</p>
        <p className="text-blue-100 text-xs mt-0.5">
          Teilen-Symbol → „Zum Home-Bildschirm" für Push-Benachrichtigungen
        </p>
      </div>
      <button
        onClick={handleDismiss}
        className="min-h-11 shrink-0 rounded-xl bg-blue-700 px-4 text-sm font-semibold hover:bg-blue-800"
      >
        OK
      </button>
    </div>
  )
}
