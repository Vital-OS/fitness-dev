import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

// Minimaler localStorage-Mock (node:test läuft ohne DOM)
function installLocalStorage() {
  const map = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k),
      key: (i) => Array.from(map.keys())[i] ?? null,
    },
  };
  Object.defineProperty(globalThis.window.localStorage, "length", { get: () => map.size });
  return map;
}

let store;
beforeEach(async () => {
  installLocalStorage();
  store = await import("./sessionRuntimeStore.js");
  store.setSessionRuntimeScope(null);
});

test("F07: Drafts liegen im nutzer-scoped Key, nicht im globalen", () => {
  store.setSessionRuntimeScope("userA");
  store.saveSessionRuntimeDraft("2026-12-04", { exercises: [] }, null, { syncState: "queued" });
  const ls = globalThis.window.localStorage;
  const keys = Array.from({ length: ls.length }, (_, i) => ls.key(i));
  assert.ok(keys.some((k) => k === "fitness-session-runtime-v1::userA"), `scoped key fehlt: ${keys}`);
  assert.ok(!keys.includes("fitness-session-runtime-v1"), "globaler Key darf nicht beschrieben werden");
});

test("F07: Nutzerwechsel trennt Drafts strikt — userB sieht userA-Drafts nicht", () => {
  store.setSessionRuntimeScope("userA");
  store.saveSessionRuntimeDraft("2026-12-04", { exercises: [{ name: "A" }] }, null, { syncState: "queued" });
  store.setSessionRuntimeScope("userB");
  assert.equal(store.listPendingSessionRuntimeDrafts().length, 0, "fremde Drafts sichtbar!");
  assert.equal(store.getSessionRuntimeDraft("2026-12-04", null), null);
  store.setSessionRuntimeScope("userA");
  assert.equal(store.listPendingSessionRuntimeDrafts().length, 1, "eigene Drafts nach Wechsel verloren");
});

test("F07: Logout (scope null) legt fremde Drafts nicht offen", () => {
  store.setSessionRuntimeScope("userA");
  store.saveSessionRuntimeDraft("2026-12-04", { exercises: [] }, "s1", { syncState: "queued" });
  store.setSessionRuntimeScope(null);
  assert.equal(store.listPendingSessionRuntimeDrafts().length, 0);
  assert.equal(store.getSessionRuntimeDraft("2026-12-04", "s1"), null);
});

test("F07: clearAllSessionRuntimeDrafts räumt alle Scopes auf", () => {
  store.setSessionRuntimeScope("userA");
  store.saveSessionRuntimeDraft("2026-12-04", { exercises: [] }, null, { syncState: "local" });
  store.setSessionRuntimeScope("userB");
  store.saveSessionRuntimeDraft("2026-12-05", { exercises: [] }, null, { syncState: "queued" });
  store.clearAllSessionRuntimeDrafts();
  store.setSessionRuntimeScope("userA");
  assert.equal(store.listPendingSessionRuntimeDrafts().length, 0);
  store.setSessionRuntimeScope("userB");
  assert.equal(store.listPendingSessionRuntimeDrafts().length, 0);
});

test("queuet Draft bleibt über listPending erhalten (Sync-Retry-Grundlage)", () => {
  store.setSessionRuntimeScope("userA");
  store.saveSessionRuntimeDraft("2026-12-04", { exercises: [] }, "s1", { syncState: "queued" });
  store.saveSessionRuntimeDraft("2026-12-04", { exercises: [] }, null, { syncState: "synced" });
  const pending = store.listPendingSessionRuntimeDrafts();
  assert.equal(pending.length, 1);
  assert.equal(pending[0].sessionId, "s1");
  assert.equal(pending[0]._runtime.queued, true);
});
