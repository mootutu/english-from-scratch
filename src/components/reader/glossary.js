// Find a reader's glossary words in its sentences, inflected forms included
// (class → classes, funny → funnier, get up → gets up, child → children), so the page can
// highlight them. Pure functions: no React, no DOM.

const IRREGULAR = {
  be: ['am', 'is', 'are', 'was', 'were', 'been'],
  have: ['has', 'had'],
  do: ['does', 'did', 'done'],
  go: ['goes', 'went', 'gone'],
  child: ['children'],
  man: ['men'],
  woman: ['women'],
  person: ['people'],
  foot: ['feet'],
  tooth: ['teeth'],
  mouse: ['mice'],
  fish: ['fish'],
  buy: ['bought'],
  eat: ['ate', 'eaten'],
  drink: ['drank'],
  get: ['got'],
  make: ['made'],
  take: ['took', 'taken'],
  come: ['came'],
  see: ['saw', 'seen'],
  say: ['said'],
  swim: ['swam'],
  run: ['ran'],
  sing: ['sang'],
  write: ['wrote', 'written'],
  read: ['read'],
  good: ['better', 'best'],
  bad: ['worse', 'worst'],
}

const VOWEL = /[aeiou]/
const lower = (s) => s.toLowerCase().replace(/’/g, "'")

/** Every form of one word we accept as "the same word" in the text. */
export function wordForms(word) {
  const w = lower(word)
  const forms = new Set([w, ...(IRREGULAR[w] || [])])
  const add = (...xs) => xs.forEach((x) => forms.add(x))
  add(`${w}s`, `${w}es`, `${w}ed`, `${w}ing`, `${w}er`, `${w}est`, `${w}ly`)
  const last = w.slice(-1)
  const stem = w.slice(0, -1)
  if (last === 'y' && w.length > 1 && !VOWEL.test(w.at(-2))) {
    add(`${stem}ies`, `${stem}ied`, `${stem}ier`, `${stem}iest`, `${stem}ily`)
  }
  if (last === 'e') add(`${w}d`, `${w}r`, `${w}st`, `${stem}ing`, `${stem}y`)
  if (w.endsWith('ie')) add(`${w.slice(0, -2)}ying`)
  if (last === 'f') add(`${stem}ves`)
  if (w.endsWith('fe')) add(`${w.slice(0, -2)}ves`)
  // shop → shopping, big → bigger: a final consonant after one vowel doubles.
  if (/[^aeiou][aeiou][bcdfgklmnprstvz]$/.test(w)) add(`${w}${last}ed`, `${w}${last}ing`, `${w}${last}er`, `${w}${last}est`)
  return forms
}

// Word tokens: letters with inner apostrophes or hyphens (isn't, Mei's, T-shirt).
const TOKEN = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g

function tokens(text) {
  const out = []
  for (const m of text.matchAll(TOKEN)) {
    let norm = lower(m[0])
    // Possessive / contracted 's (Mei's, grandma's) counts as the word itself.
    if (norm.endsWith("'s")) norm = norm.slice(0, -2)
    out.push({ start: m.index, end: m.index + m[0].length, norm })
  }
  return out
}

/** Pre-compute matchers for a glossary: [{ idx, first: Set, rest: string[] }], longest phrases first. */
export function glossaryMatchers(glossary = []) {
  return glossary
    .map((g, idx) => {
      const words = String(g.en || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
      if (!words.length) return null
      // Inflect the head word (gets up, children); later words must match as written.
      return { idx, first: wordForms(words[0]), rest: words.slice(1).map(lower) }
    })
    .filter(Boolean)
    .sort((a, b) => b.rest.length - a.rest.length)
}

/**
 * Split a sentence into plain text and glossary hits.
 * @returns {{ text: string, glossIdx: number|null }[]}
 */
export function segmentSentence(text, matchers) {
  const toks = tokens(text)
  const segs = []
  let pos = 0
  let i = 0
  while (i < toks.length) {
    let hit = null
    for (const m of matchers) {
      if (!m.first.has(toks[i].norm)) continue
      if (m.rest.every((w, k) => toks[i + 1 + k]?.norm === w)) {
        hit = { m, endTok: i + m.rest.length }
        break
      }
    }
    if (!hit) {
      i += 1
      continue
    }
    const start = toks[i].start
    // Keep a possessive 's inside the highlight (it belongs to the word on the page).
    const end = toks[hit.endTok].end
    if (start > pos) segs.push({ text: text.slice(pos, start), glossIdx: null })
    segs.push({ text: text.slice(start, end), glossIdx: hit.m.idx })
    pos = end
    i = hit.endTok + 1
  }
  if (pos < text.length) segs.push({ text: text.slice(pos), glossIdx: null })
  return segs
}

/**
 * For rendering: move punctuation that touches a glossary hit ("funny." / "(class") into the hit as
 * `before` / `after`, so the page can keep word and mark on one line (a button may wrap on its own).
 * @returns {{ text: string, glossIdx: number|null, before?: string, after?: string }[]}
 */
export function glueSegments(segs) {
  const out = segs.map((s) => ({ ...s }))
  for (let k = 0; k < out.length; k += 1) {
    const hit = out[k]
    if (hit.glossIdx == null) continue
    const prev = out[k - 1]
    if (prev && prev.glossIdx == null) {
      const m = /\S+$/.exec(prev.text)
      if (m) {
        hit.before = m[0]
        prev.text = prev.text.slice(0, m.index)
      }
    }
    const next = out[k + 1]
    if (next && next.glossIdx == null) {
      const m = /^\S+/.exec(next.text)
      if (m) {
        hit.after = m[0]
        next.text = next.text.slice(m[0].length)
      }
    }
  }
  return out.filter((s) => s.glossIdx != null || s.text)
}

/** Which glossary entries never show up in the text (for content checks / tests). */
export function missingGlossary(sentences = [], glossary = []) {
  const matchers = glossaryMatchers(glossary)
  const found = new Set()
  for (const s of sentences) {
    for (const seg of segmentSentence(s.en || '', matchers)) if (seg.glossIdx != null) found.add(seg.glossIdx)
  }
  return glossary.filter((_, i) => !found.has(i)).map((g) => g.en)
}
