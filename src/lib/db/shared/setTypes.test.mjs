import { test } from "node:test";
import assert from "node:assert/strict";
import { SET_TYPES, nextSetType, normalizeSetType, isWorkSet, normalizeRir } from "./setTypes.js";
import { countLoggedSets } from "./muscleSetVolume.js";

test("nextSetType zyklisch: normal → warmup → drop → failure → normal", () => {
  assert.equal(nextSetType("normal"), "warmup");
  assert.equal(nextSetType("warmup"), "drop");
  assert.equal(nextSetType("drop"), "failure");
  assert.equal(nextSetType("failure"), "normal");
  assert.equal(nextSetType(undefined), "warmup", "Default normal");
  assert.equal(nextSetType("kaputt"), "warmup", "Unbekannt wird als normal gelesen");
  assert.deepEqual(SET_TYPES, ["normal", "warmup", "drop", "failure"]);
});

test("normalizeSetType: unbekannt/leer → normal", () => {
  assert.equal(normalizeSetType("failure"), "failure");
  assert.equal(normalizeSetType(""), "normal");
  assert.equal(normalizeSetType(null), "normal");
  assert.equal(normalizeSetType("Warmup"), "normal", "Großschreibung ist kein gültiger Typ");
});

test("isWorkSet: normal + failure zählen, warmup + drop nicht", () => {
  assert.equal(isWorkSet({ setType: "normal" }), true);
  assert.equal(isWorkSet({ setType: "failure" }), true);
  assert.equal(isWorkSet({ setType: "warmup" }), false);
  assert.equal(isWorkSet({ setType: "drop" }), false);
  assert.equal(isWorkSet({}), true, "Default ist Arbeitssatz");
});

test("normalizeRir: 0 ist gültig, leer/kaputt → null (unbekannt)", () => {
  assert.equal(normalizeRir("0"), "0");
  assert.equal(normalizeRir("3"), "3");
  assert.equal(normalizeRir("2,5"), "2.5");
  assert.equal(normalizeRir(""), null);
  assert.equal(normalizeRir(null), null);
  assert.equal(normalizeRir(undefined), null);
  assert.equal(normalizeRir("-1"), null);
  assert.equal(normalizeRir("abc"), null);
});

test("countLoggedSets: failure zählt voll, warmup nicht, reiner Drop-Block = 1", () => {
  const ex = (setsArray) => ({ setsArray });
  const s = (setType, reps = "8", weight = "60") => ({ setType, reps, weight });
  // 3 normale + 1 failure = 4 Arbeitssätze
  assert.equal(countLoggedSets(ex([s("normal"), s("normal"), s("failure"), s("normal")])), 4);
  // warmup zählt nicht mit
  assert.equal(countLoggedSets(ex([s("warmup"), s("normal")])), 1);
  // drop zählt nicht extra, aber der Block zählt als 1
  assert.equal(countLoggedSets(ex([s("normal"), s("drop"), s("drop")])), 1);
  // nur warmup → 0
  assert.equal(countLoggedSets(ex([s("warmup")])), 0);
  // RIR-Attribut stört nicht
  assert.equal(countLoggedSets(ex([{ setType: "failure", reps: "1", weight: "100", rir: "0" }])), 1);
});
