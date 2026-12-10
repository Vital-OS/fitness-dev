# Fitness Centre — Product index

Status: product structure draft · 2026-12-10 · Epic #205

Canonical product definition: [../PRODUCT.md](../PRODUCT.md). This file is a navigation layer, not a second product strategy.

## User journey
Nach dem Training: Plan übernehmen oder manuell nachtragen → tatsächliche Sätze und Wiederholungen speichern → Verlauf und Muskelabdeckung verstehen → beim nächsten Training wieder auf die Historie zurückgreifen.

The Session contract in [AGENTS.md](../AGENTS.md) is binding: retrospective journal, no compulsory live set logging or timer. The documented capabilities also include endurance, exercise atlas, Learn, Coach Inbox and weekly review. Availability on each deployment surface requires separate verification.

## Ownership
- Fitness: journal, history, analysis, learning, client-facing plan consumption.
- Plan: editor, program logic and training apps according to [PLAN-OWNERSHIP.md](../docs/PLAN-OWNERSHIP.md).
- Coach: assigned program versions, client selection and feedback; #155.
- Journal/VitalOS: shared Smart Logging foundation and shell; no parallel data world.

The root product brief and AGENTS have conflicting historical wording about 6Pack ownership; follow the current explicit Plan ownership document and verify resolved checkout before technical work. This PR changes no app code.

## Product artefacts
- [Roadmap](ROADMAP.md)
- [Free/Premium hypothesis](FREE-PREMIUM.md)
- [Experiment: retrospective entry](experiments/session-reuse.md)
- [Public product page](../docs/product/index.html)
- [Live atlas and original Session demo](../docs/demo/index.html)
