// Shared learning actions so pages stay consistent.
import { FACES, lessons, s1Lessons, s2Lessons, s2LessonsById, s3Lessons, s3LessonsById, testsById, wordsById } from '../content'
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

/* ---------------------------------------------------------------- S1 standard lessons */

/** Can S1 be entered? Passed the S0 gate, or soft-unlocked after repeated attempts. */
export function s1Unlocked(progress = getState().progress) {
  const t = progress.tests?.test_s0
  return Boolean(t?.passedAt || t?.softUnlocked)
}

/** S1 lessons open in order once S1 is unlocked. */
export function isS1LessonUnlocked(lessonId, progress = getState().progress) {
  if (!s1Unlocked(progress)) return false
  const idx = s1Lessons.findIndex((l) => l.id === lessonId)
  if (idx < 0) return false
  if (idx === 0) return true
  return progress.lessons[s1Lessons[idx - 1].id]?.status === 'done'
}

/* ---------------------------------------------------------------- S2 (M3) */

/** Can S2 be entered? Passed the S1 gate, or soft-unlocked after repeated attempts. */
export function s2Unlocked(progress = getState().progress) {
  const t = progress.tests?.test_s1
  return Boolean(t?.passedAt || t?.softUnlocked)
}

/** S2 lessons open in order once S2 is unlocked. */
export function isS2LessonUnlocked(lessonId, progress = getState().progress) {
  if (!s2Unlocked(progress)) return false
  const idx = s2Lessons.findIndex((l) => l.id === lessonId)
  if (idx < 0) return false
  if (idx === 0) return true
  return progress.lessons[s2Lessons[idx - 1].id]?.status === 'done'
}

/** First S2 lesson not done yet. */
export function nextS2Lesson(progress = getState().progress) {
  return s2Lessons.find((l) => progress.lessons[l.id]?.status !== 'done') || null
}

/** Planned S2 lessons (content/s2/SYLLABUS.md: 7 units × 4 lessons) and the last one of them. */
export const S2_PLANNED_LESSONS = 28
export const S2_LAST_LESSON_ID = 's2-u7-l4'
export const S2_GATE_ID = 'test_s2'

/**
 * Is the S2 course content complete? All 28 planned lessons exist, or the last planned one
 * (s2-u7-l4) does. Only when this is false are S2 lessons "still being made".
 */
export function s2CourseComplete() {
  return s2Lessons.length >= S2_PLANNED_LESSONS || Boolean(s2LessonsById[S2_LAST_LESSON_ID])
}

/** How many S2 lessons are done. */
export function s2LessonsDone(progress = getState().progress) {
  return s2Lessons.filter((l) => progress.lessons[l.id]?.status === 'done').length
}

/** Every S2 lesson is done and the course is complete (see s2CourseComplete). */
export function s2AllLessonsDone(progress = getState().progress) {
  return s2Lessons.length > 0 && s2CourseComplete() && s2Lessons.every((l) => progress.lessons[l.id]?.status === 'done')
}

/**
 * Is the S2 gate the learner's next step? S2 is open, every S2 lesson is done and test_s2 exists.
 * (Like the S1 gate, #/test/test_s2 can still be opened earlier from the map.)
 */
export function s2GateOpen(progress = getState().progress) {
  return s2Unlocked(progress) && s2AllLessonsDone(progress) && Boolean(testsById[S2_GATE_ID])
}

/**
 * Can S3 be entered? Passed the S2 gate, or soft-unlocked after repeated attempts (the same rule as
 * s1Unlocked / s2Unlocked). Without S3 lessons (s3HasLessons) Today and the map say it is being made.
 */
export function s3Unlocked(progress = getState().progress) {
  const t = progress.tests?.[S2_GATE_ID]
  return Boolean(t?.passedAt || t?.softUnlocked)
}

/* ---------------------------------------------------------------- S3 (M4) */

