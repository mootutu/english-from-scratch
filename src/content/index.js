// Central content index. Pages import from here, never from content/ directly.
import letters from '../../content/letters.json'
import phonemes from '../../content/phonemes.json'
import pairs from '../../content/pairs.json'
import chunks from '../../content/chunks.json'
import sightWords from '../../content/sight-words.json'
import testS0 from '../../content/tests/s0.json'
import testS1 from '../../content/tests/s1.json'
import s1TestBank from '../../content/tests/s1-bank.json'
import testS2 from '../../content/tests/s2.json'
import testS3 from '../../content/tests/s3.json'
import irregularVerbs from '../../content/s2/irregular-verbs.json'
import writeTasks from '../../content/write/tasks.json'
import links from '../../content/links.json'

const phonicsModules = import.meta.glob('../../content/phonics/p*.json', { eager: true, import: 'default' })
const s1LessonModules = import.meta.glob('../../content/s1/lessons/*.json', { eager: true, import: 'default' })
// S1 words / chunks are split per unit (content/s1/lexicon/uN.json, content/s1/chunks/uN.json).
const byFile = (mods) => Object.keys(mods).sort().flatMap((k) => mods[k])
const s1Lexicon = byFile(import.meta.glob('../../content/s1/lexicon/*.json', { eager: true, import: 'default' }))
const s1Chunks = byFile(import.meta.glob('../../content/s1/chunks/*.json', { eager: true, import: 'default' }))
const s1ReaderModules = import.meta.glob('../../content/s1/readers/*.json', { eager: true, import: 'default' })
// Stage S2 (M3): lessons, per-unit words/chunks, series stories, irregular verbs.
const s2LessonModules = import.meta.glob('../../content/s2/lessons/*.json', { eager: true, import: 'default' })
const s2Lexicon = byFile(import.meta.glob('../../content/s2/lexicon/*.json', { eager: true, import: 'default' }))
const s2Chunks = byFile(import.meta.glob('../../content/s2/chunks/*.json', { eager: true, import: 'default' }))
const s2StoryModules = import.meta.glob('../../content/s2/stories/*.json', { eager: true, import: 'default' })
// S2 gate bank: one file per part (content/tests/s2-<part>-bank.json, README "M3b additions").
const s2BankModules = import.meta.glob('../../content/tests/s2-*-bank.json', { eager: true, import: 'default' })
// S3 gate bank: one file per part (content/tests/s3-<part>-bank.json, README "M4b additions").
const s3BankModules = import.meta.glob('../../content/tests/s3-*-bank.json', { eager: true, import: 'default' })
// Stage S3 (M4): lessons, per-unit words/phrases/chunks, readers (emails, notices, profiles, stories), unit quizzes.
const s3LessonModules = import.meta.glob('../../content/s3/lessons/*.json', { eager: true, import: 'default' })
const s3Lexicon = byFile(import.meta.glob('../../content/s3/lexicon/*.json', { eager: true, import: 'default' }))
const s3Chunks = byFile(import.meta.glob('../../content/s3/chunks/*.json', { eager: true, import: 'default' }))
const s3ReaderModules = import.meta.glob('../../content/s3/readers/*.json', { eager: true, import: 'default' })
// Unit quizzes (content/tests/quiz-s3-uN.json) and their bank, one file per unit (content/tests/quiz-s3-bank-uN.json), README "M4a/M4b additions".
const quizModules = import.meta.glob('../../content/tests/quiz-s3-u*.json', { eager: true, import: 'default' })
const quizBankModules = import.meta.glob('../../content/tests/quiz-s3-bank*.json', { eager: true, import: 'default' })
const grammarModules = import.meta.glob('../../content/grammar/*.json', { eager: true, import: 'default' })

/** `chunks` = S0 survival chunks (the Chunks page); S1 lesson chunks are `s1Chunks`. */
export { letters, phonemes, pairs, chunks, sightWords, s1Lexicon, s1Chunks }

