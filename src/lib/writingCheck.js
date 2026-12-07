// Mechanical writing check (docs/ROADMAP.md, 写作与锚定范文): the mistakes a Chinese IME
// and Chinese habits produce, each with a one-tap fix. No grammar checking here — content is
// judged by the learner against the checklist and the anchor texts.
//
//   checkWriting(text) → { ok, empty, sentences, issues: [{ type, titleZh, detailZh, count, samples, fixable }] }
//   fixIssue(text, type) → text with every problem of that type fixed
//   fixAll(text) → text with every fixable problem fixed (in a safe order)
//   countWords(text) → number of words (tokens with a letter or digit)
//   pastTenseHits(text, opts) → the past-tense verb forms in a text (was/were, -ed, listed past forms)
//   checkEssay(text, opts) → { words, past, points, max, formatCounts, checks: [{ id, ok, titleZh, detailZh }] }
//                            the S2 gate's five word-based writing checks (content/README.md, M3b)

const FULLWIDTH_MAP = {
  '，': ',',
  '。': '.',
  '？': '?',
  '！': '!',
  '：': ':',
  '；': ';',
  '“': '"',
  '”': '"',
  '（': '(',
  '）': ')',
  '、': ',',
  '　': ' ',
}
// Chinese punctuation / full-width space, plus full-width ASCII letters and digits (Ａ, １ …).
const FULLWIDTH_RE = /[，。？！：；“”（）、　]|[Ａ-Ｚａ-ｚ０-９]/g
const QUESTION_START =
  /^(what|where|who|whose|when|why|how|which|do|does|did|are|is|am|can|could|would|will|have|has|may)\b/i

const SAMPLE_RADIUS = 12

function excerpt(text, index, length) {
  const from = Math.max(0, index - SAMPLE_RADIUS)
  const to = Math.min(text.length, index + length + SAMPLE_RADIUS)
  return `${from > 0 ? '…' : ''}${text.slice(from, to).replace(/\n/g, ' ')}${to < text.length ? '…' : ''}`
}

function collect(text, re) {
  const out = []
  re.lastIndex = 0
  let m = re.exec(text)
  while (m) {
    out.push({ index: m.index, length: m[0].length, match: m[0] })
    if (m[0].length === 0) re.lastIndex += 1
    m = re.exec(text)
  }
  return out
}

/* ---------------------------------------------------------------- detectors */

