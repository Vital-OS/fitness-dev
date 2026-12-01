# Functions gehören zum gemeinsamen Backend

Kanonische Quellen: `~/dev/backend/functions/fitness`.
Deployment-Owner: `~/dev/backend/firebase.json`, Codebase `fitness`.

Die identischen JavaScript-Quellen und das Paket-Manifest wurden nach Prüfung ihrer vollständigen Übernahme aus diesem Frontend entfernt. Es gibt hier kein installierbares oder ausführbares Functions-Paket mehr. Neue Fachänderungen gehören ausschließlich zum gemeinsamen Backend.

Unbearbeitete Lockfiles, vorhandene lokale Deploy-Konfiguration und Installationsreste bleiben in diesem alten Ordner bis zum späteren Backend-Abschluss erhalten. Das npm-Lockfile liegt hier bytegleich als `package-lock.json.archived`: der Dateiname `package-lock.json` ist ein npm-Manifest des Dependency-Graph, und ohne `package.json` enden die Security-Jobs mit `dependency_file_not_found`. Die Archivdatei nicht zurückbenennen und nicht löschen, bis der Backend-Abschluss sie übernimmt. Sie sind keine Frontend-Abhängigkeiten und werden von dessen CI/Workspace nicht installiert. Backups sind lokal und nicht versioniert. Kein Backend-Test und kein Deploy wurde ausgeführt.