/** Stage S1 standard lessons in order (ids `s1-uU-lL`). */
export const s1Lessons = Object.values(s1LessonModules).sort((a, b) => a.order - b.order)
export const s1LessonsById = Object.fromEntries(s1Lessons.map((l) => [l.id, l]))

/** Stage S1 graded readers in order (ids `s1-rNN`); each opens after its `afterLessonId` is done. */
export const s1Readers = Object.values(s1ReaderModules).sort((a, b) => a.order - b.order)
export const s1ReadersById = Object.fromEntries(s1Readers.map((r) => [r.id, r]))

/** Question bank for the S1 gate (content/tests/s1-bank.json; see content/README.md). */
export { s1TestBank }

/**
 * Question bank for the S2 gate, merged from content/tests/s2-*-bank.json:
 * { grammar: [], listening: [], reading: [], writing: {…}|null, speaking: {…}|null } (README "M3b additions").
 */
export const s2TestBank = Object.keys(s2BankModules)
  .sort()
  .reduce(
    (bank, k) => {
      for (const [key, val] of Object.entries(s2BankModules[k] || {})) {
        if (Array.isArray(val)) bank[key] = [...(bank[key] || []), ...val]
        else if (val != null) bank[key] = val
      }
      return bank
    },
    { grammar: [], listening: [], reading: [], writing: null, speaking: null },
  )

/**
 * Question bank for the S3 gate, merged from content/tests/s3-*-bank.json:
 * { grammar: [], appropriate: [], listening: [], reading: [], writing: {…}|null, speaking: {…}|null } (README "M4b additions").
 */
export const s3TestBank = Object.keys(s3BankModules)
  .sort()
  .reduce(
    (bank, k) => {
      for (const [key, val] of Object.entries(s3BankModules[k] || {})) {
        if (Array.isArray(val)) bank[key] = [...(bank[key] || []), ...val]
        else if (val != null) bank[key] = val
      }
      return bank
    },
    { grammar: [], appropriate: [], listening: [], reading: [], writing: null, speaking: null },
  )

/** Stage S2 standard lessons in order (ids `s2-uU-lL`, same schema as S1). */
export const s2Lessons = Object.values(s2LessonModules).sort((a, b) => a.order - b.order)
export const s2LessonsById = Object.fromEntries(s2Lessons.map((l) => [l.id, l]))
/** S2 series stories in order (ids `s2-stNN`); same reader page as the S1 readers. */
export const s2Stories = Object.values(s2StoryModules).sort((a, b) => a.order - b.order)
export const s2StoriesById = Object.fromEntries(s2Stories.map((r) => [r.id, r]))
export { s2Lexicon, s2Chunks, irregularVerbs, writeTasks, links }
export const irregularById = Object.fromEntries(irregularVerbs.map((v) => [v.id, v]))
export const writeTasksById = Object.fromEntries(writeTasks.map((t) => [t.id, t]))

/** Stage S3 standard lessons in order (ids `s3-uU-lL`; S2 schema plus `roleplay`, README "M4a additions"). */
export const s3Lessons = Object.values(s3LessonModules).sort((a, b) => a.order - b.order)
export const s3LessonsById = Object.fromEntries(s3Lessons.map((l) => [l.id, l]))
/** S3 readers in order (ids `s3-rNN`; `kind` email/notice/profile/story/article, optional `header`). */
export const s3Readers = Object.values(s3ReaderModules).sort((a, b) => a.order - b.order)
export const s3ReadersById = Object.fromEntries(s3Readers.map((r) => [r.id, r]))
export { s3Lexicon, s3Chunks }

/** S3 unit quizzes in unit order (ids `quiz_s3_uN`, `kind: "quiz"`). */
export const quizzes = Object.values(quizModules).sort((a, b) => (a.stage - b.stage) || (a.unit - b.unit))
/** Unit-quiz bank: { grammar: [], listening: [], appropriate: [] }, every item with `unit`. */
export const quizBank = Object.values(quizBankModules).reduce(
  (bank, mod) => {
    for (const [key, val] of Object.entries(mod || {})) if (Array.isArray(val)) bank[key] = [...(bank[key] || []), ...val]
    return bank
  },
  { grammar: [], listening: [], appropriate: [] },
)

