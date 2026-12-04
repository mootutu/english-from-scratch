// Shared learning actions so pages stay consistent.
import { FACES, lessons, wordsById } from '../content'
import { enroll } from './srs'
import { getState, logActivity, update } from './storage'

export function lessonStatus(lessonId) {
  return getState().progress.lessons[lessonId]?.status || 'locked-or-new'
}

/** First lesson that isn't done yet (lessons are taken in order). */
export function nextLesson(progress = getState().progress) {
  return lessons.find((l) => progress.lessons[l.id]?.status !== 'done') || null
}

/** A lesson is open if it is the first lesson or the previous one is done. */
export function isLessonUnlocked(lessonId, progress = getState().progress) {
  const idx = lessons.findIndex((l) => l.id === lessonId)
  if (idx <= 0) return true
  return progress.lessons[lessons[idx - 1].id]?.status === 'done'
}

export function startLesson(lessonId) {
  update((s) => {
    const cur = s.progress.lessons[lessonId]
    if (!cur) s.progress.lessons[lessonId] = { status: 'started', stars: 0, doneAt: null }
  })
}

/**
 * Mark a phonics lesson done and enroll its words into SRS.
 * @param {string} lessonId
 * @param {{score: number}} result score in 0..1 from the end-of-lesson exercises
 */
export function completeLesson(lessonId, { score = 1 } = {}) {
  const lesson = lessons.find((l) => l.id === lessonId)
  if (!lesson) return
  const stars = score >= 0.9 ? 3 : score >= 0.7 ? 2 : 1
  let added = 0
  for (const w of lesson.words) {
    // Count new items (not faces), matching enrollItem's newItems accounting.
    if (enroll({ itemId: w.id, kind: 'word', faces: FACES.word })) added += 1
  }
  update((s) => {
    const prev = s.progress.lessons[lessonId]
    s.progress.lessons[lessonId] = {
      status: 'done',
      stars: Math.max(stars, prev?.stars || 0),
      doneAt: prev?.doneAt || new Date().toISOString(),
    }
  })
  logActivity({ newItems: added })
}

/** Enroll a letter / pair / chunk on first study. Safe to call repeatedly. */
export function enrollItem(itemId, kind) {
  const added = enroll({ itemId, kind, faces: FACES[kind] })
  if (added) logActivity({ newItems: 1 })
  return added
}

/** Record a minimal-pair answer for per-pair error rates. */
export function recordPairAnswer(pairId, correct) {
  update((s) => {
    const p = s.pairs[pairId] || { seen: 0, wrong: 0, last: null }
    p.seen += 1
    if (!correct) p.wrong += 1
    p.last = new Date().toISOString()
    s.pairs[pairId] = p
  })
}

/** Error rate with a mild prior so unseen pairs aren't 0 or 1. */
export function pairErrorRate(stat) {
  if (!stat) return 0.5
  return (stat.wrong + 1) / (stat.seen + 2)
}

export { wordsById }
