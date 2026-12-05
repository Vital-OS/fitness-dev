import { ShieldCheck } from "lucide-react";
import { analyticsConfig } from "../../lib/analytics/posthog.js";

/**
 * PrivacySection — anonymer Analytics-Hinweis (#183).
 *
 * Wird NUR gerendert, wenn ein PostHog-Key konfiguriert ist (leerer Key =
 * keine Analytics, dann darf die App auch kein Tool benennen, das nicht
 * lädt — product-analytics-Regel 3). Keine Opt-out-Toggle: cookieless &
 * anonym heißt ohne Klientenbezug; die Consent-Frage für diese Erfassung
 * klärt der Owner mit Rat und benennt sie dann hier.
 */
export default function PrivacySection() {
  if (!analyticsConfig.enabled) return null;
  return (
    <section className="card p-6 space-y-4 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-fit-bg2 border border-fit-line flex items-center justify-center">
          <ShieldCheck size={18} className="text-fit-dim" />
        </div>
        <h3 className="text-base font-semibold text-fit-ink">Anonyme Nutzungsmessung</h3>
      </div>
      <div className="bg-fit-bg2 p-4 rounded-2xl border border-fit-line space-y-2">
        <p className="text-xs font-medium leading-relaxed" style={{ color: 'var(--dim)' }}>
          Diese App erfasst anonym, welche Bereiche genutzt werden, um sie zu verbessern.
          Erfasst werden keine Cookies, keine Geräte-Kennung, keine Trainings- oder
          Gesundheitsdaten — eine Verknüpfung mit deiner Person ist nicht möglich.
        </p>
        <p className="text-xs font-medium" style={{ color: 'var(--dim)', opacity: 0.6 }}>
          Verarbeitung: PostHog (EU-Cloud, {analyticsConfig.host.replace(/^https:\/\//, '')}).
          Details: docs/ANALYTICS.md im Repository.
        </p>
      </div>
    </section>
  );
}