/** Standard lessons by stage (1, 2, …). */
export const stageLessons = { 1: s1Lessons, 2: s2Lessons, 3: s3Lessons }
/** Every reader text (S1 readers + S2 stories + S3 readers) by id. */
export const allReadersById = { ...s1ReadersById, ...s2StoriesById, ...s3ReadersById }

/**
 * Reader glossary words as SRS items (`rw_` ids, see content/README.md M3a). The same word in two
 * readers is one item; the first reader (S1 readers, then S2 stories, then S3 readers, in order) wins.
 */
export const readerWordsById = {}
/** rw_ id of a glossary word: rw_ + the English, lowercased, non-letters → _. */
export const readerWordIdOf = (en) =>
  `rw_${String(en || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')}`
for (const r of [...s1Readers, ...s2Stories, ...s3Readers]) {
  for (const g of r.glossary || []) {
    const id = readerWordIdOf(g.en)
    if (!readerWordsById[id]) readerWordsById[id] = { ...g, id, readerId: r.id }
  }
}

export const grammarCards = Object.values(grammarModules).sort((a, b) => (a.stage - b.stage) || a.id.localeCompare(b.id))
export const grammarById = Object.fromEntries(grammarCards.map((g) => [g.id, g]))

export const sightWordsById = Object.fromEntries(sightWords.map((w) => [w.id, w]))
export const lexById = Object.fromEntries([...s1Lexicon, ...s2Lexicon, ...s3Lexicon].map((w) => [w.id, w]))

/** Gate tests and unit quizzes by id. */
export const testsById = {
  [testS0.id]: testS0,
  [testS1.id]: testS1,
  [testS2.id]: testS2,
  [testS3.id]: testS3,
  ...Object.fromEntries(quizzes.map((q) => [q.id, q])),
}

export const lessons = Object.values(phonicsModules).sort((a, b) => a.order - b.order)

export const lettersById = Object.fromEntries(letters.map((l) => [l.id, l]))
export const phonemesById = Object.fromEntries(phonemes.map((p) => [p.id, p]))
export const pairsById = Object.fromEntries(pairs.map((p) => [p.id, p]))
export const chunksById = Object.fromEntries([...chunks, ...s1Chunks, ...s2Chunks, ...s3Chunks].map((c) => [c.id, c]))
/** Phonics (S0) lessons only; see allLessonsById for S0 + S1. */
export const lessonsById = Object.fromEntries(lessons.map((l) => [l.id, l]))
/** Every lesson whose progress we store (S0 phonics + S1 standard lessons). */
export const allLessonsById = { ...lessonsById, ...s1LessonsById, ...s2LessonsById, ...s3LessonsById }

/** Every standard-lesson exercise by id (for the mistakes book: redo an exercise). */
export const exercisesById = Object.fromEntries(
  [...s1Lessons, ...s2Lessons, ...s3Lessons].flatMap((l) => (l.exercises || []).map((ex) => [ex.id, { ...ex, lessonId: l.id }])),
)

/** Every phonics word, with the lesson it belongs to. */
export const wordsById = Object.fromEntries(
  lessons.flatMap((lesson) => lesson.words.map((w) => [w.id, { ...w, lessonId: lesson.id }])),
)

/**
 * Glossary words that are also course items with the same English (an S1 reader glosses "busy",
 * S2 teaches lx_busy): rw_busy → ['lx_busy'], and back: lx_busy → 'rw_busy'. Enrolling one counts as
 * enrolling the word, so the learner never gets two sets of cards for it (lib/srs.js enroll,
 * components/reader/AddToReview.jsx).
 */
