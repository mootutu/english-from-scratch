// Central content index. Pages import from here, never from content/ directly.
import letters from '../../content/letters.json'
import phonemes from '../../content/phonemes.json'
import pairs from '../../content/pairs.json'
import chunks from '../../content/chunks.json'

const phonicsModules = import.meta.glob('../../content/phonics/p*.json', { eager: true, import: 'default' })

export { letters, phonemes, pairs, chunks }

export const lessons = Object.values(phonicsModules).sort((a, b) => a.order - b.order)

export const lettersById = Object.fromEntries(letters.map((l) => [l.id, l]))
export const phonemesById = Object.fromEntries(phonemes.map((p) => [p.id, p]))
export const pairsById = Object.fromEntries(pairs.map((p) => [p.id, p]))
export const chunksById = Object.fromEntries(chunks.map((c) => [c.id, c]))
export const lessonsById = Object.fromEntries(lessons.map((l) => [l.id, l]))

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
}

/** Look up any SRS item by id prefix. */
export function itemById(itemId) {
  if (itemId.startsWith('letter_')) return { kind: 'letter', item: lettersById[itemId] }
  if (itemId.startsWith('w_')) return { kind: 'word', item: wordsById[itemId] }
  if (itemId.startsWith('pair_')) return { kind: 'pair', item: pairsById[itemId] }
  if (itemId.startsWith('ch_')) return { kind: 'chunk', item: chunksById[itemId] }
  return { kind: null, item: null }
}

/** Text TTS should speak for a phoneme when no recording exists (an example word). */
export function phonemeFallbackText(phonemeId) {
  return phonemesById[phonemeId]?.example || ''
}
