# Kit — „Mein Training" (vos-training.web.app)

Das Design-Dokument dieser App: Richtung, Palette, Typo, Komponenten und jede
Abkehr von der Methode mit Begründung. Konzept & Jobs-Map: `../docs/DESIGN.md`.

## Richtung

Ruhig und premium statt bunt und laut. Die App IST der Plan des Klienten: ein
Screen pro Moment, große Ziele (Studio: eine Hand, schweißige Finger, 40+),
keine Status-Nummern die schreien. VitalOS-Markenfarben: Teal, Sage/Forest,
dezent Gold.

## Palette — EINE, dunkel, gepinnt

| Token | Wert | Rolle |
|---|---|---|
| `--bg` | `#0c1211` | Grundfläche (Tiefwald-Tinte) |
| `--surface` | `#141c19` | Karten |
| `--surface-2` | `#1b2620` | angehoben, Eingaben |
| `--ink` | `#e6f0ea` | Haupttext |
| `--ink-2` | `#9fb6aa` | Sekundärtext |
| `--line` | `#26332d` | Haarlinien |
| `--accent` | `#35c2ac` | **Aktion**: alles Druckbare/Gewählte |
| `--accent-ink` | `#06201b` | Text auf Akzent |
| `--gold` | `#d9b678` | **Status** »erledigt« (Gold-Antik) |
| `--danger` | `#e08b7c` | Fehler (entsättigt) |

**Warum dunkel gepinnt (kein zweites Set):** Studio & Abend, OLED, iOS-Statusleiste
(`black-translucent`), und ein Set = keine Drift-Fehler zwischen zwei Paletten.
Die Kit-Struktur (tokens.css) hält ein zweites Set später ohne Umbau bereit —
Begründung und Messwerte stehen dann hier.

**Warum Gold für »erledigt«:** Aktion und Status teilen nie eine Farbe — Teal
heißt »drück mich«, Gold heißt »geschafft«. Gold-Antik (nicht Amber-Alarm) liest
sich als Prämie, nicht als Warnung.

Gemessen (scripts/color.py der ui-design-Methode, 2026-12-09):
`--ink`/`--bg` 16.2:1 · `--ink`/`--surface` 14.9:1 · `--ink-2`/`--surface-2` 7.3:1 ·
`--accent`/`--bg` 8.5:1 · `--accent-ink`/`--accent` 7.7:1 · `--gold`/`--surface` 9.0:1 ·
`--danger`/`--surface` 6.7:1 · Haarlinie `--line`/`--bg` 1.44:1 (Gruppierung, bewusst dezent).

Status ist nie nur Farbe: Der Übungskreis trägt Häkchen **und** das Meta-Wort
»erledigt« (Form + Wort + Füllung). Washes entstehen per `color-mix()` aus dem
Token selbst — der OKLCH-Halt kann nicht driften.

## Typografie

System-Stack (offline-first: keine Webfonts, kein Flash, kein Caching-Problem im
Kellerfunkloch). Skala: 13/15/17/22/28. Basis 16 px (iOS zoomt sonst). Titel 700,
Fließtext 400 — Gewicht ist kein zweiter Zustands-Träger.

## Radien, Bewegung, Ebenen

8 px an Buttons/Eingaben (Owner-Präferenz »8 px corners in the app«), 12 px Karten,
Pill **nur** für Tags/Labels — eine Pill ist im App-Inneren niemals ein Button.
Bewegung 120/200 ms, ease-out; `prefers-reduced-motion` schaltet alles stromlos.
Elevation über Flächen-Stufen statt Schatten (dunkles Theme).

## Komponenten (kit.css)

- `btn-primary/secondary` — eine Primäraktion pro Screen; Quiet nur Icon-Buttons (Allow-List, `iconbtn`).
- `exrow` — Übungskarte als `<button aria-pressed>`; erledigt = Gold-Rand + Wash + Häkchen + Wort.
- `check` — 48-px-Kreis innerhalb der Übungskarte (kein separates 20-px-Ziel).
- `tabs` — 2 Einträge (Heute/Plan); der aktive Tab ist neutral (`--ink`), der Akzent handelt.
- `sheet` — natives `<dialog class="sheet">` (Top-Layer, Esc), Close-Kopf via `iconbtn`.
- `banner` — Offline-Hinweis, dezent, verdeckt nichts.
- `progress` — Balken; Breite setzt JS per CSSOM (CSP ohne Inline-Style).
- `state` — Leer-/Ladezustände; leere Zustände borgen die Typo der gefüllten, nie Rang/Zahl.

## Abkehrungen von der Methode

- **Artboards = Demo-Modus.** `?demo` rendert dieselben Screens mit Fixture-Plan
  ohne Konto — der Review-Walkthrough läuft auf dem Telefon ohne Login. Die
  Methode verlangt Artboards ohne Build/Server; hier ist die gebaute App selbst
  der Katalog (statische App, kein Server, keine Keys im Demo-Pfad).
- **Fokus-Ring am Screen-Root** statt global auf jedem Element: Screens sind
  linear, es gibt nur eine Fokus-Spur pro Screen; interaktive Kit-Klassen tragen
  ihren eigenen `:focus-visible`-Ring.
- Constraint bewusst NICHT umgesetzt: `--danger`/`--gold` Kontrast zueinander
  nie gleichzeitig nebeneinander auf einer Fläche benutzt (getrennte Screens).

## Floor

Unterststützte Breite 320 px (`--maxw` 560 px zentriert, `100dvh`, safe-area
unten für die Tab-Bar). Geprüft bei 390 und 320.
