# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Zwei bestätigte Nutzungskontexte (Owner-Interview 2026-12-05):

- **Daniel selbst** — schlägt beim eigenen Training und beim Planen nach, welche Muskeln eine Übung arbeitet und wie ihre Biomechanik funktioniert.
- **Daniels Coaching-Klienten (VitalTrainer)** — im Coaching zeigt und erklärt Daniel Muskeln und Biomechanik; er bedient, der Klient schaut mit.

## Product Purpose

Learn ist das Anatomie- und Übungs-Nachschlagewerk des VitalOS-Fitness-Ökosystems. Der Hauptjob (Owner-Entscheid 2026-12-05): in Sekunden von „welcher Übung" zu „welche Muskeln, wie, warum" kommen — Suchfeld, Anatomie-Detail mit Muskelgruppen, Coaching Notes und Biomechanik, interaktive Body-Map (2D/3D). Erfolg heißt: die Antwort stimmt, kommt schnell und ist im echten Training und der kuratierten Anatomie-KB verankert. Quiz (Flashcards aus der letzten Session) und Stärke-Matrix (1RM) sind ergänzende Modi, nicht der Kern.

## Positioning

Learn ist kein generischer Anatomie-Atlas. Das Nachschlagewerk lebt im Trainingsystem: gekoppelt an die echten Sessions und Logs derselben Plattform (Quiz aus der letzten Session, Stärke aus eigenen Werten, Coverage aus dem Training) und an die kuratierte Anatomie-KB mit Biomechanik und Coaching Notes. Ein Nachbarprodukt könnte eine Body-Map kopieren, aber nicht diese Verankerung in echtem Trainingsdaten- und KB-Material.

## Operating Context

- Zwei gleichrangige Oberflächen (Owner-Entscheid 2026-12-05): die installierbare PWA (`learn-vos.web.app`, Firebase Hosting) und der Learn-Tab in der Fitness-App; beide nutzen dieselbe View-Quelle `src/views/Learn` (Alias `@learn`), `apps/learn` ist nur die Standalone-Shell.
- Deutschsprachige UI; Sprache der Muskelnamen umschaltbar de/en/lat über den geteilten Fitness-Settings-Store (`#settings`, Alias `#setup`).
- Anmeldung per Google (Firebase Auth); Local-Mode für lokale Entwicklung.
- Backend-Endpunkte für Übungen/Katalog/Teaching/Session über Proxy; im Firebase-Modus Firestore als DB.
- Anatomie-Teaching aus der Anatomie-KB (`kb/anatomy_teaching` → `/exercise/:id/teaching`); BodyParts3D-Meshes unter `public/anatomy/bp3d/` mit CC-BY-4.0-Attribution (DBCLS).
- Vier View-Modi: `library` (durchsuchbare Übungsliste + Anatomie-Detail), `explorer` (2D-Body-Map mit 70+ klickbaren Muskelregionen; 3D-Mesh-Viewer), `quiz` (Flashcards zu den Übungen der letzten Session, bis zu 8 Übungen), `strength` (1RM-Stärke-Matrix).

## Capabilities and Constraints

Bestätigte Funktion: Übungs-Bibliothek mit Suche und „Zuletzt trainiert"-Chips; Anatomie-Detail je Übung (Muskelgruppen, Coaching Notes, Biomechanik); 2D/3D-Body-Explorer; Anatomie-Quiz aus der letzten Session; 1RM-Stärke-Matrix; Muskelsprachen-Umschaltung; Google-Login; offline installierbare PWA (Workbox-Precache, autoUpdate).

Dauerhafte Constraints:

- **Keine dynamischen Imports** (`React.lazy()`/Laufzeit-`import()` sind repo-weit verboten, Owner-Regel); three.js und Loader statisch — größeres Bundle bewusst akzeptiert.
- **Eine React-Runtime**: Dedupe von `react`/`react-dom`/`firebase` in der Vite-Config ist Pflicht; ein doppelter Dispatcher ließ die installierte PWA crashen (Installations-Audit 2026-12-04, `docs/APP-INSTALLATION-AUDIT.md`).
- **Nur `fit-*`-Tokens**; Nordic-Theme direkt aus der Fitness-Quelle importiert — eine Quelle, kein Drift.
- **Eine View-Quelle**: Views liegen in `src/views/Learn` der Fitness-App; `apps/learn` ist nur die PWA-Shell. Keine zweite Learn-View pflegen.
- **KB-generierte Daten**: `src/data/bp3dMap.json` entsteht per `build:kb-data`/`build:bp3d-map` aus der KB, nie per Handkopie.
- **Bekannte 3D-Lücke**: BodyParts3D-Upstream deckt ~46 Muskeln ab; Abs/Lat/Rotator-Cuff fehlen (offener Punkt, siehe NEXT.md).
- **Release nur über den etablierten Weg**: Branch → PR gegen `master` → Org-Bot/CI-Deploy; keine manuellen Publishes.

## Brand Commitments

- Name **Learn**; Icon: Lucide `GraduationCap` (explizit nicht die Hantel).
- Akzentfarbe `#fb923c`; vos-changelog App-ID `learn`.
- Nordic-Theme (`data-theme="nordic"`), geteilt mit Fitness.
- Deutschsprachige UI.

## Evidence on Hand

- Kuratierte Anatomie-KB: Teaching-YAMLs (Biomechanik, Coaching Notes) über den Teaching-Endpoint; BP3D-Map aus der KB-Registry generiert.
- Übungskatalog und echte Sessions/Logs aus dem VitalOS-System (Quelle für Quiz, Stärke-Matrix, Coverage).
- BodyParts3D-OBJ-Meshes (CC BY 4.0, DBCLS — Attribution muss erhalten bleiben).
- `docs/MUSCLE_COVERAGE_REPORT.md` — Muskel-Abdeckung aus realem Training.
- Installations-Audit 2026-12-04 (`docs/APP-INSTALLATION-AUDIT.md`): Chromium-Installierbarkeit und laufender Google-Login verifiziert, React-Dedupe-Fix dokumentiert.
- Keine Testimonials, Nutzerzahlen oder Benchmarks vorhanden — nicht erfinden.

## Product Principles

1. **Nachschlagen zuerst.** Der schnellste Weg von der Übung zu Muskeln und Biomechanik gewinnt; Quiz und Stärke-Matrix sind Ergänzung.
2. **Eine Quelle mit Fitness.** Views, Theme, Tokens und Settings kommen aus der Fitness-App — Learn pflegt keine eigene Anatomie-UI.
3. **Trainingsverankerte Wahrheit.** Anatomie-Antworten beruhen auf der kuratierten KB und echten Trainingsdaten, nicht auf generischem Atlas-Material.
4. **Beide Oberflächen gleichrangig.** Installierte PWA und Fitness-Tab bleiben funktional identisch; Installierbarkeit ist First-Class-Anforderung.
5. **Stabilität vor Bundle-Größe.** Statische Imports, eine React-Runtime — eine funktionierende installierte App schlägt ein optimiertes Bundle.
