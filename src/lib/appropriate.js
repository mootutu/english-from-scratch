// Pure helpers for the `appropriate` exercise (content/README.md, "Exercise type appropriate"):
// which reply fits the situation. Shared by components/exercises (Appropriate.jsx, ExerciseRenderer) and lib/mistakes.js.
import { seededShuffle } from './compare'

/** Level labels shown after the choice. */
export const LEVEL_ZH = { good: '得体', blunt: '生硬', wrong: '不合适' }

/** Exactly 3 options with text, each with a known level, exactly one `good`. */
export function isValidAppropriate(options) {
  if (!Array.isArray(options) || options.length !== 3) return false
  if (!options.every((o) => o && typeof o.en === 'string' && o.en.trim() && LEVEL_ZH[o.level])) return false
  return options.filter((o) => o.level === 'good').length === 1
}

/**
 * The options in a stable shuffled order for this exercise (same seed → same order on every visit
 * and redo), each with its original index.
 * @returns {{ en: string, level: string, noteZh?: string, index: number }[]}
 */
export function orderAppropriate(options, seed) {
  const list = (Array.isArray(options) ? options : []).map((o, index) => ({ ...o, index }))
  return seededShuffle(list, `appropriate:${seed ?? list.map((o) => o.en).join('|')}`)
}

/** Chinese verdict line after a pick: the good option is the only right answer. */
export function verdictZh(picked, good) {
  if (!picked) return ''
  if (picked.level === 'good') return '选对了，这样说最得体。'
  if (picked.level === 'blunt') return `意思能懂，但听起来生硬。更得体的说法是：${good?.en ?? ''}`
  return `这样说不合适。更得体的说法是：${good?.en ?? ''}`
}