// Start of text / line, or after . ? ! (also the full-width ones) and spaces / closing quotes.
const SENTENCE_START = /(^|[.?!。？！]["'”’)]?[ \t　]+|\n[ \t　]*)([a-z])/g
// "a.m. in the morning", "Mr. smith" … — a dot after these doesn't end the sentence.
const ABBREV_BEFORE = /(?:\b(?:a\.m|p\.m|e\.g|i\.e|etc|vs|Mr|Mrs|Ms|Dr|St)\.["'”’)]?[ \t　]+)$/i

function isRealStart(text, index) {
  return !ABBREV_BEFORE.test(text.slice(Math.max(0, index - 12), index))
}

/** Positions of letters that start a sentence but are lowercase. */
function lowerSentenceStarts(text) {
  const hits = []
  SENTENCE_START.lastIndex = 0
  let m = SENTENCE_START.exec(text)
  while (m) {
    const index = m.index + m[1].length
    // "i" alone is reported by the standalone-i rule instead.
    if (!/^i(?![\p{L}\p{N}])/u.test(text.slice(index, index + 2)) && isRealStart(text, index)) {
      hits.push({ index, length: 1, match: m[2] })
    }
    m = SENTENCE_START.exec(text)
  }
  return hits
}

const LOWER_I = /(?<![\p{L}\p{N}'’])i(?![\p{L}\p{N}])/gu
const DOUBLE_SPACE = / {2,}/g
const SPACE_BEFORE_PUNCT = /(?<=[\p{L}\p{N}]) +(?=[,.?!;:])/gu
// "Hi,I'm" / "Lee.I'm" — comma etc. directly followed by a letter; a dot only before a capital
// (so "a.m." and "e.g." are not flagged).
const MISSING_SPACE_AFTER = /[,;:?!](?=[A-Za-z])|\.(?=I\b|[A-Z][a-z])/g

/** Lines (or the whole text) that end without . ? or ! */
function missingFinal(text) {
  const hits = []
  let offset = 0
  for (const line of text.split('\n')) {
    const trimmed = line.replace(/[\s　]+$/, '')
    if (/[\p{L}\p{N}]/u.test(trimmed) && !/[.?!。？！]["'”’)]?$/.test(trimmed)) {
      hits.push({ index: offset + trimmed.length, length: 0, match: '', line: trimmed })
    }
    offset += line.length + 1
  }
  return hits
}

/* ---------------------------------------------------------------- fixers */

function capitalizeStarts(text) {
  return text.replace(SENTENCE_START, (all, pre, ch, offset) =>
    isRealStart(text, offset + pre.length) ? pre + ch.toUpperCase() : all,
  )
}

function fixFullwidth(text) {
  return text
    .replace(FULLWIDTH_RE, (ch, offset, whole) => {
      if (FULLWIDTH_MAP[ch] === undefined) return String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
      const out = FULLWIDTH_MAP[ch]
      // "Hi，I'm" / "Lee。I'm" → the space English expects after the punctuation mark.
      return /^[,.?!:;]$/.test(out) && /[A-Za-zＡ-Ｚａ-ｚ]/.test(whole[offset + 1] || '') ? `${out} ` : out
    })
}

function addFinalPunct(text) {
  return text
    .split('\n')
    .map((line) => {
      const trimmed = line.replace(/[\s　]+$/, '')
      if (!/[\p{L}\p{N}]/u.test(trimmed) || /[.?!。？！]["'”’)]?$/.test(trimmed)) return line
      // Last sentence on the line decides: a question word in front → "?".
      const last = trimmed.split(/(?<=[.?!])\s+/).pop() || trimmed
      return `${trimmed}${QUESTION_START.test(last.trim()) ? '?' : '.'}${line.slice(trimmed.length)}`
    })
    .join('\n')
}

const BLANK = /_{2,}/g

const RULES = [
  {
    type: 'blank',
    titleZh: '还有没填的空',
    detailZh: '把 ___ 换成你自己的内容，比如名字、城市或工作。',
    find: (t) => collect(t, BLANK),
    fix: null,
  },
  {
    type: 'fullwidth',
    titleZh: '有中文标点或全角字符',
    detailZh: '英文要用半角标点：, . ? ! : ; " 和普通空格。中文输入法打出来的 ，。？！ 看起来很像，但不一样。',
    find: (t) => collect(t, FULLWIDTH_RE),
    fix: fixFullwidth,
  },
  {
    type: 'lowerI',
    titleZh: '单独的 i 要大写',
    detailZh: '「我」在英语里永远写成大写 I，在句中也一样：I\'m Lee. / Lee and I …',
    find: (t) => collect(t, LOWER_I),
    fix: (t) => t.replace(LOWER_I, 'I'),
  },
  {
    type: 'capital',
    titleZh: '句首字母要大写',
    detailZh: '每个句子的第一个字母大写，包括新起一行的句子。',
    find: lowerSentenceStarts,
    fix: capitalizeStarts,
  },
  {
    type: 'final',
    titleZh: '句末缺标点',
    detailZh: '每句话结尾要有句号 . 或问号 ?（中文的「。」不算）。',
    find: missingFinal,
    fix: addFinalPunct,
  },
  {
    type: 'spaceAfter',
    titleZh: '标点后面少了空格',
    detailZh: '英文里逗号、句号后面要空一格再写下一个词：Hi, I\'m Lee.',
    find: (t) => collect(t, MISSING_SPACE_AFTER),
    fix: (t) => t.replace(MISSING_SPACE_AFTER, (p) => `${p} `),
  },
  {
    type: 'spaceBefore',
    titleZh: '标点前面多了空格',
    detailZh: '标点紧跟在词后面，前面不空格：Lee. 而不是 Lee .',
    find: (t) => collect(t, SPACE_BEFORE_PUNCT),
    fix: (t) => t.replace(SPACE_BEFORE_PUNCT, ''),
  },
  {
    type: 'doubleSpace',
    titleZh: '有连续的空格',
    detailZh: '词和词之间只空一格。',
    find: (t) => collect(t, DOUBLE_SPACE),
    fix: (t) => t.replace(DOUBLE_SPACE, ' '),
  },
]

/** Rough sentence count (for "写 3 句话" prompts). */
export function countSentences(text) {
  return String(text ?? '')
    .split(/(?<=[.?!。？！])\s*|\n+/)
    .filter((s) => /[\p{L}]{2,}|\bI\b/u.test(s)).length
}

/**
 * Check a short English text for mechanical problems.
 * @param {string} text
 */
export function checkWriting(text) {
  const t = String(text ?? '')
  const empty = !/[\p{L}]/u.test(t)
  const issues = []
  if (!empty) {
    for (const rule of RULES) {
      const hits = rule.find(t)
      if (!hits.length) continue
      issues.push({
        type: rule.type,
        titleZh: rule.titleZh,
        detailZh: rule.detailZh,
        count: hits.length,
        fixable: Boolean(rule.fix),
        samples: [...new Set(hits.slice(0, 3).map((h) => (h.line !== undefined ? h.line : excerpt(t, h.index, h.length))))],
      })
    }
  }
  return { ok: !empty && issues.length === 0, empty, sentences: countSentences(t), issues }
}

/** Fix every problem of one type. Unknown types return the text unchanged. */
export function fixIssue(text, type) {
  const rule = RULES.find((r) => r.type === type)
  return rule?.fix ? rule.fix(String(text ?? '')) : String(text ?? '')
}

/** Fix everything fixable, in an order where earlier fixes don't create later problems. */
export function fixAll(text) {
  let t = String(text ?? '')
  for (const type of ['fullwidth', 'spaceBefore', 'spaceAfter', 'doubleSpace', 'lowerI', 'final', 'capital']) {
    t = fixIssue(t, type)
  }
  return t
}

/* ---------------------------------------------------------------- word-based checks (S2 gate) */

/** Words in a text: whitespace-separated tokens with a letter or digit in them. */
export function countWords(text) {
  return String(text ?? '')
    .split(/[\s　]+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length
}

const WORD_RE = /[A-Za-z]+(?:['’][A-Za-z]+)*/g
// -ed words that are not past forms.
const NOT_PAST_ED = new Set([
  'need', 'feed', 'seed', 'weed', 'shed', 'sled', 'bred', 'speed', 'bleed', 'breed', 'greed', 'indeed',
  'hundred', 'naked', 'wicked', 'sacred', 'ragged', 'rugged', 'beloved', 'kindred', 'fred', 'ted', 'ned',
  'jed', 'red', 'bed', 'wed', 'fed',
])
// After these an -ed word is an adjective or passive (was tired, feel bored), not one more past verb.
const ADJ_BEFORE = new Set([
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'very', 'so', 'too', 'really', 'quite', 'a', 'an',
  'the', 'feel', 'feels', 'felt', 'get', 'gets', 'got', 'look', 'looks', 'looked', 'seem', 'seems', 'seemed',
  'not', 'bit', 'more', 'most',
  // Contracted and negative be-forms (the text's ’ is read as '): I'm tired, it's closed, I wasn't bored.
  "i'm", "you're", "we're", "they're", "he's", "she's", "it's", "that's", "there's", "isn't", "aren't",
  "wasn't", "weren't",
])
// After these a past form spelt like its base (put, read, cut …) is the base form.
const BASE_BEFORE = new Set([
  'to', 'will', 'can', 'could', 'would', 'should', 'must', 'may', 'might', 'do', 'does', 'did', "don't",
  "doesn't", "didn't", "can't", "won't", "let's", 'please',
])

/**
 * Past-tense verb forms in a text, in order: was / were (also wasn't / weren't), any form in
 * `pastForms` (didn't counts as did), and -ed words, except an -ed word right after a be-verb or
 * feel / get / look / very … (I was tired: one past form, not two) and a few -ed words that are no
 * verbs (need, red, hundred). A form in `sameAsBase` (put, read) counts unless it follows to / can /
 * will / do / didn't … (to read, didn't put). The check is lenient: "I read every day" still counts.
 * @param {string} text
 * @param {{ pastForms?: string[], sameAsBase?: string[] }} opts
 * @returns {string[]} the words as written
 */
export function pastTenseHits(text, { pastForms = [], sameAsBase = [] } = {}) {
  const past = new Set(['was', 'were', ...pastForms.map((p) => String(p).toLowerCase())])
  const same = new Set(sameAsBase.map((p) => String(p).toLowerCase()))
  const hits = []
  let prev = ''
  for (const m of String(text ?? '').matchAll(WORD_RE)) {
    const word = m[0]
    const t = word.toLowerCase().replace(/’/g, "'")
    const head = t.endsWith("n't") ? t.slice(0, -3) : t
    let hit = false
    if (past.has(head)) hit = !(same.has(head) && head === t && BASE_BEFORE.has(prev))
    else if (head === t && /^[a-z]{2,}ed$/.test(t) && !NOT_PAST_ED.has(t) && !ADJ_BEFORE.has(prev)) hit = true
    if (hit) hits.push(word)
    prev = t
  }
  return hits
}

const TITLE_SMALL_WORDS = /^(?:a|an|the|of|in|on|at|to|and|or|for|with|my|our)$/
const normTitle = (x) =>
  String(x ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/**
 * A title on the first line ("Last Weekend", as the task shows it), followed by the text: a line of
 * at most 6 words with no punctuation that is the task's title (any case) or, up to 4 words, in Title
 * Case. A heading takes no full stop, so the checks leave it out. → { title, body } or null.
 */
function splitTitle(text, title) {
  const m = /^[\s　]*([^\n]*)\n/.exec(text)
  if (!m) return null
  const line = m[1].replace(/[\s　]+$/, '')
  const body = text.slice(m[0].length)
  if (!/[\p{L}\p{N}]/u.test(body) || !/[A-Za-z]/.test(line) || /[.?!,;:。？！，；：]/.test(line)) return null
  const words = line.split(/[\s　]+/).filter(Boolean)
  if (words.length > 6) return null
  const isTaskTitle = Boolean(normTitle(title)) && normTitle(line) === normTitle(title)
  const titleCase = words.length <= 4 && /^[A-Z]/.test(words[0]) && words.every((w) => /^[A-Z]/.test(w) || TITLE_SMALL_WORDS.test(w))
  return isTaskTitle || titleCase ? { title: line, body } : null
}

/**
 * The S2 gate's writing checks (content/README.md, M3b "s2.json" writing): one point each for
 * the text after a title line, if the learner copied the title (splitTitle; it doesn't count):
 *  words   ≥ minWords words
 *  capital every sentence starts with a capital
 *  i       I capitalised
 *  punct   half-width punctuation, and every sentence / line ends with . ? or !
 *  past    ≥ minPast past-tense verb forms (pastTenseHits)
 * The three format checks only count once the text has half of minWords: a few tidy words are not
 * a piece of writing (formatCounts false → they show as not met, with that reason).
 * @param {string} text
 * @param {{ minWords?: number, minPast?: number, pastForms?: string[], sameAsBase?: string[], title?: string }} opts
 */
export function checkEssay(text, { minWords = 40, minPast = 4, pastForms = [], sameAsBase = [], title = '' } = {}) {
  const whole = String(text ?? '')
  const titled = splitTitle(whole, title)
  const t = titled ? titled.body : whole
  const words = countWords(t)
  const minFormat = Math.ceil(minWords / 2)
  const formatCounts = words >= minFormat
  const mech = checkWriting(t)
  const issue = (type) => mech.issues.find((i) => i.type === type) || null
  const sampleText = (i) => (i?.samples?.length ? `比如：${i.samples.join(' / ')}` : '')
  const past = pastTenseHits(t, { pastForms, sameAsBase })
  const tooShort = `先写到 ${minFormat} 个词以上，这一项才算分。`
  const fmt = (ok, okText, badIssues) => {
    if (!formatCounts) return { ok: false, detailZh: tooShort }
    if (ok) return { ok: true, detailZh: okText }
    return {
      ok: false,
      detailZh: badIssues
        .filter(Boolean)
        .map((i) => `${i.titleZh}。${sampleText(i)}`.trim())
        .join(' '),
    }
  }
  const capital = issue('capital')
  const lowerI = issue('lowerI')
  const fullwidth = issue('fullwidth')
  const final = issue('final')
  const checks = [
    {
      id: 'words',
      ok: words >= minWords,
      titleZh: `至少 ${minWords} 个词`,
      detailZh: `${words >= minWords ? `写了 ${words} 个词` : `现在 ${words} 个词，还差 ${minWords - words} 个`}${titled ? '（标题不算）' : ''}。`,
    },
    { id: 'capital', titleZh: '每句句首大写', ...fmt(!capital, '每句的第一个字母都大写了。', [capital]) },
    { id: 'i', titleZh: '「我」写成大写 I', ...fmt(!lowerI, '没有小写的 i。', [lowerI]) },
    {
      id: 'punct',
      titleZh: '半角标点，每句有句末标点',
      ...fmt(!fullwidth && !final, '标点都是英文半角，句末都有标点。', [fullwidth, final]),
    },
    {
      id: 'past',
      ok: past.length >= minPast,
      titleZh: `至少 ${minPast} 个过去式动词`,
      detailZh: past.length
        ? `找到 ${past.length} 个：${past.join(', ')}${past.length >= minPast ? '' : `。还差 ${minPast - past.length} 个`}。`
        : '还没有找到过去式。讲上周末要用 was / were、-ed 或 went、saw 这样的过去式。',
    },
  ]
  return { words, past, title: titled?.title || null, formatCounts, points: checks.filter((c) => c.ok).length, max: checks.length, checks }
}