/**
 * Planned S3 lessons (content/s3/SYLLABUS.md: 6 units × 5 lessons), the last one, and the S3 gate
 * (after U6, M4b). While some planned lessons are missing, the rest of S3 is "being made".
 */
export const S3_PLANNED_LESSONS = 30
export const S3_LESSONS_PER_UNIT = 5
export const S3_UNITS = 6
export const S3_LAST_LESSON_ID = 's3-u6-l5'
export const S3_GATE_ID = 'test_s3'

/** S3 lessons open in order once S3 is unlocked (test_s2 passed or soft-unlocked). */
export function isS3LessonUnlocked(lessonId, progress = getState().progress) {
  if (!s3Unlocked(progress)) return false
  const idx = s3Lessons.findIndex((l) => l.id === lessonId)
  if (idx < 0) return false
  if (idx === 0) return true
  return progress.lessons[s3Lessons[idx - 1].id]?.status === 'done'
}

/** First S3 lesson not done yet. */
export function nextS3Lesson(progress = getState().progress) {
  return s3Lessons.find((l) => progress.lessons[l.id]?.status !== 'done') || null
}

/** Is any S3 content online? (Without it an open S3 is "being made", as before M4a.) */
export function s3HasLessons() {
  return s3Lessons.length > 0
}

/** All 30 planned S3 lessons exist, or the last planned one (s3-u6-l5) does. */
export function s3CourseComplete() {
  return s3Lessons.length >= S3_PLANNED_LESSONS || Boolean(s3LessonsById[S3_LAST_LESSON_ID])
}

/** How many S3 lessons are done. */
export function s3LessonsDone(progress = getState().progress) {
  return s3Lessons.filter((l) => progress.lessons[l.id]?.status === 'done').length
}

/** Every S3 lesson is done and the course is complete (see s3CourseComplete). */
export function s3AllLessonsDone(progress = getState().progress) {
  return s3Lessons.length > 0 && s3CourseComplete() && s3Lessons.every((l) => progress.lessons[l.id]?.status === 'done')
}

/** Every S3 lesson that exists is done, but later units are still being made. */
export function s3WaitingForUnits(progress = getState().progress) {
  return (
    s3Lessons.length > 0 && !s3CourseComplete() && s3Lessons.every((l) => progress.lessons[l.id]?.status === 'done')
  )
}

/** Unit numbers that have at least one S3 lesson, in order. */
export function s3UnitsOnline() {
  return [...new Set(s3Lessons.map((l) => l.unit))].filter((u) => Number.isInteger(u)).sort((a, b) => a - b)
}

/** The S3 lessons of one unit that exist, in order. */
export function s3UnitLessons(unit) {
  return s3Lessons.filter((l) => l.unit === unit)
}

/**
 * Does every planned lesson of an S3 unit exist (5 per unit)? Once the course is complete
 * (s3CourseComplete) every unit counts as complete, like the stage itself.
 */
export function s3UnitComplete(unit) {
  return s3CourseComplete() || s3UnitLessons(unit).length >= S3_LESSONS_PER_UNIT
}

/** Is the S3 gate the learner's next step? S3 is open, every S3 lesson is done and test_s3 exists (M4b). */
export function s3GateOpen(progress = getState().progress) {
  return s3Unlocked(progress) && s3AllLessonsDone(progress) && Boolean(testsById[S3_GATE_ID])
}

/**
 * Is the S3 gate behind the learner? test_s3 exists and is passed or soft-unlocked (the same rule as
 * s3Unlocked for test_s2). Taking it early does not finish S3 by itself: see s3Finished.
 */
export function s3GateCleared(progress = getState().progress) {
  const t = progress.tests?.[S3_GATE_ID]
  return Boolean(testsById[S3_GATE_ID] && (t?.passedAt || t?.softUnlocked))
}

/**
 * S3 is finished: S3 is open, every planned S3 lesson exists and is done, and the S3 gate is passed or
 * soft-unlocked. Until S4 exists, Today and the Map then say S4 is being made.
 */
