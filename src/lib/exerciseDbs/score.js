// Übungssuche: Bewertung einer Anfrage gegen Namen/Aliase einer Übung.
// Rein (kein Browser-/IndexedDB-Zugriff), damit mit `node --test` prüfbar.
//
// Warum nicht einfach `includes`: "klimmzug" steckt nicht in "klimmzuege"
// (Plural + Umlautfaltung), und ein einzelnes passendes Wort ("machine")
// reichte früher für einen Treffer — "ROC-IT Pec Fly machine legs" stand dann
// bei "pull up machine" ganz oben. Jetzt wird wortweise (mit Stamm) verglichen,
// Teiltreffer rangieren weit unter vollständigen Treffern und werden von den
// Aufrufern ausgeblendet, sobald es vollständige gibt (pruneWeak).

export function fold(s) {
  return String(s || '').toLowerCase()
    // "fly’s" / "fly's" → "fly"; übrige Apostrophe weg (sonst bleibt ein loses "s" als Token)
    .replace(/['’`´]s\b/g, '').replace(/['’`´]/g, '')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim()
}

// Gröberer Stamm für den Wortvergleich: Umlaut-Digraphen zusammenziehen
// (klimmzuege → klimmzuge) und Plural-/Flexionsendung kappen (→ klimmzug).
// Wird auf Anfrage UND Namen gleich angewandt, muss also nicht "korrekt" sein.
export function stem(word) {
  let w = word.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')
  // y-Plural/Schreibvarianten: flys / flye / flyes → fly (Konsonant + y + s|e|es)
  w = w.replace(/([^aeiou]y)(es|s|e)$/, '$1')
  if (w.length > 5 && /(en|er|es)$/.test(w)) return w.slice(0, -2)
  if (w.length > 4 && /[esn]$/.test(w)) return w.slice(0, -1)
  // kurze Plurale: ups → up, rows → row, legs → leg (nicht: press, bus, abs-ähnliche mit ss/us/is)
  if (w.length >= 3 && /[^sui]s$/.test(w)) return w.slice(0, -1)
  return w
}

// Deutsch ↔ Englisch für die Wörter, die Übungen unterscheiden (Griff, Gerät, Muskel,
// Hantel). Nur echte Übersetzungen — keine Übungen zusammenlegen (chin ≠ klimmzug).
const TRANSLATIONS = [
  ['weit', 'wide', 'breit', 'broad'],
  ['eng', 'close', 'narrow', 'schmal'],
  ['griff', 'grip'],
  ['kabel', 'cable'],
  ['maschine', 'machine'],
  ['bizeps', 'biceps', 'bicep'],
  ['trizeps', 'triceps', 'tricep'],
  ['umgekehrt', 'reverse'],
  ['kurzhantel', 'dumbbell', 'kh'],
  ['langhantel', 'barbell', 'lh'],
  ['rudern', 'row'],
  ['kniebeuge', 'squat'],
]
const CANON = new Map()
for (const [target, ...others] of TRANSLATIONS) {
  const canon = stem(target)
  CANON.set(canon, canon)
  for (const o of others) CANON.set(stem(o), canon)
}
const canon = (w) => CANON.get(w) || w

function words(folded) {
  return folded.split(/[^a-z0-9]+/).filter(Boolean).map(stem).map(canon)
}

// Füllwörter fallen aus der Anfrage, sobald echte Wörter da sind.
const STOPWORDS = new Set(['an', 'am', 'im', 'in', 'mit', 'der', 'die', 'das', 'und', 'and', 'with', 'the', 'on', 'at', 'for', 'fuer', 'ohne'])
// Zu unspezifisch, um allein einen Teiltreffer zu tragen.
const GENERIC = new Set(['machine', 'maschine', 'geraet', 'uebung', 'exercise'].map(stem).map(canon))

// Ohne Trennzeichen, nur das Ende gestemmt: "hammer curls" → "hammercurl", "hammercurls" → "hammercurl".
// (Wörter einzeln zu stemmen ergäbe "hamm"+"curl" ≠ "hammercurl".)
const squash = (folded) => stem(folded.replace(/[^a-z0-9]/g, ''))

function matchToken(token, hayWords, hayFolded) {
  // 2 = Wortstamm gleich, 1 = Wortanfang / Teil eines Kompositums, 0 = nein
  if (hayWords.includes(token)) return 2
  if (token.length >= 3 && hayWords.some((w) => w.startsWith(token))) return 1
  // Kompositum ("Kabelzug" enthält "kabel"): erst ab 5 Zeichen, sonst "chin" ⊂ "machine"
  if (token.length >= 5 && hayFolded.includes(token)) return 1
  return 0
}

// Gleiche Skala wie früher (100/80/60/50; 55 = Phrase mitten im Kompositum), damit Katalog- und Mirror-Treffer
// in einer Rangliste sortierbar bleiben. Teiltreffer: 1–19.
export function scoreNames(query, names) {
  const qn = fold(query)
  if (!qn) return 0
  const hays = names.filter(Boolean).map(fold).filter(Boolean)
  if (hays.length === 0) return 0

  if (hays.some((h) => h === qn)) return 100
  // Dieselbe Übung, nur getrennt/zusammen geschrieben ("Hammer curls" = "Hammercurls", "Pull up" = "Pull-Up")
  const qs = squash(qn)
  if (qs.length >= 5 && hays.some((h) => squash(h) === qs)) return 100
  if (hays.some((h) => h.startsWith(qn))) return 80

  const rawTokens = qn.split(' ').filter(Boolean).map(stem).map(canon)
  const content = rawTokens.filter((t) => !STOPWORDS.has(t))
  const tokens = content.length ? content : rawTokens

  let best = 0
  for (const h of hays) {
    const hw = words(h)
    // Ganze Phrase am Wortanfang bzw. (ab 4 Zeichen) innerhalb eines Kompositums
    const idx = h.indexOf(qn)
    if (idx > 0 && h[idx - 1] === ' ') best = Math.max(best, 60)
    else if (idx > 0 && qn.length >= 5) best = Math.max(best, 55)

    const hits = tokens.map((t) => matchToken(t, hw, h))
    const matched = hits.filter(Boolean).length
    if (matched === tokens.length) {
      best = Math.max(best, 50)
    } else if (tokens.length > 1 && matched > 0) {
      // Teiltreffer zählt nur, wenn ein aussagekräftiges Wort passt
      const meaningful = tokens.some((t, i) => hits[i] && !GENERIC.has(t))
      // Wortstamm gleich (2) zählt mehr als bloßer Wortanfang (1): "pull up" → Pull-Up vor Pullover
      const points = hits.reduce((s, x) => s + x, 0)
      if (meaningful) best = Math.max(best, 1 + Math.round((17 * points) / (2 * tokens.length)))
    }
  }
  return best
}

// Gibt es vollständige Treffer (≥ 50), verschwinden Teiltreffer (< 20).
// Items: { score } — Reihenfolge bleibt erhalten.
export function pruneWeak(items, get = (x) => x.score) {
  const top = items.reduce((m, x) => Math.max(m, get(x)), 0)
  return top >= 50 ? items.filter((x) => get(x) >= 20) : items
}

// Gleicher Score → kürzerer Name zuerst ("Latzug" vor "Latzug zur Brust mit …").
export function compareRanked(a, b, nameOf) {
  if (b.score !== a.score) return b.score - a.score
  return String(nameOf(a)).length - String(nameOf(b)).length
}

// Freitext → genau EIN Katalogtreffer, aber nur bei echter Übereinstimmung
// (Score ≥ 50 = alle Wörter passen). Sonst null → Aufrufer behält den getippten
// Text als Freitext, statt still eine fremde Übung einzutragen (Pulse-Log).
// Es zählt immer der GANZE Text: jeder Katalogeintrag ist eine eigene Übung,
// Zusatzwörter (wide, close, reverse, assisted …) gehören zur Identität.
// Kein Abschneiden, kein Ausleihen von Nachbarübungen. Ohne Treffer → null.
export function pickConfidentHit(text, results, namesOf = (r) => [r.name, r.display_name, r.german, r.english, r.id]) {
  const toks = String(text || '').trim().split(/\s+/).filter(Boolean)
  if (!toks.length || !results?.length) return null
  for (let start = 0; start === 0; start++) {
    const sub = toks.slice(start).join(' ')
    const scored = results
      .map((hit) => ({ hit, score: scoreNames(sub, namesOf(hit)), generic: isGenericName(namesOf(hit)) }))
      .filter((x) => x.score >= 50)
    if (!scored.length) continue
    // Beste Punktzahl; bei Gleichstand Nicht-Maschinen zuerst, dann kürzerer Name
    scored.sort((a, b) => b.score - a.score || a.generic - b.generic || shortest(a.hit, namesOf) - shortest(b.hit, namesOf))
    // "Identisch": derselbe Katalogname, nur Reihenfolge/Plural/Schreibweise anders
    // ("Cable Reverse Flys" = "Reverse Cable Flye"). Zusatzwörter im Katalognamen
    // ("Langhantel-…", "… mit SZ-Stange") zählen NICHT — dann bleibt der getippte Name.
    const identical = scored.filter((x) => sameWords(sub, displayNamesOf(x.hit)))
    if (identical.length && start === 0) {
      return { hit: identical[0].hit, score: identical[0].score, matchedText: sub, exact: true, ambiguous: false, identical: true, tied: [identical[0].hit] }
    }
    const top = scored[0]
    const tied = scored.filter((x) => x.score === top.score).map((x) => x.hit)
    // Mehrere gleich gute Treffer = Raten → Aufrufer behält den getippten Namen
    const ambiguous = top.score < 100 && tied.length > 1
    return { hit: top.hit, score: top.score, matchedText: sub, exact: start === 0, ambiguous, identical: false, tied }
  }
  return null
}

// Kuratierte Aliase gelten als gleiche Übung (explizite Gleichsetzung durch den Coach), Bulk hat keine.
const displayNamesOf = (r) => [r.name, r.display_name, r.german, r.english, ...(r.aliases || []), ...(r.search_aliases || [])]

// Muskel-Spender für Übungen OHNE Muskelangaben ("Abwechselnde Bizepscurls" → "Biceps Curl").
// Liefert die nächstähnliche Katalogübung MIT Primärmuskeln; der Name der geloggten Übung
// bleibt unangetastet — der Spender gibt ausschließlich Muskeln.
// Ähnlichkeit = Wortüberlappung (Jaccard über Stämme, DE/EN-Übersetzung, Komposita getrennt).
// Pflicht: das Kernwort (eines der letzten zwei Wörter des getippten Textes: curl, pull-up, row …) kommt im
// Spender vor — sonst würde "L-Sit Pull-ups" bei "L-Sit" (Brust) landen.
// "Bizepscurls" → "bizeps curls": deutsche Komposita an bekannten Übungswörtern auftrennen,
// damit sie Katalognamen wie "Biceps Curl" wortweise treffen. Nur für die Spendersuche.
const SPLIT_TERMS = [...new Set(TRANSLATIONS.flat().map(fold))].filter((t) => t.length >= 4).sort((a, b) => b.length - a.length)
export function splitCompounds(text) {
  return fold(text).split(' ').filter(Boolean).flatMap((tok) => {
    for (const t of SPLIT_TERMS) {
      if (tok.length >= t.length + 3 && tok.startsWith(t)) return [t, tok.slice(t.length)]
      if (tok.length >= t.length + 3 && tok.endsWith(t)) return [tok.slice(0, -t.length), t]
    }
    return [tok]
  }).join(' ')
}

// Suchanfragen für den Spendertopf: ganzer Text + zusammenhängende Teilphrasen/lange Einzelwörter.
export function donorQueries(text, max = 6) {
  const toks = splitCompounds(text).split(' ').filter(Boolean)
  const out = [toks.join(' ')]
  for (let n = toks.length - 1; n >= 1; n--) {
    for (let i = 0; i + n <= toks.length; i++) {
      const q = toks.slice(i, i + n).join(' ')
      if (n > 1 || q.length >= 5) out.push(q)
    }
  }
  return [...new Set(out)].slice(0, max)
}

const contentWords = (str) => {
  const w = words(fold(str))
  const c = w.filter((x) => !STOPWORDS.has(x))
  return c.length ? c : w
}

export function pickMuscleDonor(
  text,
  results,
  { excludeId = null, namesOf = displayNamesOf, hasMuscles = (r) => (r.primaryMuscles || r.primary_muscles || []).length > 0 } = {},
) {
  const T = contentWords(splitCompounds(text))
  if (!T.length || !results?.length) return null
  const heads = new Set(T.slice(-2))
  let best = null
  for (const hit of results) {
    if (!hit || (excludeId && hit.id === excludeId) || !hasMuscles(hit)) continue
    for (const n of namesOf(hit).filter(Boolean)) {
      const C = new Set(contentWords(splitCompounds(n)))
      if (![...heads].some((h) => C.has(h))) continue
      const shared = new Set(T.filter((w) => C.has(w)))
      if (T.length > 1 && shared.size < 2) continue
      const jac = shared.size / new Set([...T, ...C]).size
      if (jac < 0.4) continue
      if (!best || jac > best.score || (jac === best.score && String(n).length < best.len)) {
        best = { hit, score: Math.round(jac * 100) / 100, len: String(n).length }
      }
    }
  }
  return best ? { hit: best.hit, score: best.score } : null
}
function wordSet(s) {
  return new Set(words(fold(s)).filter((w) => !STOPWORDS.has(w)))
}
// gleiches Wort-Set (Reihenfolge egal, Stamm-Vergleich)
export function sameWords(a, names) {
  const A = wordSet(a)
  if (!A.size) return false
  const as = squash(fold(a))
  return names.filter(Boolean).some((n) => {
    if (as.length >= 5 && squash(fold(n)) === as) return true
    const B = wordSet(n)
    return B.size === A.size && [...A].every((w) => B.has(w))
  })
}

function isGenericName(names) {
  return names.filter(Boolean).some((n) => words(fold(n)).some((w) => GENERIC.has(w))) ? 1 : 0
}
function shortest(hit, namesOf) {
  return Math.min(...namesOf(hit).filter(Boolean).map((n) => String(n).length), 999)
}
