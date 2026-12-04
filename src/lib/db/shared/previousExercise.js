import { matchesTrendExercise } from './progressTrend.js';

// Same-day sessions are eligible only when timestamps establish their order.
export function previousExerciseEntries(sessions, beforeDate, currentSession = null) {
  const timestamp = s => Date.parse(s?.saved_at?.toDate?.()?.toISOString() || s?.saved_at || '');
  const id = s => s?.id ?? s?.session_id ?? null;
  const currentTime = timestamp(currentSession);
  return (Array.isArray(sessions) ? sessions : [])
    .filter((session) => {
      if (!session?.date) return false;
      if (session.date < beforeDate) return true;
      if (session.date > beforeDate || id(session) === id(currentSession)) return false;
      const sessionTime = timestamp(session);
      return Number.isFinite(currentTime) && Number.isFinite(sessionTime) && sessionTime < currentTime;
    })
    .slice().sort((a, b) => b.date.localeCompare(a.date) || (timestamp(b) - timestamp(a) || 0))
    .flatMap((session) => (Array.isArray(session.exercises) ? session.exercises : [])
      .filter(Boolean).map((exercise) => ({ ...exercise, date: session.date, sourceSessionId: id(session), sourceBlock: session.block || session.trainingsart || '' })));
}

export function previousExerciseFor(entries, exercise) {
  return (Array.isArray(entries) ? entries : []).find((entry) => matchesTrendExercise(entry, exercise)) || null;
}
