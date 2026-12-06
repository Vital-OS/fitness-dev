import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Download } from 'lucide-react';

export function InstallPromptHandler() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const isDismissed = localStorage.getItem('fitness-install-prompt-dismissed');
    if (isDismissed) setDismissed(true);

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
      window.dispatchEvent(new CustomEvent('fitness-auth-gate-trigger', {
        detail: { source: 'beforeinstallprompt', at: Date.now() },
      }));
    };

    const handleAppInstalled = () => {
      window.dispatchEvent(new CustomEvent('fitness-auth-gate-trigger', {
        detail: { source: 'appinstalled', at: Date.now() },
      }));
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      setShowPrompt(false);
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('fitness-install-prompt-dismissed', 'true');
    setDismissed(true);
  };

  // Nur zeigen wenn:
  // - beforeinstallprompt Event vorhanden ist (Android)
  // - Nicht bereits dismissed
  if (!showPrompt || dismissed || !deferredPrompt) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-x-3 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300"
      style={{ bottom: 'calc(9.75rem + env(safe-area-inset-bottom))' }}
    >
      <div className="flex flex-col gap-3 rounded-2xl border border-fit-accent/20 bg-fit-card/95 p-3 shadow-lg backdrop-blur-md sm:flex-row sm:items-center sm:gap-4 sm:p-4">
        <div className="flex min-w-0 items-start gap-3">
          <Download size={20} className="mt-0.5 shrink-0 text-fit-accent" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-fit-ink">App installieren?</p>
            <p className="mt-0.5 text-xs text-fit-dim">Direkter Zugriff vom Home-Bildschirm</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleInstall}
            className="min-h-11 flex-1 rounded-xl bg-fit-accent px-4 text-sm font-bold text-black active:scale-95 transition-transform sm:flex-none"
          >
            Ja
          </button>
          <button
            onClick={handleDismiss}
            className="min-h-11 flex-1 rounded-xl border border-fit-line bg-fit-bg2 px-4 text-sm font-bold text-fit-dim active:scale-95 transition-transform sm:flex-none"
          >
            Nein
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