export function s3Finished(progress = getState().progress) {
  return s3Unlocked(progress) && s3AllLessonsDone(progress) && s3GateCleared(progress)
}

/* ---------------------------------------------------------------- any stage */

/** 1, 2 or 3 from a lesson id (s1-… / s2-… / s3-…), else 0 (S0 phonics and unknown ids). */
export function stageOfLessonId(lessonId) {
  const m = /^s(\d)-/.exec(String(lessonId || ''))
  return m ? Number(m[1]) : 0
}

/** Any standard lesson (S1, S2 or S3): is it open? */
export function isStageLessonUnlocked(lessonId, progress = getState().progress) {
  const stage = stageOfLessonId(lessonId)
  if (stage === 3) return isS3LessonUnlocked(lessonId, progress)
  if (stage === 2) return isS2LessonUnlocked(lessonId, progress)
  return isS1LessonUnlocked(lessonId, progress)
}

/** First S1 lesson not done yet. */
export function nextS1Lesson(progress = getState().progress) {
  return s1Lessons.find((l) => progress.lessons[l.id]?.status !== 'done') || null
}

/** Which day (A/B/C) the learner should do next in an S1 lesson, or null when done. */
export function nextS1Day(lessonId, progress = getState().progress) {
  const rec = progress.lessons[lessonId]
  if (rec?.status === 'done') return null
  const done = rec?.daysDone || []
  return ['A', 'B', 'C'].find((d) => !done.includes(d)) || null
}

const KIND_BY_PREFIX = { ch_: 'chunk', lx_: 'lex', sw_: 'sight', iv_: 'irr', rw_: 'rw' }
const kindFor = (itemId) => KIND_BY_PREFIX[itemId.slice(0, 3)] || null

/**
 * Finish one day of an S1 / S2 / S3 lesson: enroll that day's new items (A/B) into SRS, record the day,
 * and on day C mark the lesson done with stars from the score (0..1).
 * Day C also enrolls the A and B items and records those days, so a lesson can never end up
 * done with new items that never reached SRS (enroll() skips cards that already exist).
 * score null (nothing answered on this visit) keeps the earlier stars, or 1 star on a first finish.
 */
export function completeS1Day(lessonId, day, { score = 1, minutes = 0 } = {}) {
  const lesson = [...s1Lessons, ...s2Lessons, ...s3Lessons].find((l) => l.id === lessonId)
  if (!lesson) return
  const enrollDays = day === 'C' ? ['A', 'B', 'C'] : [day]
  let added = 0
  for (const d of enrollDays) {
    for (const itemId of lesson.newItems?.[d] || []) {
      const kind = kindFor(itemId)
      if (kind) added += enroll({ itemId, kind, faces: FACES[kind] }) ? 1 : 0
    }
  }
  update((s) => {
    const prev = s.progress.lessons[lessonId] || { status: 'started', stars: 0, doneAt: null }
    const prevDays = prev.daysDone || []
    const daysDone = [...new Set([...prevDays, ...enrollDays])]
    // dayDoneAt: when each day was first finished (lets the home page tell "finished today").
    // Redoing a day, or any day of a lesson that is already done, keeps the old time, so practising
    // an old lesson never counts as today's new lesson day.
    const dayDoneAt = { ...(prev.dayDoneAt || {}) }
    if (prev.status !== 'done' && !prevDays.includes(day)) dayDoneAt[day] = new Date().toISOString()
    const rec = { ...prev, daysDone, dayDoneAt, status: prev.status === 'done' ? 'done' : 'started' }
    if (day === 'C') {
      const stars = score == null ? 0 : score >= 0.9 ? 3 : score >= 0.7 ? 2 : 1
      rec.status = 'done'
      rec.stars = Math.max(stars, prev.stars || 0) || 1
      rec.doneAt = prev.doneAt || new Date().toISOString()
    }
    s.progress.lessons[lessonId] = rec
  })
  logActivity({ newItems: added, minutes })
}
