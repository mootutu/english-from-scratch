// Role-play (#/dialogue/:id, content/README.md "M4a additions > Role-play page"): which lines the
// learner says, a tolerant matcher for speech-recognition transcripts, the "choose the line" options,
// and progress.roleplay.
import { isStageLessonUnlocked } from './learning'
import { normalizeAnswer } from './normalize'
import { seededShuffle } from './compare'
import { getState, logActivity, update } from './storage'

/** Share of the expected words (in order) a transcript must contain to be accepted. */
export const ACCEPT_SCORE = 0.8

/* ---------------------------------------------------------------- lines */

/** The lesson has a usable role-play: `roleplay` and a dialogue with two speakers. */
export function hasRoleplay(lesson) {
  const lines = lesson?.dialogue?.lines || []
  return Boolean(lesson?.roleplay) && new Set(lines.map((l) => l.speaker)).size >= 2
}

/** The two speakers in order of first appearance: [{ speaker, name }]. */
export function roleplaySpeakers(lesson) {
  const out = []
  for (const l of lesson?.dialogue?.lines || []) {
    const known = out.find((s) => s.speaker === l.speaker)
    if (!known) out.push({ speaker: l.speaker, name: l.name || l.speaker })
    else if (known.name === known.speaker && l.name) known.name = l.name
  }
  return out
}

/** The side the content wants the learner to play (roleplay.learner), else the first speaker. */
export function defaultSide(lesson) {
  const sides = roleplaySpeakers(lesson).map((s) => s.speaker)
  const wanted = lesson?.roleplay?.learner
  return sides.includes(wanted) ? wanted : sides[0] || 'A'
}

/** The other speaker. */
export function otherSide(lesson, side) {
  return roleplaySpeakers(lesson).find((s) => s.speaker !== side)?.speaker || side
}

/**
 * The lines the learner says when playing `side`.
 * `alts` and `choices` belong to the content's learner side only: a swapped role gets neither.
 * @returns {{ index: number, line: object, en: string, zh: string, alts: string[], choices: object[]|null }[]}
 *   index: position in dialogue.lines
 */
export function learnerLines(lesson, side = defaultSide(lesson)) {
  const own = side === lesson?.roleplay?.learner
  return (lesson?.dialogue?.lines || [])
    .map((line, index) => ({ line, index }))
    .filter(({ line }) => line.speaker === side)
    .map(({ line, index }) => ({
      index,
      line,
      en: line.en,
      zh: line.zh,
      alts: own && Array.isArray(line.alts) ? line.alts.filter((a) => String(a ?? '').trim()) : [],
      choices: own && Array.isArray(line.choices) && line.choices.length === 3 ? line.choices : null,
    }))
}

/**
 * Options for "choose the line": the right line plus two plausible ones, in a stable shuffled order.
 * Distractors, in this order of preference: the learner's other lines in this dialogue (nearest
 * first, so they fit the same conversation), the blunt / wrong texts of other appropriateness
 * choices, then the partner's lines.
 * @returns {{ en: string, zh?: string, noteZh?: string, right: boolean }[]}
 */
export function lineOptions(lesson, side, index, seed = 0) {
  const lines = lesson?.dialogue?.lines || []
  const target = lines[index]
  if (!target) return []
  const key = (s) => matchKeys(s).join(' ')
  const seen = new Set([key(target.en), ...(side === lesson?.roleplay?.learner ? (target.alts || []).map(key) : [])])
  const picked = []
  const add = (opt) => {
    const k = key(opt.en)
    if (picked.length >= 2 || !k || seen.has(k)) return
    seen.add(k)
    picked.push({ ...opt, right: false })
  }
  const byDistance = (a, b) => Math.abs(a.i - index) - Math.abs(b.i - index) || a.i - b.i
  const mine = lines
    .map((l, i) => ({ l, i }))
    .filter(({ l, i }) => i !== index && l.speaker === side)
    .sort(byDistance)
  for (const { l } of mine) add({ en: l.en, zh: l.zh })
  for (const { l } of lines.map((l, i) => ({ l, i })).filter(({ i }) => i !== index).sort(byDistance)) {
    for (const c of Array.isArray(l.choices) ? l.choices : []) if (c.level !== 'good') add({ en: c.en, noteZh: c.noteZh })
  }
  for (const { l } of lines.map((l, i) => ({ l, i })).filter(({ l }) => l.speaker !== side).sort(byDistance)) {
    add({ en: l.en, zh: l.zh })
  }
  return seededShuffle([{ en: target.en, zh: target.zh, right: true }, ...picked], `${lesson.id}:${side}:${index}:${seed}`)
}