export const readerWordTwins = {}
export const readerWordOfCourseItem = {}
{
  const byEn = new Map()
  const add = (en, id) => {
    const k = String(en || '').trim().toLowerCase()
    if (!k) return
    byEn.set(k, [...(byEn.get(k) || []), id])
  }
  for (const w of Object.values(lexById)) add(w.en, w.id)
  for (const c of Object.values(chunksById)) add(c.en, c.id)
  for (const w of sightWords) add(w.en, w.id)
  for (const w of Object.values(wordsById)) add(w.en, w.id)
  for (const v of irregularVerbs) add(v.base, v.id)
  for (const [id, g] of Object.entries(readerWordsById)) {
    const twins = byEn.get(g.en.trim().toLowerCase())
    if (!twins) continue
    readerWordTwins[id] = twins
    for (const t of twins) readerWordOfCourseItem[t] = id
  }
}

export const CHUNK_SCENES = [
  { id: 'greet', zh: '问候告别' },
  { id: 'intro', zh: '自我介绍' },
  { id: 'polite', zh: '礼貌用语' },
  { id: 'numbers', zh: '数字 0–20' },
  { id: 'rescue', zh: '救命句' },
  { id: 'yesno', zh: '是 / 否 / 好的' },
]

/**
 * SRS faces per kind. Review UI renders one face at a time:
 *  letter:  'sound'  hear the letter sound → pick the letter
 *           'name'   see the letter → recall its name, then check by audio
 *  word:    'listen' hear the word → spell it with tiles
 *           'read'   see the word → read it aloud, reveal audio + meaning, self-grade
 *  pair:    'discriminate' hear one of the pair → pick which
 *  chunk:   'zh2en'  see Chinese → say the English, reveal + self-grade
 *           'listen' hear the English → pick the Chinese meaning
 */
export const FACES = {
  letter: ['sound', 'name'],
  word: ['listen', 'read'],
  pair: ['discriminate'],
  chunk: ['zh2en', 'listen'],
  //  sight:   'read'   see the sight word → read it aloud, reveal audio + meaning, self-grade
  //           'listen' hear it → pick it among other sight words
  sight: ['read', 'listen'],
  //  lex:     'zh2en'  see Chinese → recall the English, reveal + self-grade
  //           'listen' hear an S1 word → pick its Chinese meaning
  //  (zh2en first, like chunk: when both faces are due at once it wins the tie and needs no sound)
  lex: ['zh2en', 'listen'],
  //  irr:     'listen'   hear the past form → pick the verb (base + meaning)
  //           'spell'    see base + Chinese → type the past form
  //           'sentence' see a Chinese sentence → say/write it with the past form, reveal + self-grade
  irr: ['spell', 'listen', 'sentence'],
  //  rw:      reader glossary word the learner chose to learn (same faces as lex)
  rw: ['zh2en', 'listen'],
}

/** Look up any SRS item by id prefix. */
export function itemById(itemId) {
  if (itemId.startsWith('letter_')) return { kind: 'letter', item: lettersById[itemId] }
  if (itemId.startsWith('w_')) return { kind: 'word', item: wordsById[itemId] }
  if (itemId.startsWith('pair_')) return { kind: 'pair', item: pairsById[itemId] }
  if (itemId.startsWith('ch_')) return { kind: 'chunk', item: chunksById[itemId] }
  if (itemId.startsWith('sw_')) return { kind: 'sight', item: sightWordsById[itemId] }
  if (itemId.startsWith('lx_')) return { kind: 'lex', item: lexById[itemId] }
  if (itemId.startsWith('iv_')) return { kind: 'irr', item: irregularById[itemId] }
  if (itemId.startsWith('rw_')) return { kind: 'rw', item: readerWordsById[itemId] }
  return { kind: null, item: null }
}

/** Text TTS should speak for a phoneme when no recording exists (an example word). */
export function phonemeFallbackText(phonemeId) {
  return phonemesById[phonemeId]?.example || ''
}
