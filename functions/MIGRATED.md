# Functions liegen in Vital-OS/fitness-functions

Die Fitness-Cloud-Functions (Push-Reminder, `onClientWorkout`, `onCoachFeedback`, Strava-Callback, Coverage-Fenster) liegen seit 2026-12-28 in `Vital-OS/fitness-functions` (lokal `~/.local/fitness-functions`, Branch `master`, Historie übernommen). Deploy-Owner ist dieses Repo (Codebase `fitness`, Projekt `fitness-aos`). `functions/journal` bleibt in `Vital-OS/backend`.

Das npm-Lockfile liegt hier bytegleich als `package-lock.json.archived`: Der Dateiname `package-lock.json` ist ein npm-Manifest des Dependency-Graph, und ohne `package.json` enden die Security-Jobs mit `dependency_file_not_found`. Nicht zurückbenennen und nicht löschen, bis der Backend-Abschluss es übernimmt.
