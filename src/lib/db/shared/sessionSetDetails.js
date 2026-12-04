// Actual set metadata, independent of planned RIR and historical prescriptions.
export function setKind(set = {}) {
  const raw = String(set.setType || '').toLowerCase();
  if (/^warm[-_ ]?up$/.test(raw)) return 'warmup';
  if (raw === 'drop' || (!raw && set.drop === true)) return 'drop';
  return raw || 'normal';
}

export function actualRir(value) {
  if (value == null || String(value).trim() === '') return null;
  if (!/^\d+$/.test(String(value).trim())) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

export function hasSetValues(set = {}) {
  return [set.reps, set.weight].some(v => v != null && String(v).trim() !== '');
}

// Copy only the training values and the structural kind, never actual effort.
export function copySetValues(set = {}) {
  const kind = setKind(set);
  return { reps: String(set.reps ?? ''), weight: String(set.weight ?? ''), ...(kind !== 'normal' ? { setType: kind } : {}) };
}

export function historySets(previous) {
  if (!previous) return [];
  const rows = Array.isArray(previous.setsArray) && previous.setsArray.length ? previous.setsArray
    : Array.isArray(previous.sets) && previous.sets.length ? previous.sets
    : hasSetValues(previous) ? Array.from({ length: Math.min(20, Math.max(1, parseInt(previous.sets, 10) || 1)) }, () => ({ reps: previous.reps, weight: previous.weight })) : [];
  return rows.filter(s => s && hasSetValues(s)).map(s => ({
    ...copySetValues(s), rir: actualRir(s.rir), failure: typeof s.failure === 'boolean' ? s.failure : null,
  }));
}

// Compare ordinal within the same set kind; never imply an unmatched row is a previous set.
export function previousSetForRow(current, index, previous = []) {
  const kind = setKind(current[index]);
  const ordinal = current.slice(0, index).filter(s => setKind(s) === kind).length;
  return (previous || []).filter(s => setKind(s) === kind)[ordinal] || null;
}

export function formatSetValues(set) {
  if (!set || !hasSetValues(set)) return '—';
  const reps = String(set.reps ?? '').trim();
  const weight = String(set.weight ?? '').trim();
  return (reps ? reps + ' Wdh.' : 'Wdh. offen') + (weight === '' ? ' · Last offen' : ' @ ' + weight + ' kg');
}

export function setKindLabel(set) {
  const kind = setKind(set);
  return ({ normal: 'Arbeit', warmup: 'Warm-up', drop: 'Drop' })[kind] || kind;
}

export function previousSummary(previous) {
  const rows = historySets(previous);
  if (!rows.length) return 'Keine Satzwerte';
  const first = rows[0];
  const equal = rows.every(s => s.reps === first.reps && s.weight === first.weight && setKind(s) === setKind(first));
  if (equal && setKind(first) === 'normal') return rows.length + ' × ' + formatSetValues(first);
  return rows.length + ' Sätze · ' + rows.slice(0, 3).map(s => (setKind(s) !== 'normal' ? setKindLabel(s) + ' ' : '') + formatSetValues(s)).join(' / ') + (rows.length > 3 ? ' …' : '');
}

export function fillPreviousValues(current = [], previous = []) {
  let changed = false;
  const next = current.map((s, i) => {
    const p = previousSetForRow(current, i, previous);
    if (!p) return s;
    const reps = s.reps == null || s.reps === '' ? p.reps : s.reps;
    const weight = s.weight == null || s.weight === '' ? p.weight : s.weight;
    if (reps !== (s.reps ?? '') || weight !== (s.weight ?? '')) changed = true;
    return { ...s, reps, weight };
  });
  return changed ? next : null;
}
