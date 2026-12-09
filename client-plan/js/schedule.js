// Pure Plan-Logik — bewusst frei von Firebase: testbar ohne Netz (tests/schedule.test.mjs).
// Verträge: routines aus `published` (plan-dev PlanCard: label, weekdays 0=Mo…6=So, order,
// exercises[].name / target_sets / templateSets[].reps|weight), Completions aus
// fitness/{uid}/macrocycles/{planId}/completions ({routineId, date, doneExerciseIds, completedAt}).

export const WEEKDAY_LABELS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const WEEKDAY_FULL = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

const pad = (n) => String(n).padStart(2, '0');
export const localDay = (value = new Date()) => {
  const d = value instanceof Date ? value : new Date(value);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
// Montag = 0 … Sonntag = 6 (wie plan-dev weekSchedule.js)
export const weekdayIndex = (d = new Date()) => (d.getDay() + 6) % 7;
export const weekdayLabel = (i) => WEEKDAY_LABELS[((i % 7) + 7) % 7] ?? '';
export const weekdayFull = (i) => WEEKDAY_FULL[((i % 7) + 7) % 7] ?? '';

export const routinesOf = (plan) => [...(plan?.published?.routines ?? [])].sort(
  (a, b) => (a.order ?? 0) - (b.order ?? 0) || 0,
);

export const versionOf = (plan) => {
  const n = Number(plan?.published?.version ?? plan?.headVersion ?? 1);
  return Number.isInteger(n) && n >= 1 ? n : 1;
};

const completionDate = (c) => c?.date ?? (c?.completedAt ? localDay(c.completedAt) : null);
const forRoutine = (completions, routineId) =>
  (completions ?? []).filter((c) => (c.routineId ?? c.routine_id) === routineId);

// Heute (lokal) erledigt? — verträgt sich mit plan-devs completeRoutine-Docs (completedAt ohne date).
export const isDoneOn = (completions, routineId, dateKey = localDay()) =>
  forRoutine(completions, routineId).some((c) => completionDate(c) === dateKey);

// Getippte Übungen des Tages (aus unserem eigenen Tages-Doc).
export const doneIdsOn = (completions, routineId, dateKey = localDay()) => {
  const doc = forRoutine(completions, routineId).find((c) => c.date === dateKey);
  return Array.isArray(doc?.doneExerciseIds) ? doc.doneExerciseIds : [];
};

const nextUpcoming = (scheduled, todayIdx, now = new Date()) => {
  for (let i = 1; i <= 7; i++) {
    const day = (todayIdx + i) % 7;
    const routine = scheduled.find((r) => r?.weekdays?.includes(day));
    if (routine) return { routine, weekday: day, inDays: i };
  }
  return null;
};

// Die eine Einheit, die »Heute« zeigt — Kalender-first, sonst Rotationsmodell
// (completions.length % routines.length, wie plan-dev getMacrocycle nextRoutineIndex).
export function todaySession(plan, completions, now = new Date()) {
  const routines = routinesOf(plan);
  if (!routines.length) return { state: 'none' };
  const key = localDay(now);
  const wd = weekdayIndex(now);
  const scheduled = routines.filter((r) => Array.isArray(r.weekdays) && r.weekdays.length > 0);

  if (scheduled.length) {
    const todays = scheduled.filter((r) => r.weekdays.includes(wd));
    if (todays.length) {
      const open = todays.find((r) => !isDoneOn(completions, r.id, key));
      if (open) return { state: 'open', routine: open };
      return { state: 'done', routine: todays.find((r) => isDoneOn(completions, r.id, key)) ?? todays[0], next: nextUpcoming(scheduled, wd, now) };
    }
    const next = nextUpcoming(scheduled, wd, now);
    return next
      ? { state: 'rest', routine: next.routine, weekday: next.weekday, inDays: next.inDays }
      : { state: 'none' };
  }
  const idx = (completions ?? []).length % routines.length;
  return { state: 'open', routine: routines[idx], rotation: true };
}

// Satz-Anzeige: "3 × 10 · 40 kg" aus templateSets, sonst "3 Sätze" (wie plan-dev PlanCard).
export function setsSummary(ex = {}) {
  const sets = Array.isArray(ex.templateSets) && ex.templateSets.length ? ex.templateSets : null;
  const count = sets ? sets.length : Number(ex.target_sets ?? ex.targetSets ?? 3) || 3;
  const first = sets ? sets[0] ?? {} : {};
  const reps = first.reps ?? first.targetReps ?? ex.target_reps;
  const weight = first.weight ?? ex.weight;
  let out = reps ? `${count} × ${reps}` : `${count} Sätze`;
  if (weight !== undefined && weight !== null && weight !== '') {
    out += ` · ${weight}${typeof weight === 'number' ? ' kg' : ''}`;
  }
  return out;
}

// Laufende Kalenderwoche seit Plan-Start (1-basiert), wenn ein Startdatum existiert.
export function currentWeek(plan, now = new Date()) {
  const start = plan?.published?.startDate ?? plan?.startDate ?? plan?.assignedAt ?? plan?.createdAt;
  if (!start) return null;
  const d = start?.toDate ? start.toDate() : new Date(start);
  if (Number.isNaN(d.getTime())) return null;
  const days = Math.floor((startOfDay(now) - startOfDay(d)) / 86400000);
  return Math.max(1, days / 7 < 0 ? 0 : Math.floor(days / 7) + 1);
}

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Kurzes Datum für die Kopfzeile: "Mi, 9. Dez"
export function headDate(now = new Date()) {
  const MONTHS = ['Jan', 'Feb', 'März', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  return `${WEEKDAY_LABELS[weekdayIndex(now)]}, ${now.getDate()}. ${MONTHS[now.getMonth()]}`;
}
