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
//   emailAutoChecks(text, task, { subject }) → { words, empty, items: { greeting|closing|subject|words|mechanics: { ok, detailZh } } }
//                            the S3 gate's automatic email checklist items, decided by checkEmail (M4b)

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

/**
 * Lines (or the whole text) that end without . ? or ! — except the line numbers in `skipLines`
 * (an email's greeting, closing and name lines end without one).
 */
function missingFinal(text, { skipLines } = {}) {
  const hits = []
  let offset = 0
  text.split('\n').forEach((line, i) => {
    const trimmed = line.replace(/[\s　]+$/, '')
    if (!skipLines?.has(i) && /[\p{L}\p{N}]/u.test(trimmed) && !/[.?!。？！]["'”’)]?$/.test(trimmed)) {
      hits.push({ index: offset + trimmed.length, length: 0, match: '', line: trimmed })
    }
    offset += line.length + 1
  })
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

function addFinalPunct(text, { skipLines } = {}) {
  return text
    .split('\n')
    .map((line, i) => {
      const trimmed = line.replace(/[\s　]+$/, '')
      if (skipLines?.has(i) || !/[\p{L}\p{N}]/u.test(trimmed) || /[.?!。？！]["'”’)]?$/.test(trimmed)) return line
      // A line ending in , ; or : gets the mark in its place ("Bye," never becomes "Bye,.").
      const head = trimmed.replace(/[ \t　]*[,;:，；：]+$/, '')
      // Last sentence on the line decides: a question word in front → "?".
      const last = head.split(/(?<=[.?!])\s+/).pop() || head
      return `${head}${QUESTION_START.test(last.trim()) ? '?' : '.'}${line.slice(trimmed.length)}`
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
 * @param {{ skipLines?: Set<number> }} [opts] line numbers the end-of-line punctuation rule leaves out
 */
export function checkWriting(text, opts = {}) {
  const t = String(text ?? '')
  const empty = !/[\p{L}]/u.test(t)
  const issues = []
  if (!empty) {
    for (const rule of RULES) {
      const hits = rule.find(t, opts)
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
export function fixIssue(text, type, opts = {}) {
  const rule = RULES.find((r) => r.type === type)
  return rule?.fix ? rule.fix(String(text ?? ''), opts) : String(text ?? '')
}

/** Fix everything fixable, in an order where earlier fixes don't create later problems. */
const FIX_ORDER = ['fullwidth', 'spaceBefore', 'spaceAfter', 'doubleSpace', 'lowerI', 'final', 'capital']

export function fixAll(text, opts = {}) {
  let t = String(text ?? '')
  for (const type of FIX_ORDER) t = fixIssue(t, type, opts)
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

/* ---------------------------------------------------------------- emails (M4a) */

// "Hi Anna," / "Dear Sir or Madam," / "Hello, Anna" — the greeting word, then whatever follows.
const GREETING_RE = /^[ \t　]*(hi|hello|dear|hey)(?![\p{L}\p{N}])[ \t　,，]*(.*)$/iu
// A closing line on its own ("Best," "Thanks!" "See you on Saturday,"), checked after the final
// , ! or . is taken off.
const CLOSING_CORE =
  '(?:(?:best|kind|warm|warmest)\\s+(?:wishes|regards)|best|regards|all\\s+the\\s+best|' +
  'thanks(?:\\s+(?:again|so\\s+much|a\\s+lot))?|thank\\s+you(?:\\s+(?:so\\s+much|again))?|many\\s+thanks|with\\s+thanks|' +
  'see\\s+you(?:\\s+(?:soon|then|later|tomorrow|there|on\\s+\\p{L}+|next\\s+\\p{L}+))?|talk\\s+soon|take\\s+care|' +
  'love|cheers|sincerely|yours(?:\\s+(?:sincerely|faithfully|truly))?)'
const CLOSING_RE = new RegExp(`^[ \\t　]*(${CLOSING_CORE})[ \\t　]*([,，!！.。:：]?)[ \\t　]*$`, 'iu')
// "Best, Lee" on one line.
const CLOSING_NAME_RE = new RegExp(`^[ \\t　]*(${CLOSING_CORE})[ \\t　]*[,，][ \\t　]*(\\p{L}[\\p{L}'’.-]*(?:[ \\t]+\\p{L}[\\p{L}'’.-]*){0,2})[ \\t　]*$`, 'iu')
// A name: one to four words of letters (Anna, Park Hotel, Sir or Madam, Mr. Brown).
const NAME_RE = /^\p{L}[\p{L}'’.-]*(?:[ \t]+\p{L}[\p{L}'’.-]*){0,3}$/u
const NAME_SMALL_WORDS = /^(?:or|and|of|the|de|van|von)$/
// "Hi everyone," / "Hi all," — no name, and no capital either.
const GROUP_GREETING = /^(?:all|everyone|everybody|there|team|guys|both|folks)$/i

// A short first line ending in a comma ("Anna," / "Hiya Anna,"), and a last line that is just a
// capitalised name ("Lee" / "Lee Wang").
const LOOSE_GREETING = /^[ \t　]*\p{L}[\p{L}'’. -]{0,40}[,，][ \t　]*$/u
const SIGNATURE_ONLY = /^[ \t　]*\p{Lu}[\p{L}'’-]*(?:[ \t]+\p{Lu}[\p{L}'’-]*){0,2}[ \t　]*$/u

const isBlankLine = (line) => !/[\p{L}\p{N}_]/u.test(line)
// "P.S. See you." / "PS: …" / "P.P.S." after the name: not part of the closing.
const PS_RE = /^[ \t　]*p\.?[ \t]?(?:p\.?[ \t]?)?s(?:[.:：]|[ \t　]|$)/i
// A closing the list above doesn't know, on its own line before the name: "Bye," / "Your friend,".
const LOOSE_CLOSING = /^[ \t　]*(\p{L}[\p{L}'’]*(?:[ \t]+\p{L}[\p{L}'’]*){0,2})[ \t　]*[,，][ \t　]*$/u
// ". . ?" twice at a sentence end: "invitation..", "dinner??", "Great!!", "dinner.?" ("..." and
// "a.m.?" are fine).
const DOUBLE_PUNCT = /(?<!\.)\.\.(?!\.)|\?{2,}|!{2,}|[?!]\.|(?<!\b[ap]\.m)\.[?!]/giu
const singlePunct = (m) => (m.includes('?') ? '?' : m.includes('!') ? '!' : '.')

/** A greeting ("Dear Sir or Madam,") or a closing ("Best,"): written on a line of its own. */
export function isOwnLinePhrase(phrase) {
  const p = String(phrase ?? '').trim()
  return /[,，:：]$/.test(p) && (CLOSING_RE.test(p) || /^(?:hi|hello|dear|hey)(?![\p{L}\p{N}])/iu.test(p))
}

/**
 * Where an email's greeting, closing and signature are (line numbers in text.split('\n')).
 *  greeting:  { line, word, name, comma, rest } — the first line with words, when it starts with
 *             Hi / Hello / Dear / Hey; rest = text after the greeting on the same line
 *  closing:   { line, word, mark, nameOnSameLine, loose? } — Best, / Thanks, / See you, … near the
 *             end (loose: another short line ending in a comma right before the name, "Bye,")
 *  signature: { line, name } — the line with words after the closing
 * A P.S. after the name is not part of the closing.
 * Any of them can be null.
 */
export function parseEmail(text) {
  const lines = String(text ?? '').split('\n')
  const filled = lines.map((l, i) => (isBlankLine(l) ? -1 : i)).filter((i) => i >= 0)
  let greeting = null
  if (filled.length) {
    const i = filled[0]
    const m = GREETING_RE.exec(lines[i])
    if (m) {
      const after = m[2].replace(/[\s　]+$/, '')
      // "Anna," / "Anna" / "Anna, thanks for …" / "Anna:"
      const c = /^([^,，:：\n]*?)[ \t　]*([,，:：])[ \t　]*(.*)$/.exec(after)
      let name = c ? c[1] : after
      let rest = c ? c[3] : ''
      const comma = c ? c[2] : ''
      let unclear = false
      // "Hi Anna!" / "Hi Anna." — a name with a full stop or ! where the comma goes.
      let mark = ''
      const ended = c ? null : /^(.*?)[ \t　]*([.!。！])$/u.exec(name)
      if (ended && ended[1] && NAME_RE.test(ended[1]) && !/[.!。！]/u.test(ended[1].slice(-1))) {
        name = ended[1]
        mark = ended[2]
      }
      // Without a comma, only "Anna" or "Mr Brown" / "Park Hotel" (capitals) count as a name:
      // in "Hi Anna thanks for your email." the name can't be told from the text.
      if (!c && name && !(NAME_RE.test(name) && (!/\s/.test(name) || /^\p{Lu}\S*(?:\s+(?:\p{Lu}\S*|or|and|of))*$/u.test(name)))) {
        rest = name
        name = ''
        unclear = true
      }
      greeting = { line: i, word: m[1], name, comma, mark, rest, unclear }
    }
  }
  let closing = null
  let signature = null
  // A P.S. after the name is left out when looking for the closing.
  let end = filled.length
  for (let k = Math.max(1, filled.length - 4); k < filled.length; k += 1) {
    if (PS_RE.test(lines[filled[k]])) {
      end = k
      break
    }
  }
  const last = filled[end - 1]
  const prev = filled[end - 2]
  if (last !== undefined && last !== greeting?.line) {
    const own = CLOSING_RE.exec(lines[last])
    const same = own ? null : CLOSING_NAME_RE.exec(lines[last])
    if (own) closing = { line: last, word: own[1], mark: own[2], nameOnSameLine: null }
    else if (same) {
      closing = { line: last, word: same[1], mark: ',', nameOnSameLine: same[2] }
      signature = { line: last, name: same[2] }
    } else if (prev !== undefined && prev !== greeting?.line) {
      const p = CLOSING_RE.exec(lines[prev])
      const nameLine = lines[last].trim().replace(/[.!]$/, '')
      const loose = p ? null : LOOSE_CLOSING.exec(lines[prev])
      if (p && NAME_RE.test(nameLine)) {
        closing = { line: prev, word: p[1], mark: p[2], nameOnSameLine: null }
        signature = { line: last, name: nameLine }
      } else if (loose && NAME_RE.test(nameLine)) {
        // "Bye," / "Your friend," / "Hugs," — a closing too, just not one of the usual ones.
        closing = { line: prev, word: loose[1], mark: ',', nameOnSameLine: null, loose: true }
        signature = { line: last, name: nameLine }
      }
    }
  }
  return { lines, greeting, closing, signature }
}

/**
 * Lines an email leaves without . ? or ! : the greeting, the closing and the name; a line that ends
 * in an unfilled ___ (the blank is reported instead); `extra` (a level-1 frame's closing and name lines).
 */
function emailSkipLines(parsed, extra = []) {
  const skip = new Set(extra)
  parsed.lines.forEach((l, i) => {
    if (/_{2,}[ \t　]*$/.test(l)) skip.add(i)
  })
  const g = parsed.greeting
  if (g && (!g.rest || g.unclear)) skip.add(g.line)
  if (parsed.closing) skip.add(parsed.closing.line)
  if (parsed.signature) skip.add(parsed.signature.line)
  const filled = parsed.lines.map((l, i) => (isBlankLine(l) ? -1 : i)).filter((i) => i >= 0)
  // No greeting found, but the first line is one anyway ("Anna," / "Hiya Anna,"): the greeting
  // problem is reported; a full stop is not what it needs.
  if (!g && filled.length > 1 && LOOSE_GREETING.test(parsed.lines[filled[0]])) skip.add(filled[0])
  // No closing found, but the last line is a name ("Lee", "Lee Wang"): the closing problem is
  // reported; a name takes no full stop.
  const last = filled[filled.length - 1]
  if (!parsed.signature && filled.length > 1 && last !== g?.line && SIGNATURE_ONLY.test(parsed.lines[last])) skip.add(last)
  return skip
}

/**
 * A level-1 frame's own closing and name lines ("Best," and the name blank): parseEmail of the frame
 * with every blank filled with a name. → { closing: line|null, signature: line|null }
 */
function frameEnding(frame) {
  const p = parseEmail(fillFrame(frame, Array.from({ length: countBlanks(frame) }, () => 'Lee')))
  return { closing: p.closing?.line ?? null, signature: p.signature && p.signature.line !== p.closing?.line ? p.signature.line : null }
}
const frameEndingLines = (fe) => [fe.closing, fe.signature].filter((x) => x != null)

/** The frame of a level-1 task when `text` follows it (an anchor text does not), else null. */
const frameOf = (task, text) => (task?.level === 1 && task?.frame && blanksFromText(task.frame, text) ? task.frame : null)

const greetingExample = (task) => `Hi ${task?.email?.to || 'Anna'},`

function emailIssue(type, titleZh, detailZh, sample, fixable, extra = {}) {
  return { type, titleZh, detailZh, count: 1, fixable, samples: sample ? [sample] : [], ...extra }
}

/** The mark after the greeting's name is right: a comma, or a colon after Dear (formal). */
const greetingMarkOk = (g) => /^[,，]$/.test(g.comma) || (/^[:：]$/.test(g.comma) && /^dear$/i.test(g.word))

const capitalWord = (w) => (NAME_SMALL_WORDS.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))

/** The email-only problems (greeting, closing + name, subject), in reading order. */
function emailStructureIssues(parsed, task, subject) {
  const out = []
  const { lines, greeting: g, closing: c, signature: sig } = parsed
  const example = greetingExample(task)
  if (!g) {
    out.push(
      emailIssue(
        'greeting',
        '开头少了称呼',
        `邮件第一行写称呼，比如 ${example}（名字后面是逗号），然后换行写正文。`,
        lines.find((l) => !isBlankLine(l))?.trim(),
        false,
      ),
    )
  } else if (g.unclear) {
    out.push(
      emailIssue(
        'greetingLine',
        '称呼要单独占一行',
        `第一行只写称呼和名字，后面加逗号：${example} 正文换一行再写。`,
        lines[g.line].trim(),
        false,
      ),
    )
  } else if (!g.name.trim()) {
    out.push(
      emailIssue(
        'greetingName',
        '称呼里少了名字',
        `${g.word} 后面写上对方的名字，再加逗号：${example}`,
        lines[g.line].trim(),
        false,
      ),
    )
  } else {
    if (g.comma && !greetingMarkOk(g)) {
      // "Hi Anna:" — the Chinese letter habit (称呼后面写冒号); only "Dear …:" takes one, in formal mail.
      out.push(
        emailIssue(
          'greetingComma',
          '称呼后面用逗号',
          `英文邮件的称呼后面用逗号，不用冒号（中文书信习惯写冒号）：${example}`,
          lines[g.line].trim(),
          true,
        ),
      )
    }
    if (!g.comma) {
      out.push(
        g.mark
          ? emailIssue('greetingComma', '称呼后面用逗号', `称呼后面用逗号，不用句号或感叹号：${example}`, lines[g.line].trim(), true)
          : emailIssue('greetingComma', '称呼后面少了逗号', `英文邮件的称呼后面加逗号：${example}`, lines[g.line].trim(), true),
      )
    }
    if (/^\p{Ll}/u.test(g.name) && !GROUP_GREETING.test(g.name)) {
      out.push(emailIssue('greetingCase', '名字的首字母要大写', `人名、店名的第一个字母大写：${example}`, lines[g.line].trim(), true))
    }
    if (g.rest) {
      out.push(
        emailIssue(
          'greetingLine',
          '称呼要单独占一行',
          `${example} 写在第一行，正文换一行再开始。`,
          lines[g.line].trim(),
          true,
        ),
      )
    }
  }
  if (!c) {
    out.push(
      emailIssue(
        'closing',
        '结尾少了结束语和名字',
        '正文写完后另起一行写结束语，比如 Best, 或 Thanks,（后面是逗号），再换一行写你的名字。',
        null,
        false,
      ),
    )
  } else {
    if (!sig) {
      out.push(
        emailIssue('signature', '结束语后面少了名字', `${c.word}, 下面再换一行，写上你的名字。`, lines[c.line].trim(), false),
      )
    }
    if (c.nameOnSameLine) {
      out.push(
        emailIssue(
          'closingLine',
          '名字要换一行写',
          `结束语和名字各占一行：${c.word},（换行）${c.nameOnSameLine}`,
          lines[c.line].trim(),
          true,
        ),
      )
    } else if (c.mark !== ',' && c.mark !== '，') {
      out.push(
        emailIssue('closingComma', '结束语后面用逗号', `结束语后面加逗号，不用句号或感叹号：${capitalWord(c.word)},`, lines[c.line].trim(), true),
      )
    }
  }
  if (task?.email?.requireSubject && subject !== undefined) {
    const s = String(subject ?? '')
    if (!subjectHasWords(s)) {
      const prefix = subjectPrefix(s)
      out.push(
        emailIssue(
          'subject',
          prefix ? `主题只有 ${prefix}` : '主题还空着',
          prefix
            ? `${prefix} 后面还要写上原来的主题，比如 Re: Dinner on Friday?`
            : '在「主题」里写几个词，让对方一看就知道邮件说什么。回复别人时可以用 Re: 加原来的主题。',
          null,
          false,
          { target: 'subject' },
        ),
      )
    } else if (fixSubject(s) !== s) {
      out.push(
        emailIssue('subjectFormat', '主题的格式', '主题的第一个字母大写，用半角标点，不要多余的空格。', s.trim(), true, { target: 'subject' }),
      )
    }
  }
  return out
}

const SUBJECT_PREFIX = /^\s*(?:re|fwd?)\s*[:：]\s*/i

/** The reply / forward prefix a subject starts with ("Re:"), or ''. */
function subjectPrefix(subject) {
  const m = String(subject ?? '').match(SUBJECT_PREFIX)
  return m ? m[0].trim().replace('：', ':') : ''
}

/** A subject with words in it: "Re:" / "Fwd:" alone (or nothing) is still an empty subject. */
export function subjectHasWords(subject) {
  let s = String(subject ?? '')
  while (SUBJECT_PREFIX.test(s)) s = s.replace(SUBJECT_PREFIX, '')
  return /[\p{L}\p{N}]/u.test(s)
}

/** A subject line tidied: half-width punctuation, single spaces, first letter capital. */
export function fixSubject(subject) {
  const s = fixFullwidth(String(subject ?? ''))
    .replace(/[ \t　]+/g, ' ')
    .trim()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/**
 * Mechanical checks for an email (content/README.md, M4a "Email writing tasks"): the diary checks
 * (checkWriting: capitals, I, half-width punctuation, final marks, spaces, unfilled ___; the greeting,
 * closing and name lines need no final mark) plus a greeting line (Hi / Hello / Dear <name>,), a
 * closing line (Best, / Thanks, / See you, …) followed by a name line, a subject when the task has
 * email.requireSubject and `opts.subject` is given (leave it undefined to skip that check, e.g. for
 * anchor texts), and the word range (minWords..maxWords; greeting, closing and name count).
 * Same shape as checkWriting, plus `words`; an issue with `target: 'subject'` is about the subject.
 * @param {string} text the email body (greeting … name)
 * @param {object} task a write task with kind "email"
 * @param {{ subject?: string, countWords?: (text: string) => number }} [opts] countWords: the page's
 *   word count, so the word-range message matches the count shown (default: countWords above)
 * @returns {{ ok: boolean, empty: boolean, sentences: number, words: number, issues: object[] }}
 */
export function checkEmail(text, task, { subject, countWords: count = countWords } = {}) {
  const t = String(text ?? '')
  const parsed = parseEmail(t)
  // Level 1: the frame already has the closing ("Best,") and a blank for the name, which the
  // learner can't change; the name blank gets its own message.
  const frame = frameOf(task, t)
  const fe = frame ? frameEnding(frame) : null
  const base = checkWriting(t, { skipLines: emailSkipLines(parsed, fe ? frameEndingLines(fe) : []) })
  const words = count(t)
  if (base.empty) return { ...base, words }
  const blank = base.issues.filter((i) => i.type === 'blank')
  if (blank.length && task?.level === 1 && task?.frame) {
    blank[0] = { ...blank[0], titleZh: '还有空没填', detailZh: '上面的填空还有没写的。每个空都要填上，邮件才完整。' }
  }
  let structure = emailStructureIssues(parsed, task, subject)
  if (fe && fe.closing != null) {
    structure = structure.filter((i) => !['closing', 'signature', 'closingComma', 'closingLine'].includes(i.type))
    const nameLine = fe.signature != null ? String(parsed.lines[fe.signature] ?? '').trim() : ''
    if (nameLine && !/_{2,}/.test(nameLine) && !NAME_RE.test(nameLine.replace(/[.!]$/, ''))) {
      structure.push(
        emailIssue('signatureName', '最后一个空只写名字', '最后一个空写你的英文名或拼音，首字母大写，后面不加标点和别的符号，比如 Lee。', nameLine, false),
      )
    }
  }
  const double = collect(t, DOUBLE_PUNCT)
  const doubleIssue = double.length
    ? [
        emailIssue(
          'doublePunct',
          '标点重复了',
          frame
            ? '有的空后面已经带着标点了，空里不用再打 . 或 ?。'
            : '句子结尾只用一个标点：. ? ! 选一个，不要连着打两个。',
          null,
          true,
          { count: double.length, samples: [...new Set(double.slice(0, 3).map((h) => excerpt(t, h.index, h.length)))] },
        ),
      ]
    : []
  const issues = [...blank, ...structure, ...doubleIssue, ...base.issues.filter((i) => i.type !== 'blank')]
  const { minWords: min, maxWords: max } = task || {}
  if ((min && words < min) || (max && words > max)) {
    const short = min && words < min
    const addMore = frame
      ? '在空里多写一点，比如把你的安排说得更具体，或者多说一句你能帮什么忙。'
      : '可以再加一两句，比如多问一个问题，或者说说你的安排。'
    issues.push(
      emailIssue(
        'words',
        short ? '字数还不够' : '字数超过了要求',
        `现在 ${words} 词，目标 ${min && max ? `${min}–${max}` : short ? `至少 ${min}` : `不超过 ${max}`} 词（称呼、结尾和名字也算）。${
          short ? addMore : frame ? '可以把空里意思重复的话删掉一些。' : '可以删掉一句意思重复的话。'
        }`,
        null,
        false,
      ),
    )
  }
  return { ok: issues.length === 0, empty: false, sentences: base.sentences, words, issues }
}

const EMAIL_FIXES = {
  greetingComma(lines, p) {
    const i = p.greeting.line
    if (/[:：]/.test(p.greeting.comma)) lines[i] = lines[i].replace(/[ \t　]*[:：]/, ',')
    else lines[i] = `${lines[i].replace(/[\s　]+$/, '').replace(/[.!。！]$/u, '')},`
  },
  greetingCase(lines, p) {
    const g = p.greeting
    const i = g.line
    const at = lines[i].indexOf(g.name)
    if (at >= 0) lines[i] = lines[i].slice(0, at) + g.name.split(/([ \t]+)/).map(capitalWord).join('') + lines[i].slice(at + g.name.length)
  },
  greetingLine(lines, p, { paragraphBreak }) {
    const g = p.greeting
    const i = g.line
    const at = lines[i].lastIndexOf(g.rest)
    if (at < 0) return
    const head = lines[i].slice(0, at).replace(/[\s　]+$/, '')
    const rest = g.rest.charAt(0).toUpperCase() + g.rest.slice(1)
    lines[i] = `${head}${paragraphBreak}${rest}`
  },
  closingComma(lines, p) {
    const i = p.closing.line
    lines[i] = `${lines[i].replace(/[\s　]+$/, '').replace(/[,，!！.。:：]$/, '')},`
  },
  closingLine(lines, p) {
    const c = p.closing
    lines[c.line] = `${lines[c.line].trimEnd().slice(0, -c.nameOnSameLine.length).replace(/[\s　,，]+$/, '')},\n${c.nameOnSameLine}`
  },
}

const EMAIL_FIX_ORDER = ['greetingLine', 'greetingComma', 'greetingCase', 'closingLine', 'closingComma', 'doublePunct', ...FIX_ORDER]

/**
 * Fix every problem of one type in an email body (also the email-only fixable ones), or 'all'.
 * Subject problems are fixed with fixSubject.
 * @param {{ paragraphBreak?: string }} [opts] what goes between the greeting and the text moved off
 *   its line ('\n\n' by default; '\n' when the body is split back into parts at blank lines)
 */
export function fixEmailIssue(text, type, { paragraphBreak = '\n\n' } = {}) {
  let t = String(text ?? '')
  if (type === 'all') {
    for (const ty of EMAIL_FIX_ORDER) t = fixEmailIssue(t, ty, { paragraphBreak })
    return t
  }
  if (type === 'doublePunct') return t.replace(DOUBLE_PUNCT, singlePunct)
  const parsed = parseEmail(t)
  const fixer = EMAIL_FIXES[type]
  if (fixer) {
    const needs = { greetingComma: 'greeting', greetingCase: 'greeting', greetingLine: 'greeting', closingComma: 'closing', closingLine: 'closing' }[type]
    if (!parsed[needs]) return t
    if (type === 'greetingLine' && (!parsed.greeting.rest || !parsed.greeting.name)) return t
    if (type === 'closingLine' && !parsed.closing.nameOnSameLine) return t
    if (type === 'greetingComma' && (greetingMarkOk(parsed.greeting) || !parsed.greeting.name)) return t
    if (type === 'greetingCase' && (!/^\p{Ll}/u.test(parsed.greeting.name) || GROUP_GREETING.test(parsed.greeting.name))) return t
    if (type === 'closingComma' && (parsed.closing.nameOnSameLine || parsed.closing.mark === ',')) return t
    const lines = [...parsed.lines]
    fixer(lines, parsed, { paragraphBreak })
    return lines.join('\n')
  }
  return fixIssue(t, type, { skipLines: emailSkipLines(parsed) })
}

/* ---- level 1 (frame with ___ blanks) and level 2 (parts) ---- */

const FRAME_BLANK = /_{2,}/g

/** The frame cut at its blanks: [{ text }, { blank: 0 }, { text }, …]. */
export function frameSegments(frame) {
  const out = []
  const f = String(frame ?? '')
  let at = 0
  let n = 0
  for (const m of f.matchAll(FRAME_BLANK)) {
    out.push({ text: f.slice(at, m.index) })
    out.push({ blank: n })
    n += 1
    at = m.index + m[0].length
  }
  out.push({ text: f.slice(at) })
  return out
}

export function countBlanks(frame) {
  return (String(frame ?? '').match(FRAME_BLANK) || []).length
}

const tidyBlank = (v) => String(v ?? '').replace(/[\s　]+/g, ' ').trim()

/** The frame with each blank filled in (an empty blank stays ___, which the check reports). */
export function fillFrame(frame, values = []) {
  return frameSegments(frame)
    .map((s) => (s.text !== undefined ? s.text : tidyBlank(values[s.blank]) || '___'))
    .join('')
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Read the blank values back out of a filled frame (a portfolio entry saved without them).
 * @returns {string[]|null} null when the text doesn't follow the frame
 */
export function blanksFromText(frame, text) {
  const segs = frameSegments(frame)
  const src = segs
    .map((s) => (s.text !== undefined ? escapeRe(s.text).replace(/\s+/g, '\\s+') : '([\\s\\S]*?)'))
    .join('')
  const m = new RegExp(`^\\s*${src}\\s*$`).exec(String(text ?? ''))
  if (!m) return null
  return m.slice(1).map((v) => (/^_{2,}$/.test(v.trim()) ? '' : v.trim()))
}

/** A part's text as it goes into the email: no trailing spaces, no blank lines inside. */
const tidyPart = (p) =>
  String(p ?? '')
    .replace(/[ \t　]+$/gm, '')
    .replace(/\n(?:[ \t　]*\n)+/g, '\n')
    .trim()

/** The parts joined into one email, a blank line between parts; empty parts are left out. */
export function joinParts(parts = []) {
  return parts.map(tidyPart).filter(Boolean).join('\n\n')
}

/** Split an email body into `n` parts at blank lines (a saved entry without its parts). */
export function partsFromText(text, n) {
  const paras = String(text ?? '')
    .split(/\n[ \t　]*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
  const out = Array.from({ length: n }, () => '')
  if (paras.length === n) return paras
  if (n > 0) out[0] = paras.join('\n\n')
  return out
}

/**
 * Fix one type of problem (or 'all') in a level-2 email written as parts: the fix runs on the joined
 * email and the result is cut back into the parts. → the new parts (empty parts stay empty).
 */
export function fixParts(parts, type) {
  const idx = parts.map((p, i) => (tidyPart(p) ? i : -1)).filter((i) => i >= 0)
  const fixed = fixEmailIssue(joinParts(parts), type, { paragraphBreak: '\n' }).split('\n\n')
  const next = [...parts]
  if (fixed.length === idx.length) {
    idx.forEach((i, k) => {
      next[i] = fixed[k]
    })
    return next
  }
  // Should not happen (no fix adds or removes a blank line); fix each part on its own then.
  return parts.map((p) => (tidyPart(p) ? fixEmailIssue(tidyPart(p), type, { paragraphBreak: '\n' }) : p))
}

const SENTENCE_END_BEFORE = /(?:^|[.?!]["'”’)]?[ \t　]+|\n[ \t　]*)$/

/**
 * Fix one type of problem (or 'all') in a level-1 email: each blank is fixed in its place in the
 * frame (a blank that starts a sentence gets a capital, one at the end of a line gets its final
 * mark …). The frame itself is never changed. → the new blank values.
 */
export function fixFrameBlanks(frame, values, type) {
  if (type === 'all') {
    let v = values
    for (const ty of ['doublePunct', ...FIX_ORDER]) v = fixFrameBlanks(frame, v, ty)
    return v
  }
  const segs = frameSegments(frame)
  const filled = fillFrame(frame, values)
  const skip = emailSkipLines(parseEmail(filled), frameEndingLines(frameEnding(frame)))
  const out = [...values]
  let prefix = ''
  segs.forEach((s, k) => {
    if (s.text !== undefined) {
      prefix += s.text
      return
    }
    const raw = tidyBlank(values[s.blank])
    let v = raw
    if (v) {
      const after = segs[k + 1]?.text ?? ''
      if (type === 'doublePunct') {
        v = v.replace(DOUBLE_PUNCT, singlePunct)
        // The frame already has the mark right after this blank: "your email___." / "is dinner___?"
        if (/^[.?!]/.test(after)) v = v.replace(/[ \t　]*[.?!。？！]+$/u, '')
      } else if (type === 'capital') {
        const starts = SENTENCE_END_BEFORE.test(prefix) && isRealStart(prefix + v, prefix.length)
        v = starts ? capitalizeStarts(v) : capitalizeStarts(`x ${v}`).slice(2)
      } else if (type === 'final') {
        const line = prefix.split('\n').length - 1
        if (/^[ \t　]*(?:\n|$)/.test(after) && !skip.has(line)) {
          const lineText = `${prefix.slice(prefix.lastIndexOf('\n') + 1)}${v}`
          if (/[\p{L}\p{N}]/u.test(v) && !/[.?!。？！]["'”’)]?$/.test(v)) {
            const lastSentence = lineText.split(/(?<=[.?!])\s+/).pop() || lineText
            // A trailing , ; : gives way to the mark ("Thanks," → "Thanks.", never "Thanks,.").
            v = `${v.replace(/[ \t　]*[,;:，；：]+$/, '')}${QUESTION_START.test(lastSentence.trim()) ? '?' : '.'}`
          }
        }
      } else {
        v = tidyBlank(fixIssue(v, type))
      }
      if (v !== raw) out[s.blank] = v
    }
    prefix += raw || '___'
  })
  return out
}

/* ---------------------------------------------------------------- S3 gate email checklist (M4b) */

/** Checklist `auto` kinds the S3 gate decides by checkEmail (content/README.md, M4b "tests/s3.json"). */
export const EMAIL_AUTO_KINDS = ['greeting', 'closing', 'subject', 'words', 'mechanics']

const EMAIL_AUTO_ISSUES = {
  greeting: ['greeting', 'greetingLine', 'greetingName', 'greetingComma', 'greetingCase'],
  closing: ['closing', 'signature', 'closingLine', 'closingComma', 'signatureName'],
  mechanics: ['capital', 'lowerI', 'fullwidth', 'final'],
}

/**
 * The S3 gate's automatic email checklist items, each decided by checkEmail on the body (greeting …
 * name) and the subject:
 *  greeting   a greeting line (Hi / Hello / Dear <Name>,) on its own line
 *  closing    a closing line (Best, / Thanks, / See you, …) and a name line after it
 *  subject    a subject with words in it (a bare Re: / Fwd: does not count)
 *  words      task.minWords … task.maxWords words (greeting, closing and name count)
 *  mechanics  sentence capitals, I, half-width punctuation and final marks; only once the email has
 *             half of minWords (a few tidy words are not an email)
 * Spaces and doubled marks are shown by #/write but are not part of these items.
 * @param {string} text the email body
 * @param {{ email?: object, minWords?: number, maxWords?: number }} task
 * @param {{ subject?: string }} [opts]
 * @returns {{ words: number, empty: boolean, items: Record<string, { ok: boolean, detailZh: string }>, issues: object[] }}
 */
export function emailAutoChecks(text, task = {}, { subject = '' } = {}) {
  const t = String(text ?? '')
  const subj = String(subject ?? '')
  const res = checkEmail(t, { ...task, kind: 'email', level: 3, email: { ...(task.email || {}), requireSubject: true } }, { subject: subj })
  const words = res.words ?? countWords(t)
  const empty = Boolean(res.empty)
  const issues = empty ? [] : res.issues
  const found = (types) => issues.filter((i) => types.includes(i.type))
  const why = (list) =>
    list
      .map((i) => `${i.titleZh}${i.samples?.length ? `：${i.samples.slice(0, 2).join(' / ')}` : ''}。`)
      .join(' ')
  const to = task.email?.to || 'Nina'
  const { minWords: min = 0, maxWords: max = 0 } = task
  const items = {}

  const g = found(EMAIL_AUTO_ISSUES.greeting)
  items.greeting = empty
    ? { ok: false, detailZh: '还没有写。' }
    : g.length
      ? { ok: false, detailZh: `${why(g)} 第一行写 Hi ${to},` }
      : { ok: true, detailZh: '第一行是称呼，名字后面有逗号。' }

  const c = found(EMAIL_AUTO_ISSUES.closing)
  items.closing = empty
    ? { ok: false, detailZh: '还没有写。' }
    : c.length
      ? { ok: false, detailZh: `${why(c)} 最后两行写 Best,（换行）你的名字。` }
      : { ok: true, detailZh: '有结束语，下面一行是你的名字。' }

  items.subject = subjectHasWords(subj)
    ? { ok: true, detailZh: `主题：${subj.trim()}` }
    : subjectPrefix(subj)
      ? { ok: false, detailZh: `主题只有 ${subjectPrefix(subj)}，后面还要写上原来的主题。` }
      : { ok: false, detailZh: '主题还空着。写几个词，让对方一看就知道邮件说什么。' }

  const inRange = !empty && (!min || words >= min) && (!max || words <= max)
  items.words = {
    ok: inRange,
    detailZh: inRange
      ? `${words} 词，在 ${min}–${max} 之间。`
      : `现在 ${words} 词，要求 ${min}–${max} 词（称呼、结尾和名字也算）。`,
  }

  const minFormat = Math.ceil((min || 0) / 2)
  const m = found(EMAIL_AUTO_ISSUES.mechanics)
  items.mechanics = empty
    ? { ok: false, detailZh: '还没有写。' }
    : words < minFormat
      ? { ok: false, detailZh: `先写到 ${minFormat} 个词以上，这一项才算。` }
      : m.length
        ? { ok: false, detailZh: why(m) }
        : { ok: true, detailZh: '句首大写、I 大写、半角标点，句末都有标点。' }

  return { words, empty, items, issues }
}
