// Mechanical writing check (docs/ROADMAP.md, 写作与锚定范文): the mistakes a Chinese IME
// and Chinese habits produce, each with a one-tap fix. No grammar checking here — content is
// judged by the learner against the checklist and the anchor texts.
//
//   checkWriting(text) → { ok, empty, sentences, issues: [{ type, titleZh, detailZh, count, samples, fixable }] }
//   fixIssue(text, type) → text with every problem of that type fixed
//   fixAll(text) → text with every fixable problem fixed (in a safe order)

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
