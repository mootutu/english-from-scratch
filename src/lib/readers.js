// S1 graded readers (content/s1/readers/*.json; schema in content/README.md, M2b additions).
// A reader opens when its afterLessonId lesson is done. Progress: progress.readers[id] = { doneAt, score }.
import { s1Readers, s1ReadersById } from '../content'
import { s1Unlocked } from './learning'
import { getState, logActivity, update } from './storage'

/** Is this reader open? (S1 unlocked and its lesson done.) */
export function readerUnlocked(readerId, progress = getState().progress) {
  const r = s1ReadersById[readerId]
  if (!r || !s1Unlocked(progress)) return false
  return progress.lessons[r.afterLessonId]?.status === 'done'
}

/** 'locked' | 'open' | 'done' */
export function readerStatus(readerId, progress = getState().progress) {
  if (progress.readers?.[readerId]?.doneAt) return 'done'
  return readerUnlocked(readerId, progress) ? 'open' : 'locked'
}

/** First reader that is open and not read yet, in order; null when none. */
export function nextReader(progress = getState().progress) {
  return s1Readers.find((r) => readerStatus(r.id, progress) === 'open') || null
}

/** The reader placed after this lesson, if any. */
export function readerAfterLesson(lessonId) {
  return s1Readers.find((r) => r.afterLessonId === lessonId) || null
}

/** Readers of one unit, in order. */
export function readersForUnit(unit) {
  return s1Readers.filter((r) => r.unit === unit)
}

/**
 * Mark a reader read. score: share of comprehension questions right (0..1), or null when none
 * were answered on this visit (keeps an earlier score). The first finish time is kept.
 */
export function completeReader(readerId, { score = null, minutes = 0 } = {}) {
  if (!s1ReadersById[readerId]) return
  update((s) => {
    const prev = s.progress.readers[readerId] || {}
    s.progress.readers[readerId] = {
      doneAt: prev.doneAt || new Date().toISOString(),
      score: score == null ? (prev.score ?? null) : Math.max(score, prev.score ?? 0),
    }
  })
  if (minutes) logActivity({ minutes })
}
