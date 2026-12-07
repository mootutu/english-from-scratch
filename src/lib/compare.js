import { normalizeAnswer } from './normalize'

// Leading / trailing punctuation (anything that is not a letter or digit) is ignored when comparing.
const EDGE_PUNCT = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu

/** "name ?" → "name?" so a separate punctuation token sticks to its word. */
export function tidySpacing(text) {
  return String(text ?? '').replace(/\s+([.,!?;:])/g, '$1')
}

function tokenize(text) {
  return tidySpacing(normalizeAnswer(text, { keepCase: true }))
    .split(' ')
    .filter(Boolean)
    .map((raw) => ({ raw, key: normalizeAnswer(raw).replace(EDGE_PUNCT, '') }))
    .filter((t) => t.key)
}

/**
 * Word-level diff of a learner's answer against the expected sentence (LCS alignment).
 * Case and punctuation are ignored. Adjacent missing + extra words are reported as 'wrong'.
 * @returns {{ correct: boolean, tokens: { word: string, status: 'ok'|'wrong'|'missing'|'extra', expected?: string }[] }}
 *   word: what the learner wrote (ok / wrong / extra) or the expected word (missing);
 *   expected: the expected word (ok / wrong / missing).
 */
export function wordDiff(given, expected) {
  const g = tokenize(given)
  const e = tokenize(expected)
  const n = g.length
  const m = e.length
  // L[i][j] = LCS length of g[i:] and e[j:]
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      L[i][j] = g[i].key === e[j].key ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
    }
  }

  const tokens = []
  let extras = []
  let missing = []
  const flush = () => {
    const k = Math.min(extras.length, missing.length)
    for (let x = 0; x < k; x += 1) {
      tokens.push({ word: extras[x].raw, expected: missing[x].raw, status: 'wrong' })
    }
    for (let x = k; x < missing.length; x += 1) tokens.push({ word: missing[x].raw, expected: missing[x].raw, status: 'missing' })
    for (let x = k; x < extras.length; x += 1) tokens.push({ word: extras[x].raw, status: 'extra' })
    extras = []
    missing = []
  }

  let i = 0
  let j = 0
  while (i < n || j < m) {
    if (i < n && j < m && g[i].key === e[j].key) {
      flush()
      tokens.push({ word: g[i].raw, expected: e[j].raw, status: 'ok' })
      i += 1
      j += 1
    } else if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) {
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

/** Number of tokens that are not 'ok' (used to pick the closest accepted sentence). */
export function diffErrors(diff) {
  return diff.tokens.filter((t) => t.status !== 'ok').length
}

/** Short Chinese summary of a diff, e.g. "写错 1 个词，漏了 1 个词". */
export function diffSummaryZh(diff) {
  if (!diff) return ''
  const count = (s) => diff.tokens.filter((t) => t.status === s).length
  const parts = []
  if (count('wrong')) parts.push(`写错 ${count('wrong')} 个词`)
  if (count('missing')) parts.push(`漏了 ${count('missing')} 个词`)
  if (count('extra')) parts.push(`多了 ${count('extra')} 个词`)
  return parts.join('，')
}

/** Small deterministic PRNG so the same content always gets the same order. */
function seeded(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

/** Deterministic Fisher–Yates shuffle (returns a new array). */
export function seededShuffle(list, seed) {
  const out = [...list]
  const rand = seeded(String(seed))
  for (let i = out.length - 1; i > 0; i -= 1) {
    const r = Math.floor(rand() * (i + 1))
    ;[out[i], out[r]] = [out[r], out[i]]
  }
  return out
}

/** Contains Chinese characters → 'zh', else 'en' (for lang attributes). */
export function langOf(text) {
  return /[㐀-鿿豈-﫿]/.test(String(text ?? '')) ? 'zh-CN' : 'en'
}

/** Split a sentence on its gap (___ or longer) → [before, after]; after is null when there is no gap. */
export function splitGap(sentence) {
  const s = String(sentence ?? '')
  const m = s.match(/_{2,}/)
  if (!m) return [s, null]
  return [s.slice(0, m.index), s.slice(m.index + m[0].length)]
}

/**
 * The sentence with its gap filled in, as a model answer: a hint in brackets right after the gap
 * ("She ___ (work) in a hospital.") is dropped, so it reads "She works in a hospital."
 */
export function fillGap(sentence, word) {
  const [before, after] = splitGap(sentence)
  if (after == null) return `${before} ${word}`
  return `${before}${word}${after.replace(/^[ \t]*[(（][^)）]*[)）]/, '')}`
}

/**
 * A Chinese meaning shown as a question ("which word means …?"): notes in brackets that contain
 * English are dropped, since they often give the answer away (学习（三单 studies） → 学习,
 * 很多；（how many）多少 → 很多；多少). Falls back to the full text if nothing would be left.
 */
export function meaningZh(zh) {
  const full = String(zh ?? '')
  const short = full
    .replace(/[(（][^)）]*[A-Za-z][^)）]*[)）]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/；{2,}/g, '；')
    .replace(/^[；\s]+|[；\s]+$/g, '')
    .trim()
  return /[㐀-鿿]/.test(short) ? short : full
}