/* ---------------------------------------------------------------- matching */

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const NUM = Object.fromEntries([...ONES.map((w, i) => [w, i]), ...TENS.map((w, i) => [w, i * 10]).filter(([w]) => w)])
const ORD_ONES = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth',
  'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth']
const ORD_TENS = { twentieth: 20, thirtieth: 30, fortieth: 40, fiftieth: 50, sixtieth: 60, seventieth: 70, eightieth: 80, ninetieth: 90 }
const ORD = { ...Object.fromEntries(ORD_ONES.map((w, i) => [w, i]).filter(([w]) => w)), ...ORD_TENS }
const ordSuffix = (n) => {
  const t = n % 100
  if (t >= 11 && t <= 13) return `${n}th`
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`
}

// n't forms that are not "<base> not".
const NOT_IRREGULAR = { "can't": ['can', 'not'], "won't": ['will', 'not'], "shan't": ['shall', 'not'], "ain't": ['is', 'not'] }
// 's after these words is "is" ("let's" is "let us"); after anything else it is a possessive.
const S_IS = new Set(['it', 'he', 'she', 'that', 'what', 'where', 'who', 'there', 'here', 'how', 'when', 'why', 'this', 'everything', 'nothing', 'something'])
// "its" is heard the same as "it's", and recognition writes either.
const SPELLINGS = {
  ok: ['okay'], alright: ['all', 'right'], cannot: ['can', 'not'], gonna: ['going', 'to'], wanna: ['want', 'to'],
  gotta: ['got', 'to'], mr: ['mister'], dr: ['doctor'], its: ['it', 'is'], till: ['until'], til: ['until'],
}
// Sounds the same, so speech recognition writes either one: compared as one key.
const HOMOPHONES = {
  to: '2', too: '2', two: '2', for: '4', four: '4', fore: '4', won: '1', one: '1', ate: '8', eight: '8',
  write: 'right', hear: 'here', buy: 'by', bye: 'by', know: 'no', knew: 'new', weak: 'week', meat: 'meet',
  sea: 'see', our: 'hour', their: 'there', whether: 'weather', wear: 'where', son: 'sun', pair: 'pear',
  pare: 'pear', male: 'mail', sale: 'sail', piece: 'peace', flour: 'flower', break: 'brake',
}
// Hesitations recognition sometimes writes down, and words that carry nothing ("o'clock": "at 7" = "at seven o'clock").
const DROP = new Set(['um', 'umm', 'uh', 'uhm', 'er', 'erm', 'hmm', 'mm', 'ah', "o'clock", 'oclock'])

/** One raw word → its comparison words (contractions expanded, spelling variants unified). */
function expandWord(w) {
  if (SPELLINGS[w]) return SPELLINGS[w]
  if (NOT_IRREGULAR[w]) return NOT_IRREGULAR[w]
  let m = w.match(/^([a-z]+)n't$/)
  if (m) return [m[1], 'not']
  if (w === "let's") return ['let', 'us']
  m = w.match(/^([a-z]+)'(m|re|ve|ll|d|s)$/)
  if (m) {
    const [, base, tail] = m
    if (tail === 's') return S_IS.has(base) ? [base, 'is'] : [w]
    return [base, { m: 'am', re: 'are', ve: 'have', ll: 'will', d: 'would' }[tail]]
  }
  return [w]
}

/** Words of a sentence for matching: [{ raw, key }], raw '' for the 2nd half of a contraction. */
function matchTokens(text) {
  const s = normalizeAnswer(text, { keepCase: true })
    .replace(/\be-mail/gi, 'email')
    // $12.50 → 12 dollars 50, $40 → 40 dollars
    .replace(/\$\s?(\d[\d,]*)(?:\.(\d{1,2}))?/g, (_, d, c) => `${d} dollars${c ? ` ${c}` : ''}`)
    // 1,200 → 1200
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    // 7:30 → 7 30, 7:00 → 7
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, mm) => (mm === '00' ? h : `${h} ${mm}`))
    .replace(/(\d)%/g, '$1 percent')
    // 7pm / 7p.m. → 7 pm
    .replace(/(\d)\s*([ap])\.?m\b\.?/gi, (_, d, ap) => `${d} ${ap}m`)
  const raws = s.split(/[\s/–—]+|(?<=[\p{L}\p{N}])-(?=[\p{L}\p{N}])/u).filter(Boolean)
  const words = []
  for (const r of raws) {
    let w = r.toLowerCase().replace(/^[^\p{L}\p{N}'$%]+|[^\p{L}\p{N}%]+$/gu, '').replace(/^'+|'+$/g, '')
    if (!w) continue
    if (/^([a-z]\.)+[a-z]?$/.test(w)) w = w.replace(/\./g, '') // a.m. → am, U.S. → us, o.k. → ok
    const parts = expandWord(w)
    parts.forEach((key, i) => words.push({ raw: i === 0 ? r.replace(/[.,!?;:"]+$/, '').replace(/^["(]+/, '') : '', key }))
  }

  // Numbers: "twenty five" / "twenty-five" / "25" → 25; "a hundred" stays words; ordinals → 1st…
  const out = []
  for (let i = 0; i < words.length; i += 1) {
    const { key } = words[i]
    if (DROP.has(key)) continue
    if (key in ORD) {
      out.push({ raw: words[i].raw, key: ordSuffix(ORD[key]) })
      continue
    }
    if (/^\d+(st|nd|rd|th)$/.test(key)) {
      out.push({ raw: words[i].raw, key: ordSuffix(Number.parseInt(key, 10)) })
      continue
    }
    if (key in NUM) {
      let n = NUM[key]
      let raw = words[i].raw
      // tens + a unit: twenty five → 25, twenty-first → 21st
      const next = words[i + 1]?.key
      if (n >= 20 && n % 10 === 0 && next != null) {
        if (NUM[next] > 0 && NUM[next] < 10) {
          n += NUM[next]
          raw = `${raw} ${words[i + 1].raw}`
          i += 1
        } else if (ORD[next] > 0 && ORD[next] < 10) {
          out.push({ raw: `${raw} ${words[i + 1].raw}`, key: ordSuffix(n + ORD[next]) })
          i += 1
          continue
        }
      }
      if (words[i + 1]?.key === 'hundred') {
        n *= 100
        raw = `${raw} ${words[i + 1].raw}`
        i += 1
        if (words[i + 1]?.key === 'and' && words[i + 2]?.key in NUM) i += 1
        const k1 = words[i + 1]?.key
        if (k1 in NUM && NUM[k1] > 0) {
          let rest = NUM[k1]
          raw = `${raw} ${words[i + 1].raw}`
          i += 1
          const k2 = words[i + 1]?.key
          if (rest >= 20 && rest % 10 === 0 && NUM[k2] > 0 && NUM[k2] < 10) {
            rest += NUM[k2]
            i += 1
          }
          n += rest
        }
      }
      out.push({ raw, key: String(n) })
      continue
    }
    if (/^\d+$/.test(key)) {
      out.push({ raw: words[i].raw, key: String(Number.parseInt(key, 10)) })
      continue
    }
    out.push(words[i])
  }
  return out.map((t) => ({ raw: t.raw, key: HOMOPHONES[t.key] || t.key }))
}

/** Comparison keys of a sentence (exported for tests and option de-duplication). */
export function matchKeys(text) {
  return matchTokens(text).map((t) => t.key)
}

/** LCS table of two key lists: L[i][j] = LCS of a[i:] and b[j:]. */
function lcsTable(a, b) {
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      L[i][j] = a[i].key === b[j].key ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
    }
  }
  return L
}

/**
 * Word diff of what was heard against an expected line, in the shape of lib/compare.js wordDiff()
 * (so components/exercises/DiffView renders it). Contractions, numbers and spelling variants
 * count as the same word.
 */
function spokenDiff(g, e, L) {
  const tokens = []
  let extras = []
  let missing = []
  const shown = (t) => t.raw || t.key
  const flush = () => {
    const k = Math.min(extras.length, missing.length)
    for (let x = 0; x < k; x += 1) tokens.push({ word: shown(extras[x]), expected: shown(missing[x]), status: 'wrong' })
    for (let x = k; x < missing.length; x += 1) tokens.push({ word: shown(missing[x]), expected: shown(missing[x]), status: 'missing' })
    for (let x = k; x < extras.length; x += 1) tokens.push({ word: shown(extras[x]), status: 'extra' })
    extras = []
    missing = []
  }
  let i = 0
  let j = 0
  while (i < g.length || j < e.length) {
    if (i < g.length && j < e.length && g[i].key === e[j].key) {
      flush()
      // The 2nd half of a contraction has no text of its own: "I'm" already shows it.
      if (g[i].raw) tokens.push({ word: g[i].raw, expected: shown(e[j]), status: 'ok' })
      i += 1
      j += 1
    } else if (j >= e.length || (i < g.length && L[i + 1][j] >= L[i][j + 1])) {
      extras.push(g[i])
      i += 1
    } else {
      missing.push(e[j])
      j += 1
    }
  }
  flush()
  return { correct: tokens.every((t) => t.status === 'ok'), tokens }
}

// Words that turn a line's meaning around when one is missing or added ("I won't be late" /
// "I will be late"), and person words that must not swap ("It's up to you" / "It's up to me").
const NEGATION = new Set(['not', 'never'])
const PERSON = new Set(['i', 'me', 'my', 'mine', 'you', 'your', 'yours', 'we', 'us', 'our', 'he', 'him', 'his', 'she', 'her', 'they', 'them', 'their'])

/** Similarity of two key lists that counts extra words too (Dice on the LCS): 2·LCS / (|a| + |b|). */
function dice(a, b) {
  if (!a.length || !b.length) return 0
  return (2 * lcsTable(a, b)[0][0]) / (a.length + b.length)
}

/**
 * Why a transcript that has the line's words still says something else, or null:
 *  'negation' — a not / never of the line is missing, or one was added
 *  'person'   — a person word of the line was replaced by another (you → me)
 * Walks the same alignment as spokenDiff: a run of missing words against a run of extra words.
 */
function meaningChange(g, e, L) {
  const neg = (list) => list.filter((t) => NEGATION.has(t.key)).length
  if (neg(g) !== neg(e)) return 'negation'
  let extras = []
  let missing = []
  let swapped = false
  const flush = () => {
    const out = extras.filter((t) => PERSON.has(t.key)).map((t) => t.key)
    const gone = missing.filter((t) => PERSON.has(t.key)).map((t) => t.key)
    if (out.length && gone.length && out.some((k) => !gone.includes(k))) swapped = true
    extras = []
    missing = []
  }
  let i = 0
  let j = 0
  while (i < g.length || j < e.length) {
    if (i < g.length && j < e.length && g[i].key === e[j].key) {
      flush()
      i += 1
      j += 1
    } else if (j >= e.length || (i < g.length && L[i + 1][j] >= L[i][j + 1])) {
      extras.push(g[i])
      i += 1
    } else {
      missing.push(e[j])
      j += 1
    }
  }
  flush()
  return swapped ? 'person' : null
}

/**
 * Compare what speech recognition heard with a line and its alternatives.
 * Case, punctuation, contractions (I'm / I am, don't / do not, I'd / I would, it's / it is …),
 * numbers (two / 2, twenty-five / 25, first / 1st, $40 / forty dollars, 7:30 / seven thirty),
 * spelling variants (OK / okay) and homophones recognition mixes up (to / two, for / four) are
 * ignored. Accepted when ≥ 80% of the expected words are there in order and the meaning has not
 * turned: extra words don't count, except a not / never more or less than the line has, a person
 * word swapped for another (you → me), or a transcript at least as close to one of `avoid` (the
 * line's blunt / wrong appropriateness choices) as to the line.
 * @param {string|string[]} transcript one transcript or recognition alternatives (best first)
 * @param {string[]|string} expected [en, ...alts]
 * @param {{ avoid?: string[] }} [opts] sentences that must not be accepted (choices[].en that are not 'good')
 * @returns {{ ok: boolean, score: number, best: string, bestIndex: number, heard: string,
 *   reason: null|'negation'|'person'|'avoid', diff: { correct: boolean, tokens: object[] } }}
 *   best: the expected sentence closest to what was heard; heard: the transcript used;
 *   reason: why a transcript with enough of the words was still not accepted;
 *   diff: heard against best (lib/compare.js wordDiff shape)
 */
export function matchSpoken(transcript, expected, { avoid = [] } = {}) {
  const heardList = (Array.isArray(transcript) ? transcript : [transcript]).map((t) => String(t ?? '').trim()).filter(Boolean)
  const list = (Array.isArray(expected) ? expected : [expected]).map((t) => String(t ?? '').trim()).filter(Boolean)
  const lineKeys = list.map((x) => matchTokens(x))
  const avoidKeys = (Array.isArray(avoid) ? avoid : [avoid])
    .map((t) => String(t ?? '').trim())
    .filter(Boolean)
    .map((x) => matchTokens(x))
  let best = null
  for (const [hi, heard] of (heardList.length ? heardList : ['']).entries()) {
    const g = matchTokens(heard)
    // Closer to a blunt / wrong choice than to every form of the line: that choice was said.
    const closeToLine = Math.max(0, ...lineKeys.map((e) => dice(g, e)))
    const likeAvoided = avoidKeys.some((a) => dice(g, a) >= closeToLine - 1e-9)
    for (const [ei, e] of lineKeys.entries()) {
      if (!e.length) continue
      const L = lcsTable(g, e)
      const common = L[0][0]
      const score = common / e.length
      const extra = g.length - common
      const enough = g.length > 0 && score >= ACCEPT_SCORE - 1e-9
      const reason = !enough ? null : meaningChange(g, e, L) || (likeAvoided ? 'avoid' : null)
      const ok = enough && !reason
      // Accepted first; then higher score; then fewer extra words; then the first transcript and sentence.
      const better =
        !best ||
        (ok && !best.ok) ||
        (ok === best.ok &&
          (score > best.score + 1e-9 || (Math.abs(score - best.score) < 1e-9 && extra < best.extra)))
      if (better) best = { ok, reason, score, extra, hi, ei, heard, g, e, L }
    }
  }
  if (!best) {
    return { ok: false, score: 0, best: list[0] || '', bestIndex: 0, heard: heardList[0] || '', reason: null, diff: { correct: false, tokens: [] } }
  }
  return {
    ok: best.ok,
    score: Math.round(best.score * 100) / 100,
    best: list[best.ei],
    bestIndex: best.ei,
    heard: best.heard,
    reason: best.reason,
    diff: spokenDiff(best.g, best.e, best.L),
  }
}

/* ---------------------------------------------------------------- progress */

/**
 * Can the role-play of this lesson be opened? The lesson must be open (learning.isStageLessonUnlocked:
 * S3 lessons once S3 is unlocked and in order) or already started.
 */
export function isRoleplayUnlocked(lessonId, progress = getState().progress) {
  if (progress.lessons?.[lessonId]) return true
  return isStageLessonUnlocked(lessonId, progress)
}

/**
 * Save a finished run: progress.roleplay[lessonId] = { doneAt, best, last, mode }.
 * doneAt is the first time a run was finished; best / last are the share of learner lines
 * accepted on the first try (0..1). Also logs the minutes spent (when given).
 * A swapped-role run (`swapped`: the learner played the other speaker, without alts or choices)
 * only logs its minutes: the record is about the learner's own role.
 * @param {string} lessonId
 * @param {{ score: number, mode: 'speech'|'choose', minutes?: number, swapped?: boolean }} result
 */
export function recordRoleplay(lessonId, { score, mode, minutes = 0, swapped = false } = {}) {
  const s = Math.max(0, Math.min(1, Number(score) || 0))
  const last = Math.round(s * 100) / 100
  if (!swapped) update((draft) => {
    if (!draft.progress.roleplay || typeof draft.progress.roleplay !== 'object') draft.progress.roleplay = {}
    const prev = draft.progress.roleplay[lessonId]
    draft.progress.roleplay[lessonId] = {
      doneAt: prev?.doneAt || new Date().toISOString(),
      best: Math.max(last, Number(prev?.best) || 0),
      last,
      mode: mode === 'speech' ? 'speech' : 'choose',
    }
  })
  const m = Number(minutes)
  if (Number.isFinite(m) && m > 0) logActivity({ minutes: Math.min(m, MAX_RUN_MINUTES) })
}

/** One run never logs more than this (a tab left open is not study time). */
export const MAX_RUN_MINUTES = 30

/**
 * @returns {{ done: boolean, doneAt: string|null, best: number|null, last: number|null, mode: string|null }}
 */
export function roleplayStatus(lessonId, progress = getState().progress) {
  const rec = progress.roleplay?.[lessonId]
  if (!rec || !rec.doneAt) return { done: false, doneAt: null, best: null, last: null, mode: null }
  return { done: true, doneAt: rec.doneAt, best: rec.best ?? null, last: rec.last ?? null, mode: rec.mode ?? null }
}
