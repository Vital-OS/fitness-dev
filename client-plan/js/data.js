// Firebase-Schicht — exakt auf den bestehenden Org-Verträgen (keine neuen Collections):
//   Pläne      fitness/{uid}/macrocycles/{planId}           (Klient liest `published`, plan-dev publishMacrocycle)
//   Abschlüsse fitness/{uid}/macrocycles/{planId}/completions/{date}  (regeln: owner frei; Shape wie completeRoutine + doneExerciseIds)
//   Seen       fitness/{uid}/macrocycles/{planId}/receipts/v{n}      (wie plan-dev markPlanRead)
//   Feedback   planResponses/{uid}/plans/{planId}/versions/v{n}[/entries] (Regeln in ~/vitalos/firestore.rules)
import { db, auth, googleProvider } from './firebase.js';
import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, serverTimestamp,
} from 'firebase/firestore';
import {
  onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut,
} from 'firebase/auth';

export const onAuth = (fn) => (auth ? onAuthStateChanged(auth, fn) : (fn(null), () => {}));
export const signOutClient = () => (auth ? signOut(auth) : Promise.resolve());

// Popup zuerst; blockiert → Redirect (wie fitness-dev src/lib/db/firestore/core.js signIn()).
export async function signInGoogle() {
  if (!auth || !googleProvider) throw new Error('Firebase nicht konfiguriert');
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (error) {
    if (error?.code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, googleProvider);
      return;
    }
    throw error;
  }
}

// Der veröffentlichte, vom Coach zugewiesene Plan des Klienten (Self-Service-Entwürfe ausgenommen).
export async function loadPlan(uid) {
  const snap = await getDocs(collection(db, 'fitness', uid, 'macrocycles'));
  const timeOf = (v) => (v?.toDate ? v.toDate().getTime() : Date.parse(v ?? '') || 0);
  const plans = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((p) => p.status === 'published' && p.published && p.coachUid && p.coachUid !== uid)
    .sort((a, b) => timeOf(b.published?.at ?? b.publishedAt ?? b.updatedAt) - timeOf(a.published?.at ?? a.publishedAt ?? a.updatedAt));
  return plans[0] ?? null;
}

export async function loadCompletions(uid, planId) {
  const snap = await getDocs(collection(db, 'fitness', uid, 'macrocycles', planId, 'completions'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Ein Tag = ein Doc (id = Datum): offline-fähig, idempotent, und für plan-dev
// als Abschluss zählbar (routineId/completedAt wie completeRoutine).
export async function saveDay(uid, planId, routine, dateKey, doneExerciseIds) {
  const ref = doc(db, 'fitness', uid, 'macrocycles', planId, 'completions', dateKey);
  await setDoc(ref, {
    routineId: routine?.id ?? null,
    date: dateKey,
    doneExerciseIds,
    completedAt: new Date().toISOString(),
  });
}

// Gesehen-Marker — identisch zu plan-dev markPlanRead (exists-Check, ISO-Zeit).
export async function markPlanRead(uid, planId, version) {
  const n = Number(version);
  if (!Number.isInteger(n) || n < 1) return false;
  const ref = doc(db, 'fitness', uid, 'macrocycles', planId, 'receipts', `v${n}`);
  try {
    if ((await getDoc(ref)).exists()) return true;
    await setDoc(ref, { planId, version: n, readAt: new Date().toISOString() });
    return true;
  } catch {
    return false;
  }
}

// Ausdrückliche Empfangsbestätigung der Version (planResponses, V3-Vertrag).
// Schlägt fehl, wenn die Version nicht freigegeben ist — Aufrufer behandelt still.
export async function confirmReceipt(uid, planId, version) {
  const ref = doc(db, 'planResponses', uid, 'plans', planId, 'versions', `v${version}`);
  await setDoc(ref, { readerUid: uid, readAt: serverTimestamp() });
}

// Kurze Rückmeldung des Klienten zu dieser Version (≤ 2000 Zeichen, unveränderlich).
export async function sendNote(uid, planId, version, body) {
  const ref = collection(db, 'planResponses', uid, 'plans', planId, 'versions', `v${version}`, 'entries');
  await addDoc(ref, {
    body: String(body).slice(0, 2000),
    senderUid: uid,
    senderRole: 'client',
    createdAt: serverTimestamp(),
  });
}
