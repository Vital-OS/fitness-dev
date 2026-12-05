# App installation audit — 2026-12-04

## 2026-12-04 — Learn installation audit

The live Learn PWA met Chromium installation criteria but crashed with `Cannot read properties of null (reading useCallback)`. Explicit React/Firebase deduplication in the Learn Vite config fixes the duplicate dispatcher. Built with the existing public fitness-aos configuration (local ignored config restored afterwards); browser rendered the Google login screen without runtime errors. `/learn` redirects to the Fitness Learn route; the host worker passes app redirects and Firebase auth handlers through. Existing app icons unchanged. No publication in this audit.

Cross-repo findings: `/home/alpha/vitalos/docs/APP-INSTALLATION-AUDIT.md`.
