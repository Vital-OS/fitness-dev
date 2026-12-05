import { test } from "node:test";
import assert from "node:assert/strict";
import { formatPrevSummary, prevSetsFromHistory, progressSets } from "./utils.js";

// F01b/#159: Vorwert-Zusammenfassung

test("gleiche Sätze → ehrliches NxM", () => {
  const prev = { setsArray: [{ reps: "10", weight: "60" }, { reps: "10", weight: "60" }, { reps: "10", weight: "60" }] };
  assert.equal(formatPrevSummary(prev), "3×10 @ 60kg");
});

test("variable Sätze → Liste statt falschem NxM (10×60, 8×65, 6×70)", () => {
  const prev = { setsArray: [{ reps: "10", weight: "60" }, { reps: "8", weight: "65" }, { reps: "6", weight: "70" }] };
  assert.equal(formatPrevSummary(prev), "10@60, 8@65, 6@70");
});

test("Körpergewicht/fehlendes Gewicht → bw statt kg", () => {
  const prev = { setsArray: [{ reps: "8", weight: "" }, { reps: "8", weight: "" }] };
  assert.equal(formatPrevSummary(prev), "2×8 (bw)");
  const single = { setsArray: [{ reps: "12" }] };
  assert.equal(formatPrevSummary(single), "1×12 (bw)");
});

test("Warmups werden ausgeklammert und separat ausgewiesen", () => {
  const prev = { setsArray: [
    { reps: "15", weight: "20", setType: "warmup" },
    { reps: "8", weight: "60", setType: "normal" },
    { reps: "8", weight: "60", setType: "normal" },
  ] };
  assert.equal(formatPrevSummary(prev), "2×8 @ 60kg · +1 Warmup");
});

test("nur Warmups → nur Warmup-Hinweis", () => {
  const prev = { setsArray: [{ reps: "15", weight: "20", setType: "warmup" }] };
  assert.equal(formatPrevSummary(prev), "1 Warmup");
});

test("Legacy-Altformat (sets/reps/weight) → NxM", () => {
  assert.equal(formatPrevSummary({ sets: "4", reps: "5", weight: "80" }), "4×5 @ 80kg");
  assert.equal(formatPrevSummary({ sets: "3", reps: "12", weight: "" }), "3×12 (bw)");
  assert.equal(formatPrevSummary({}), "");
  assert.equal(formatPrevSummary(null), "");
});

test("prevSetsFromHistory bleibt kompatibel (variable Sätze 1:1)", () => {
  const prev = { setsArray: [{ reps: "10", weight: "60" }, { reps: "8", weight: "65" }] };
  assert.deepEqual(prevSetsFromHistory(prev), [{ reps: "10", weight: "60" }, { reps: "8", weight: "65" }]);
});

test("progressSets bleibt explizite Progression (kein Auto-Inkrement in Summary)", () => {
  const out = progressSets([{ reps: "8", weight: "60" }]);
  assert.equal(out[0].weight, "62.5");
  assert.equal(formatPrevSummary({ setsArray: [{ reps: "8", weight: "60" }] }), "1×8 @ 60kg", "Summary zeigt Ist-Werte, nicht Progression");
});
