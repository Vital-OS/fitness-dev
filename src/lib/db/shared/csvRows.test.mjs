import { test } from "node:test";
import assert from "node:assert/strict";
import { CSV_HEADER, sessionToCsvRows, toCsv } from "./csvRows.js";

// F01/#158: CSV-Export — alle Sessions pro Tag, ein Row pro Satz

test("setsArray wird pro Satz ausgerollt (Zusatzsessions + Satzdetails)", () => {
  const sess = {
    id: "abc",
    block: "Push",
    effort: "7",
    exercises: [{ name: "Bankdrücken", note: "schwer", setsArray: [
      { reps: "10", weight: "60", setType: "warmup" },
      { reps: "8", weight: "70", setType: "normal", rir: "2" },
      { reps: "6", weight: "75", setType: "failure", rir: "0" },
    ] }],
  };
  const rows = sessionToCsvRows("2026-12-04", sess);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map((r) => [r.set_index, r.set_type, r.rir, r.reps, r.weight]), [
    [1, "warmup", "", "10", "60"],
    [2, "normal", "2", "8", "70"],
    [3, "failure", "0", "6", "75"],
  ]);
  assert.ok(rows.every((r) => r.date === "2026-12-04" && r.session_id === "abc" && r.block === "Push" && r.effort === "7" && r.note === "schwer"));
});

test("Legacy-Übung ohne setsArray → eine Row mit sets/reps/weight-Feldern", () => {
  const rows = sessionToCsvRows("2026-12-04", { exercises: [{ name: "Laufen", reps: "30", weight: "", note: "" }] });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].reps, "30");
  assert.equal(rows[0].set_type, "normal");
});

test("kanonische Tages-Session (id null) → leere session_id-Spalte", () => {
  const rows = sessionToCsvRows("2026-12-04", { id: null, exercises: [{ name: "X", setsArray: [{ reps: "5", weight: "20" }] }] });
  assert.equal(rows[0].session_id, "");
});

test("toCsv: Header + Quoting (Quotes verdoppelt, Zeilenumbrüche gekapselt)", () => {
  const rows = sessionToCsvRows("2026-12-04", { exercises: [{ name: 'Satz "A"\nmit Umbruch', setsArray: [{ reps: "5", weight: "20" }] }] });
  const csv = toCsv(rows);
  const lines = csv.split("\n");
  assert.deepEqual(lines[0].split(","), CSV_HEADER.map((h) => `"${h}"`));
  assert.ok(csv.includes('"Satz ""A""\nmit Umbruch"'), "Quotes müssen verdoppelt werden");
});

test("mehrere Sessions am selben Tag bleiben unterscheidbar", () => {
  const a = sessionToCsvRows("2026-12-04", { id: null, exercises: [{ name: "Kraft", setsArray: [{ reps: "5", weight: "100" }] }] });
  const b = sessionToCsvRows("2026-12-04", { id: "s2", exercises: [{ name: "Cardio", setsArray: [{ reps: "30", weight: "" }] }] });
  assert.equal(a[0].session_id, "");
  assert.equal(b[0].session_id, "s2");
  assert.equal(a[0].exercise, "Kraft");
  assert.equal(b[0].exercise, "Cardio");
});
