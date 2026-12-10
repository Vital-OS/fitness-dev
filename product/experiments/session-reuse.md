# Experiment — Nachtragen statt Live-Gym-Logging

Status: planned · #208 #210 · Epic #205

## Hypothesis
A prospective user understands that Fitness is for honest retrospective entry and can reuse previous values with less effort than retyping them.

## Protocol
- Three people, mobile browser, synthetic data only. Show product page; ask what this app is for before opening the compiled Session demo. Allow the public catalogue to finish loading before timing.
- Start timer at demo task: “Du hast heute nach dem Training Zeit zum Nachtragen. Übernimm die letzte Einheit, Satz 2 war 52,5 kg statt 50 kg, 8 Wiederholungen blieben gleich. Speichere heute.”
- Other sets remain unchanged. The previous session must still show 50 kg for set 2.
- Pass: at least 2/3 correctly describe retrospective logging and complete the task unaided within 60 seconds from task start. Do not silently include page comprehension time in the timer.
- Record device, viewport, duration, misunderstanding and errors anonymously. No actual user records in public repo.
- The compiled demo uses the original Session tab with an isolated, seeded prior session and the real Yuhonas device mirror. Load the sample via “Beispiel übernehmen”; saved sessions are in memory. The static atlas alone is not the Session test. This is not a test of live app, sync, account or actual plan contract; those are covered by #157/#172.

| ID | Purpose understood | Time (s) | Correct | Notes |
| --- | --- | --- | --- | --- |
| T1 | — | — | — | — |
| T2 | — | — | — | — |
| T3 | — | — | — | — |

Decision: improve the messaging/flow if gate fails; if passes, use findings in existing benchmark issues. No results yet.
