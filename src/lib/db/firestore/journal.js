/**
 * firestore/journal.js — Journal and HabitJournal CRUD for Firestore.
 */

import {
  collection,
  doc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from "firebase/firestore";
import { addDoc, setDoc, getDoc, getDocs } from "./offline.js";

import { db } from "../../../firebase.js";
import { todayISO } from "../shared/utils.js";
import { getUid } from "./core.js";
import { viaLocal } from "../../localBridge.js";

// ── Journal ───────────────────────────────────────────────────────────────────

// Weiche: ohne Firebase-Netz an die lokale Fitness-API; das Backend spiegelt nach Firestore.
// Habit-Journale bleiben (noch) nur Firestore.
export async function getJournal(date = todayISO()) {
  const loc = await viaLocal("GET", `/journal/entries?date=${date}`);
  if (loc.used) return loc.value?.entries || [];
  try {
    const q = query(
      collection(db, "fitness", getUid(), "journal"),
      where("date", "==", date),
      orderBy("time", "desc"),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    const q = query(
      collection(db, "fitness", getUid(), "journal"),
      where("date", "==", date)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.time || "").localeCompare(a.time || ""));
  }
}

export async function getJournalHistory(limitCount = 50) {
  const loc = await viaLocal("GET", `/journal/entries/history?limit=${Number(limitCount) || 50}`);
  if (loc.used) return loc.value?.entries || [];
  const q = query(
    collection(db, "fitness", getUid(), "journal"),
    orderBy("time", "desc"),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function saveJournal(date = todayISO(), text, tags = []) {
  // Doc-ID clientseitig vergeben (auch offline möglich): lokal und Firestore teilen sich dieselbe ID.
  const newRef = doc(collection(db, "fitness", getUid(), "journal"));
  const loc = await viaLocal("POST", "/journal/entries", { id: newRef.id, date, text: text.trim(), tags, time: new Date().toISOString() });
  if (loc.used) return { id: newRef.id };
  const ref = await addDoc(collection(db, "fitness", getUid(), "journal"), {
    date,
    text: text.trim(),
    tags,
    time: new Date().toISOString(),
    created_at: serverTimestamp(),
  });
  return { id: ref.id };
}

export async function updateJournal(id, text) {
  const loc = await viaLocal("PATCH", `/journal/entries/${encodeURIComponent(id)}`, { text: text.trim() });
  if (loc.used) return { ok: true };
  const ref = doc(db, "fitness", getUid(), "journal", id);
  await setDoc(ref, { text: text.trim(), updated_at: serverTimestamp() }, { merge: true });
  return { ok: true };
}

// ── HabitJournal ──────────────────────────────────────────────────────────────

export async function getHabitJournal(habitId, date) {
  const snap = await getDoc(
    doc(db, "fitness", getUid(), "habitJournals", `${habitId}_${date}`)
  );
  return snap.exists() ? snap.data() : null;
}

export async function getHabitJournalHistory(habitId) {
  const q = query(
    collection(db, "fitness", getUid(), "habitJournals"),
    where("habitId", "==", habitId),
    orderBy("date", "desc"),
    limit(20),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data());
}

export async function getAllHabitJournalsHistory(limitCount = 50) {
  const q = query(
    collection(db, "fitness", getUid(), "habitJournals"),
    orderBy("date", "desc"),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data(), type: "habit" }));
}

export async function getAllHabitJournalsForDate(date) {
  const q = query(
    collection(db, "fitness", getUid(), "habitJournals"),
    where("date", "==", date),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data(), type: "habit" }));
}

export async function saveHabitJournal(habitId, date, text) {
  const ref = doc(db, "fitness", getUid(), "habitJournals", `${habitId}_${date}`);
  await setDoc(ref, {
    habitId,
    date,
    text: text.trim(),
    updated_at: serverTimestamp(),
  }, { merge: true });
  return { ok: true };
}
