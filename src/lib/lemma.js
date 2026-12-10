// Map the words of a reader text to SRS items (content/README.md, M3a "Exposure" and "Reader words").
// One token index is built (lazily, once) from S0 phonics words (w_), sight words (sw_), the S1/S2
// lexicon (lx_, en + forms; multi-word entries are phrases), irregular verbs (iv_, base and past) and
// reader glossary words (rw_). lookup() undoes case, punctuation, possessive 's, contractions and
// regular inflections (-s/-es/-ies/-ves, -ed/-d/-ied, -ing, and -er/-est/-ly for adjectives).
// Pure functions apart from the lazy default index: no React, no DOM, no storage.
import { irregularVerbs, lexById, readerWordsById, sightWords, wordsById } from '../content'

/** Curly / modifier apostrophes → ' and lowercase. */
export const normWord = (s) =>
  String(s ?? '')
    .replace(/[‘’ʼ′]/g, "'")
    .toLowerCase()

/* ------------------------------------------------------------------ tokenize */

// A word: letters/digits with inner apostrophes (I'm, o'clock), hyphens (T-shirt) or, between digits,
// . : , (9:30, 3.50, 1,000). Everything else that is not a space is punctuation.
const TOKEN_RE =
  /(\s+)|([A-Za-z0-9]+(?:['‘’ʼ][A-Za-z]+|-[A-Za-z0-9]+|[.:,](?=\d)\d+)*)|([^\sA-Za-z0-9]+)/g

/**
 * Split a sentence into tokens that cover it exactly (joining every `text` gives the sentence back).
 * @returns {{ type: 'word'|'space'|'punct', text: string }[]}
 */
export function tokenize(sentence) {
  const out = []
  for (const m of String(sentence ?? '').matchAll(TOKEN_RE)) {
    out.push({ type: m[1] ? 'space' : m[2] ? 'word' : 'punct', text: m[0] })
  }
  return out
}

/* ------------------------------------------------------------------ word forms */

// Irregular forms no item lists itself (iv_ pasts and lexicon `forms` are indexed directly).
const IRREGULAR_LEMMAS = {
  am: ['be'],
  is: ['be'],
  are: ['be'],
  was: ['be'],
  were: ['be'],
  been: ['be'],
  being: ['be'],
  has: ['have'],
  having: ['have'],
  does: ['do'],
  done: ['do'],
  goes: ['go'],
  gone: ['go'],
  seen: ['see'],
  eaten: ['eat'],
  taken: ['take'],
  written: ['write'],
  given: ['give'],
  known: ['know'],
  spoken: ['speak'],
  driven: ['drive'],
  ridden: ['ride'],
  flown: ['fly'],
  grown: ['grow'],
  drawn: ['draw'],
  drunk: ['drink'],
  sung: ['sing'],
  swum: ['swim'],
  begun: ['begin'],
  forgotten: ['forget'],
  children: ['child'],
  men: ['man'],
  women: ['woman'],
  people: ['person'],
  feet: ['foot'],
  teeth: ['tooth'],
  mice: ['mouse'],
  better: ['good', 'well'],
  best: ['good', 'well'],
  worse: ['bad'],
  worst: ['bad'],
  // S3 comparison (g_comparatives, g_superlatives): the irregular ones not listed above.
  less: ['little'],
  least: ['little'],
  further: ['far'],
  furthest: ['far'],
  farther: ['far'],
  farthest: ['far'],
}

// Contractions that are not just "word + n't" etc.
const SPECIAL_CONTRACTIONS = {
  "can't": ['can', 'not'],
  "won't": ['will', 'not'],
  "shan't": ['shall', 'not'],
  "ain't": ['am', 'not'],
  "let's": ['let', 'us'],
}
const SUFFIX_EXPANSION = { m: 'am', re: 'are', ve: 'have', ll: 'will', d: 'would' }
// Words whose 's is "is" (it's = it is); after any other word 's is possessive (Mei's, mom's).
const S_IS = new Set([
  'it', 'he', 'she', 'that', 'this', 'what', 'there', 'here', 'where', 'who', 'how', 'when', 'why', 'which',
  'everyone', 'everything', 'nobody', 'nothing', 'someone', 'something',
])

/**
 * Split a contraction or possessive into its words: I'm → ['i', 'am'], don't → ['do', 'not'],
 * it's → ['it', 'is'], Mei's → ['mei']. null when the token is neither.
 */
export function expandContraction(token) {
  const t = normWord(token)
  if (SPECIAL_CONTRACTIONS[t]) return [...SPECIAL_CONTRACTIONS[t]]
  if (t.endsWith("n't") && t.length > 3) return [t.slice(0, -3), 'not']
  const m = /^(.+?)'(m|re|ve|ll|d|s)$/.exec(t)
  if (!m) return null
  const [, head, suf] = m
  if (suf === 's') return S_IS.has(head) ? [head, 'is'] : [head]
  return [head, SUFFIX_EXPANSION[suf]]
}

const RULE_S = 's'
const RULE_ED = 'ed'
const RULE_ING = 'ing'
const RULE_ADJ = 'adj'
const CONS = '[b-df-hj-np-tv-z]'
const DOUBLED = new RegExp(`(${CONS})\\1$`)
// A one-syllable consonant-vowel-consonant word (hop, sit, not, hat). English doubles its last
// consonant before -ed / -ing / -er (hopped, sitting, hotter), so "hoped" / "hated" / "noting" can't
// come from hop / hat / not: they come from hope / hate / note. w, x, y never double (fixed, played).
const SHORT_CVC = new RegExp(`^${CONS}*[aeiou]${CONS}$`)
const wouldDouble = (stem) => SHORT_CVC.test(stem) && !/[wxy]$/.test(stem)

/**
 * Possible base forms of an inflected word, with the rule that produced each:
 * works → work, watches → watch, studies → study, lives → life / live, liked → like, stopped → stop,
 * studied → study, making → make, running → run, lying → lie, bigger → big, happily → happy,
 * hoped → hope (never hop: hop + ed doubles to hopped).
 * @returns {{ lemma: string, rule: string }[]}
 */
export function deriveLemmas(word) {
  const w = normWord(word)
  const out = []
  const add = (lemma, rule) => {
    if (lemma && lemma.length >= 2 && lemma !== w) out.push({ lemma, rule })
  }
  const undouble = (stem) => (DOUBLED.test(stem) ? stem.slice(0, -1) : null)
  // The bare stem before -ed / -ing / -er, unless it is a short word that would have doubled.
  const bare = (stem) => (wouldDouble(stem) ? null : stem)
  if (w.endsWith('s') && !w.endsWith('ss')) {
    add(w.slice(0, -1), RULE_S) // works, likes, hopes
    // -es only after s, x, z, ch, sh, o (watches, goes, boxes); hopes / notes are hope / note + s.
    if (/(s|x|z|ch|sh|o)es$/.test(w)) add(w.slice(0, -2), RULE_S)
    if (w.endsWith('ies')) add(`${w.slice(0, -3)}y`, RULE_S) // studies
    if (w.endsWith('ves')) {
      add(`${w.slice(0, -3)}f`, RULE_S) // shelves
      add(`${w.slice(0, -3)}fe`, RULE_S) // lives (life)
    }
  }
  if (w.endsWith('ed')) {
    const stem = w.slice(0, -2)
    add(bare(stem), RULE_ED) // worked (not hoped → hop)
    add(w.slice(0, -1), RULE_ED) // liked, hoped
    add(undouble(stem), RULE_ED) // stopped
    if (w.endsWith('ied')) add(`${w.slice(0, -3)}y`, RULE_ED) // studied
  }
  if (w.endsWith('ing')) {
    const stem = w.slice(0, -3)
    add(bare(stem), RULE_ING) // working (not hoping → hop)
    add(`${stem}e`, RULE_ING) // making, hoping
    add(undouble(stem), RULE_ING) // running
    if (w.endsWith('ying')) add(`${w.slice(0, -4)}ie`, RULE_ING) // lying
  }
  for (const suf of ['er', 'est']) {
    if (!w.endsWith(suf)) continue
    const stem = w.slice(0, -suf.length)
    add(bare(stem), RULE_ADJ) // taller
    add(`${stem}e`, RULE_ADJ) // nicer, later
    add(undouble(stem), RULE_ADJ) // bigger
    if (stem.endsWith('i')) add(`${stem.slice(0, -1)}y`, RULE_ADJ) // happier
  }
  if (w.endsWith('ly')) {
    const stem = w.slice(0, -2)
    add(stem, RULE_ADJ) // quickly
    if (stem.endsWith('i')) add(`${stem.slice(0, -1)}y`, RULE_ADJ) // happily
    // -le adjectives drop the e: simply, gently, comfortably (simple, gentle, comfortable)
    if (/[^aeiou]ly$/.test(w) && /[bcdfgkpstz]$/.test(stem)) add(`${w.slice(0, -1)}e`, RULE_ADJ)
    if (w.endsWith('ically')) add(w.slice(0, -4), RULE_ADJ) // basically, automatically
    if (w.endsWith('ully')) add(`${stem}l`, RULE_ADJ) // fully
    if (stem.endsWith('u')) add(`${stem}e`, RULE_ADJ) // truly
  }
  return out
}

// Which entries a rule may reach (pos null = unknown, e.g. phonics words and glossary words).
const S_POS = new Set(['n', 'v', null])
const VERB_POS = new Set(['v', null])
function ruleAllows(rule, entry) {
  if (entry.fixed) return false // function words (the, is, my …) never take endings
  if (rule === RULE_S) return S_POS.has(entry.pos)
  if (rule === RULE_ED || rule === RULE_ING) return VERB_POS.has(entry.pos)
  if (rule === RULE_ADJ) return entry.pos === 'adj' || entry.cand.kind === 'rw'
  return false
}

/* ------------------------------------------------------------------ index */

// Phonics words are untagged; these are adjectives (bigger, hottest, quickly).
const PHONICS_ADJ = new Set(['big', 'red', 'wet', 'hot', 'thin', 'rich', 'quick', 'black', 'long'])
// Sight words take no endings except these (comes, doing, ones).
const SIGHT_POS = { come: 'v', have: 'v', do: 'v', one: 'n', two: 'n' }

const splitWords = (en) => normWord(en).trim().split(/\s+/).filter(Boolean)

/**
 * Build a lookup index. Every source is optional (tests pass small fixtures).
 * @param {{ words?: object[], sightWords?: object[], lexicon?: object[], irregularVerbs?: object[], readerWords?: object[] }} src
 */
export function createLemmaIndex(src = {}) {
  const forms = new Map() // form → [{ cand, pos, fixed }]
  const phrases = new Map() // first word → [{ words, cand }]
  const pastToBase = new Map() // went → ['go'] (phrase heads: went home → go home)

  function addForm(form, cand, pos = null, fixed = false) {
    const words = splitWords(form)
    if (!words.length) return
    const c = { ...cand, form: words.join(' ') }
    if (words.length > 1) {
      const list = phrases.get(words[0]) || []
      if (!list.some((p) => p.cand.itemId === c.itemId && p.words.join(' ') === c.form)) list.push({ words, cand: c })
      phrases.set(words[0], list)
      return
    }
    const list = forms.get(words[0]) || []
    if (list.some((e) => e.cand.itemId === c.itemId && e.cand.en === c.en && !e.cand.isPast === !c.isPast)) return
    list.push({ cand: c, pos, fixed })
    forms.set(words[0], list)
  }

  const base = (item, kind, extra = {}) => ({
    itemId: item.id,
    kind,
    en: item.en,
    zh: item.zh,
    ipa: item.ipa || null,
    ipaAlt: item.ipaAlt || null,
    audio: item.audio || null,
    say: item.say || null,
    noteZh: item.noteZh || null,
    ...extra,
  })

  for (const w of src.words || []) {
    addForm(w.en, base(w, 'word'), PHONICS_ADJ.has(normWord(w.en)) ? 'adj' : null)
  }
  for (const w of src.sightWords || []) {
    const pos = SIGHT_POS[normWord(w.en)] || null
    addForm(w.en, base(w, 'sight'), pos, !pos)
  }
  for (const w of src.lexicon || []) {
    const cand = base(w, 'lex', { pos: w.pos || null })
    addForm(w.en, cand, w.pos || null)
    for (const f of w.forms || []) addForm(f, cand, w.pos || null, true)
  }
  for (const v of src.irregularVerbs || []) {
    const common = { itemId: v.id, kind: 'irr', zh: v.zh, noteZh: null, pos: 'v', base: v.base }
    addForm(
      v.base,
      { ...common, en: v.base, ipa: v.ipaBase || null, ipaAlt: v.ipaBaseAlt || null, audio: v.audio || null, say: v.say || null },
      'v',
    )
    addForm(
      v.past,
      {
        ...common,
        en: v.past,
        isPast: true,
        ipa: v.ipaPast || null,
        ipaAlt: v.ipaPastAlt || null,
        audio: v.audioPast || null,
        say: v.sayPast || null,
      },
      'v',
      true,
    )
    const p = normWord(v.past)
    if (p !== normWord(v.base)) pastToBase.set(p, [...(pastToBase.get(p) || []), normWord(v.base)])
  }
  for (const w of src.readerWords || []) addForm(w.en, base(w, 'rw'))

  // Longest phrases first, so "take the bus" wins over a shorter phrase starting with "take".
  for (const list of phrases.values()) list.sort((a, b) => b.words.length - a.words.length)
  return { forms, phrases, pastToBase }
}

let defaultIndex = null
/** The index over all site content (built on first use). */
export function getLemmaIndex() {
  if (!defaultIndex) {
    defaultIndex = createLemmaIndex({
      words: Object.values(wordsById),
      sightWords,
      lexicon: Object.values(lexById),
      irregularVerbs,
      readerWords: Object.values(readerWordsById),
    })
  }
  return defaultIndex
}

/* ------------------------------------------------------------------ lookup */

const trimPunct = (t) => normWord(t).replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')

/** Candidates for one plain word (no contraction handling). */
function lookupPlain(w, index) {
  const out = []
  const seen = new Set()
  const push = (cand, via) => {
    const k = `${cand.itemId}|${cand.en}|${cand.isPast ? 'past' : ''}`
    if (seen.has(k)) return
    seen.add(k)
    out.push({ ...cand, via })
  }
  for (const e of index.forms.get(w) || []) push(e.cand, 'exact')
  for (const lemma of IRREGULAR_LEMMAS[w] || []) {
    for (const e of index.forms.get(lemma) || []) push(e.cand, 'irregular')
  }
  if (!out.length) {
    for (const { lemma, rule } of deriveLemmas(w)) {
      for (const e of index.forms.get(lemma) || []) if (ruleAllows(rule, e)) push(e.cand, 'inflected')
    }
  }
  return out
}

/**
 * Look a word up the way it appears in a text.
 * @returns {{ parts: { text: string, candidates: object[] }[], candidates: object[] }}
 *   parts has 2+ entries for a contraction (I'm → I + am); candidates is every match, flat.
 */
export function analyzeWord(token, index = getLemmaIndex()) {
  const t = trimPunct(token)
  if (!t) return { parts: [], candidates: [] }
  const whole = lookupPlain(t, index)
  if (whole.length) return { parts: [{ text: t, candidates: whole }], candidates: whole }
  const split = expandContraction(t)
  if (split) {
    const parts = split.map((p) => ({ text: p, candidates: lookupPlain(p, index) }))
    return { parts, candidates: parts.flatMap((p) => p.candidates) }
  }
  if (t.includes('-')) {
    // A compound nobody listed (well-known): its parts.
    const parts = t
      .split('-')
      .filter(Boolean)
      .map((p) => ({ text: p, candidates: lookupPlain(p, index) }))
    if (parts.some((p) => p.candidates.length)) return { parts, candidates: parts.flatMap((p) => p.candidates) }
  }
  return { parts: [{ text: t, candidates: [] }], candidates: [] }
}

/**
 * Candidate items for a word as written in a text (several senses possible).
 * @returns {{ itemId: string, kind: string, en: string, zh: string, ipa: string|null, ... }[]}
 */
export function lookup(token, index = getLemmaIndex()) {
  return analyzeWord(token, index).candidates
}

/** Base forms a word could stand for, used to find phrase heads (gets up, went home, has lunch). */
function lemmaKeys(w, index) {
  const keys = new Set([w])
  for (const { lemma } of deriveLemmas(w)) keys.add(lemma)
  for (const l of IRREGULAR_LEMMAS[w] || []) keys.add(l)
  for (const l of index.pastToBase.get(w) || []) keys.add(l)
  return keys
}

// Phrase matching (S3 lexicon `type: "phrase"` entries: find out, take a photo, do your best).
const POSSESSIVES = new Set(['my', 'your', 'his', 'her', 'its', 'our', 'their'])
const OBJECT_PRONOUNS = new Set(['it', 'them', 'him', 'her', 'me', 'us', 'you', 'this', 'that'])
// A short noun object may stand between a phrasal verb and its particle too: a determiner and one
// word (turn the TV off, fill the form out, back your files up) or a name (pick Lily up, call Tom back).
const OBJECT_DETERMINERS = new Set(['the', 'a', 'an', 'my', 'your', 'his', 'her', 'its', 'our', 'their', 'this', 'that', 'these', 'those'])
const PARTICLES = new Set(['up', 'down', 'out', 'off', 'on', 'in', 'back', 'away', 'over', 'around'])
// After "verb + pronoun + particle" the particle ends the verb phrase only before punctuation, the
// end, or one of these: a preposition or conjunction that starts something new (pick me up at the
// station, turn it off and …) or a time / manner adverb (back them up today). Before anything else
// the particle is a preposition: got it on Monday, put it on the table, get them in time.
const AFTER_PARTICLE = new Set([
  'at', 'from', 'to', 'for', 'with', 'after', 'before', 'by', 'and', 'but', 'or', 'so', 'because', 'when', 'if',
  'again', 'now', 'please', 'later', 'too', 'first', 'today', 'tomorrow', 'tonight', 'soon', 'then', 'right',
  'early', 'quickly', 'slowly', 'carefully', 'yet', 'already',
])

/**
 * Tokens of a sentence with their matches: word tokens get `analysis` (analyzeWord) and, when they
 * belong to a multi-word item (get up, next to, the US, look after, found out, took a photo, by the
 * way), `phrase` ({ id, text, words, candidates }) shared by every word of that phrase. A phrase
 * matches with its verb inflected (gets up, took a photo: the verb's forms, `forms` of the entry or
 * an irregular verb's past), any possessive for a possessive (do your best → did my best) and, for a
 * two-word phrasal verb, a short object between its words: a pronoun (turn it off, turn it back on),
 * a determiner and one word (turn the TV off, back your files up) or a name (pick Lily up, call Tom
 * back). The object keeps its own reading and is not part of the phrase, but `text` spans it.
 */
export function annotate(sentence, index = getLemmaIndex()) {
  const toks = tokenize(sentence).map((t) => ({ ...t }))
  const wordIdx = []
  toks.forEach((t, i) => {
    if (t.type !== 'word') return
    t.norm = trimPunct(t.text)
    t.analysis = analyzeWord(t.text, index)
    wordIdx.push(i)
  })
  // Two words are neighbours when only spaces separate them.
  const adjacent = (a, b) => toks.slice(a + 1, b).every((t) => t.type === 'space')
  const keyCache = new Map()
  const keysOf = (i) => {
    if (!keyCache.has(i)) keyCache.set(i, lemmaKeys(toks[i].norm, index))
    return keyCache.get(i)
  }
  // A phrase word matches a text word by form (makes → make); a possessive in a phrase stands for
  // any possessive (do your best → did my best).
  const wordMatches = (ti, w) =>
    toks[ti].norm === w || keysOf(ti).has(w) || (POSSESSIVES.has(w) && POSSESSIVES.has(toks[ti].norm))
  // A name: a capitalised word that is not "I" (the verb comes first, so it never starts the sentence).
  const isName = (ti) => /^[A-Z][a-z]+$/.test(toks[ti].text) && toks[ti].norm !== 'i'
  /**
   * The ways an object can follow the verb at word k - 1, starting at word k: a pronoun or a name
   * (ends at k), a determiner + one word that is not a particle (ends at k + 1; her / this / that can
   * be either). → the word indexes where the object may end.
   */
  const objectEnds = (k) => {
    const first = wordIdx[k]
    if (first === undefined || !adjacent(wordIdx[k - 1], first)) return []
    const w = toks[first].norm
    const out = []
    if (OBJECT_PRONOUNS.has(w) || isName(first)) out.push(k)
    const noun = wordIdx[k + 1]
    if (OBJECT_DETERMINERS.has(w) && noun !== undefined && adjacent(first, noun) && !PARTICLES.has(toks[noun].norm)) {
      out.push(k + 1)
    }
    return out
  }
  /** The particle of phrase `p` after an object ending at word objEnd (optionally "back" first), or null. */
  const particleAfter = (p, objEnd) => {
    const [next, after] = wordIdx.slice(objEnd + 1, objEnd + 3)
    let prev = wordIdx[objEnd]
    let part = next
    if (part !== undefined && toks[part].norm === 'back' && p.words[1] !== 'back' && adjacent(prev, part)) {
      prev = part
      part = after
    }
    if (part === undefined || !adjacent(prev, part) || toks[part].norm !== p.words[1]) return null
    const follow = wordIdx[wordIdx.indexOf(part) + 1]
    if (follow !== undefined && adjacent(part, follow) && !AFTER_PARTICLE.has(toks[follow].norm)) return null
    return part
  }
  /** Token indexes of the phrase's words when phrase `p` starts at word k, else null. */
  const matchAt = (p, k) => {
    const span = wordIdx.slice(k, k + p.words.length)
    if (span.length === p.words.length && p.words.slice(1).every((w, r) => adjacent(span[r], span[r + 1]) && wordMatches(span[r + 1], w))) {
      return span
    }
    // A two-word phrasal verb with a short object between its words: turn it off, pick her up,
    // turn it back on, turn the TV off, pick Lily up. Only when the particle ends the verb phrase
    // (AFTER_PARTICLE): in "put it on the table" or "got it on Monday", on is a preposition.
    if (p.words.length !== 2 || !PARTICLES.has(p.words[1]) || p.cand.pos !== 'v') return null
    for (const objEnd of objectEnds(k + 1)) {
      const part = particleAfter(p, objEnd)
      if (part !== null) return [wordIdx[k], part]
    }
    return null
  }
  let nPhrase = 0
  for (let k = 0; k < wordIdx.length; k += 1) {
    const i = wordIdx[k]
    if (toks[i].phrase) continue
    let best = null
    for (const key of keysOf(i)) {
      for (const p of index.phrases.get(key) || []) {
        if (best && p.words.length <= best.p.words.length) continue
        const span = matchAt(p, k)
        if (span && !span.some((ti) => toks[ti].phrase)) best = { p, span }
      }
    }
    if (!best) continue
    // Every sense of this phrase (two items may share it), in index order.
    const head = best.p.words.join(' ')
    const all = [...keysOf(i)].flatMap((key) => (index.phrases.get(key) || []).filter((q) => q.words.join(' ') === head))
    const candidates = []
    for (const q of all) if (!candidates.some((c) => c.itemId === q.cand.itemId)) candidates.push({ ...q.cand, via: 'phrase' })
    const first = best.span[0]
    const last = best.span[best.span.length - 1]
    const phrase = {
      id: `p${nPhrase}`,
      text: toks
        .slice(first, last + 1)
        .map((t) => t.text)
        .join(''),
      words: best.span.length,
      candidates,
    }
    nPhrase += 1
    for (const ti of best.span) toks[ti].phrase = phrase
  }
  return toks
}

/** Every item a token matches: its phrase's items first, then its own. */
export function tokenCandidates(tok) {
  if (!tok || tok.type !== 'word') return []
  return [...(tok.phrase?.candidates || []), ...(tok.analysis?.candidates || [])]
}

/**
 * The items a token really stands for in its text. Inside a phrase (living room, has breakfast)
 * the word's own inflected / irregular readings are dropped: "living" there is not the verb live,
 * and "has" is not also sw_have + iv_have. Exact matches stay (room in living room).
 */
export function textCandidates(tok) {
  if (!tok || tok.type !== 'word') return []
  const own = tok.analysis?.candidates || []
  if (!tok.phrase) return own
  return [...tok.phrase.candidates, ...own.filter((c) => c.via === 'exact')]
}

const sentenceText = (s) => (typeof s === 'string' ? s : s?.en || '')

/** Distinct item ids that occur in some sentences ([{ en }] or strings). */
export function itemIdsInText(sentences = [], index = getLemmaIndex()) {
  const ids = new Set()
  for (const s of sentences) {
    for (const tok of annotate(sentenceText(s), index)) {
      for (const c of textCandidates(tok)) ids.add(c.itemId)
    }
  }
  return ids
}

/**
 * How many distinct words of the text (a phrase counts as one) stand for one of `ids`.
 * "has" counts once even when lx_has, sw_have and iv_have are all in `ids`.
 */
export function countWordsForItems(sentences = [], ids = new Set(), index = getLemmaIndex()) {
  const want = ids instanceof Set ? ids : new Set(ids)
  const words = new Set()
  for (const s of sentences) {
    for (const tok of annotate(sentenceText(s), index)) {
      if (!textCandidates(tok).some((c) => want.has(c.itemId))) continue
      words.add(tok.phrase ? `phrase:${tok.phrase.text.toLowerCase()}` : tok.norm)
    }
  }
  return words.size
}
