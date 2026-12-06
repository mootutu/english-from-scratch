// Central content index. Pages import from here, never from content/ directly.
import letters from '../../content/letters.json'
import phonemes from '../../content/phonemes.json'
import pairs from '../../content/pairs.json'
import chunks from '../../content/chunks.json'
import sightWords from '../../content/sight-words.json'
import testS0 from '../../content/tests/s0.json'
import testS1 from '../../content/tests/s1.json'
import s1TestBank from '../../content/tests/s1-bank.json'

const phonicsModules = import.meta.glob('../../content/phonics/p*.json', { eager: true, import: 'default' })
const s1LessonModules = import.meta.glob('../../content/s1/lessons/*.json', { eager: true, import: 'default' })
// S1 words / chunks are split per unit (content/s1/lexicon/uN.json, content/s1/chunks/uN.json).
const byFile = (mods) => Object.keys(mods).sort().flatMap((k) => mods[k])
const s1Lexicon = byFile(import.meta.glob('../../content/s1/lexicon/*.json', { eager: true, import: 'default' }))
const s1Chunks = byFile(import.meta.glob('../../content/s1/chunks/*.json', { eager: true, import: 'default' }))
const s1ReaderModules = import.meta.glob('../../content/s1/readers/*.json', { eager: true, import: 'default' })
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

export const grammarCards = Object.values(grammarModules).sort((a, b) => (a.stage - b.stage) || a.id.localeCompare(b.id))
export const grammarById = Object.fromEntries(grammarCards.map((g) => [g.id, g]))

export const sightWordsById = Object.fromEntries(sightWords.map((w) => [w.id, w]))
export const lexById = Object.fromEntries(s1Lexicon.map((w) => [w.id, w]))

/** Gate tests by id. */
export const testsById = { [testS0.id]: testS0, [testS1.id]: testS1 }

export const lessons = Object.values(phonicsModules).sort((a, b) => a.order - b.order)

export const lettersById = Object.fromEntries(letters.map((l) => [l.id, l]))
export const phonemesById = Object.fromEntries(phonemes.map((p) => [p.id, p]))
export const pairsById = Object.fromEntries(pairs.map((p) => [p.id, p]))
export const chunksById = Object.fromEntries([...chunks, ...s1Chunks].map((c) => [c.id, c]))
/** Phonics (S0) lessons only; see allLessonsById for S0 + S1. */
export const lessonsById = Object.fromEntries(lessons.map((l) => [l.id, l]))
/** Every lesson whose progress we store (S0 phonics + S1 standard lessons). */
export const allLessonsById = { ...lessonsById, ...s1LessonsById }

/** Every phonics word, with the lesson it belongs to. */
export const wordsById = Object.fromEntries(
  lessons.flatMap((lesson) => lesson.words.map((w) => [w.id, { ...w, lessonId: lesson.id }])),
)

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
}

/** Look up any SRS item by id prefix. */
export function itemById(itemId) {
  if (itemId.startsWith('letter_')) return { kind: 'letter', item: lettersById[itemId] }
  if (itemId.startsWith('w_')) return { kind: 'word', item: wordsById[itemId] }
  if (itemId.startsWith('pair_')) return { kind: 'pair', item: pairsById[itemId] }
  if (itemId.startsWith('ch_')) return { kind: 'chunk', item: chunksById[itemId] }
  if (itemId.startsWith('sw_')) return { kind: 'sight', item: sightWordsById[itemId] }
  if (itemId.startsWith('lx_')) return { kind: 'lex', item: lexById[itemId] }
  return { kind: null, item: null }
}

/** Text TTS should speak for a phoneme when no recording exists (an example word). */
export function phonemeFallbackText(phonemeId) {
  return phonemesById[phonemeId]?.example || ''
}
