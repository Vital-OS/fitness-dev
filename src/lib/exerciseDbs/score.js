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
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim()
}

// Gröberer Stamm für den Wortvergleich: Umlaut-Digraphen zusammenziehen
// (klimmzuege → klimmzuge) und Plural-/Flexionsendung kappen (→ klimmzug).
// Wird auf Anfrage UND Namen gleich angewandt, muss also nicht "korrekt" sein.
export function stem(word) {
  const w = word.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')
  if (w.length > 5 && /(en|er|es)$/.test(w)) return w.slice(0, -2)
  if (w.length > 4 && /[esn]$/.test(w)) return w.slice(0, -1)
  return w
}

function words(folded) {
  return folded.split(/[^a-z0-9]+/).filter(Boolean).map(stem)
}

// Füllwörter fallen aus der Anfrage, sobald echte Wörter da sind.
const STOPWORDS = new Set(['an', 'am', 'im', 'in', 'mit', 'der', 'die', 'das', 'und', 'and', 'with', 'the', 'on', 'at', 'for', 'fuer', 'ohne'])
// Zu unspezifisch, um allein einen Teiltreffer zu tragen.
const GENERIC = new Set(['machine', 'maschin', 'geraet', 'gerat', 'uebung', 'ubung', 'exercise'].map(stem))

function matchToken(token, hayWords, hayFolded) {
  // 2 = Wortstamm gleich, 1 = Wortanfang / Teil eines Kompositums, 0 = nein
  if (hayWords.includes(token)) return 2
  if (token.length >= 3 && hayWords.some((w) => w.startsWith(token))) return 1
  if (token.length >= 4 && hayFolded.includes(token)) return 1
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
  if (hays.some((h) => h.startsWith(qn))) return 80

  const rawTokens = qn.split(' ').filter(Boolean).map(stem)
  const content = rawTokens.filter((t) => !STOPWORDS.has(t))
  const tokens = content.length ? content : rawTokens

  let best = 0
  for (const h of hays) {
    const hw = words(h)
    // Ganze Phrase am Wortanfang bzw. (ab 4 Zeichen) innerhalb eines Kompositums
    const idx = h.indexOf(qn)
    if (idx > 0 && h[idx - 1] === ' ') best = Math.max(best, 60)
    else if (idx > 0 && qn.length >= 4) best = Math.max(best, 55)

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