/* ---------- Transform exercises (content/README.md, "Exercise type transform") ---------- */

const FINAL_MARKS = /[.?!]+$/

/**
 * A full sentence split for the transform comparison: full-width punctuation and curly quotes
 * normalized, spaces collapsed ("here ." → "here."), the first letter lower-cased (only the first
 * letter is case-insensitive) and the final . ? ! taken off.
 * @returns {{ body: string, mark: string }} mark: '.' / '?' / '!' ('??' and '?!' count as '?'), '' when
 *   none, or the whole run when it has both '.' and '?' ('?.'), which is never the right type
 */
export function sentenceParts(text) {
  const s = tidySpacing(normalizeAnswer(text, { keepCase: true }))
  const m = s.match(FINAL_MARKS)
  const body = (m ? s.slice(0, m.index) : s).trimEnd().replace(/\p{L}/u, (c) => c.toLowerCase())
  if (!m) return { body, mark: '' }
  // "??" / "..." are one mark, and "!" next to another mark is only emphasis ("?!?" is a question).
  // A run with both "." and "?" ("?." ".?") is kept whole: it matches no expected mark, so a
  // statement-vs-question slip is never accepted.
  const run = m[0]
  const mark = run.includes('.') && run.includes('?') ? run : run.includes('?') ? '?' : run.includes('.') ? '.' : '!'
  return { body, mark }
}

/**
 * Check a typed transform answer against every accepted sentence.
 * Rules: trim, collapse spaces, normalize full-width punctuation and curly quotes, case-insensitive on
 * the first letter only; a final . / ? / ! must be the same type as the first answer's (missing final
 * punctuation is accepted).
 * @param {string} given what the learner typed
 * @param {string[]} answers accepted full sentences (the first one sets the expected final mark)
 * @returns {{
 *   correct: boolean,
 *   matchIndex: number,        // index of the accepted sentence that matched, -1 when wrong
 *   closest: string,           // the matched sentence, or the accepted sentence with the fewest word errors
 *   diff: ReturnType<typeof wordDiff>, // word diff of given against closest
 *   wordsOk: boolean,          // every word matches closest (only punctuation / capitals differ)
 *   markWrong: boolean,        // the final mark is present and of the wrong type
 *   capitalMissed: boolean,    // accepted, but the first letter was not capitalised like the answer
 *   markMissing: boolean,      // accepted, but without the final . / ? / !
 * }}
 */
export function transformMatch(given, answers = []) {
  const list = (Array.isArray(answers) ? answers : [answers]).filter((a) => String(a ?? '').trim())
  const g = sentenceParts(given)
  const expectedMark = list.length ? sentenceParts(list[0]).mark : ''
  const markOk = !g.mark || !expectedMark || g.mark === expectedMark
  const empty = !g.body

  let matchIndex = -1
  if (!empty && markOk) matchIndex = list.findIndex((a) => sentenceParts(a).body === g.body)
  const correct = matchIndex >= 0

  let closest = correct ? list[matchIndex] : list[0] || ''
  let diff = wordDiff(given, closest)
  if (!correct && !empty) {
    // Fewest word errors; on a tie, the most words in common; on a tie again, the earlier answer.
    const score = (d) => [diffErrors(d), -d.tokens.filter((t) => t.status === 'ok').length]
    let best = score(diff)
    for (const a of list.slice(1)) {
      const d = wordDiff(given, a)
      const sc = score(d)
      if (sc[0] < best[0] || (sc[0] === best[0] && sc[1] < best[1])) {
        best = sc
        closest = a
        diff = d
      }
    }
  }

  const typed = normalizeAnswer(given, { keepCase: true })
  const firstLetter = (s) => (String(s).match(/\p{L}/u) || [''])[0]
  return {
    correct,
    matchIndex,
    closest,
    diff,
    wordsOk: !empty && diff.correct,
    markWrong: !markOk,
    capitalMissed: correct && firstLetter(typed) !== firstLetter(closest),
    markMissing: correct && !g.mark && Boolean(sentenceParts(closest).mark),
  }
}
