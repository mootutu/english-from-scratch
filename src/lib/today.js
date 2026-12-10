// Builds the ordered daily plan shown on #/ (docs/ROADMAP.md, 每日学习流程):
// ① 复习 → ② 新课 → ③ 听辨, plus an optional 语块 step once a few lessons are done.
// The ② slot follows the learner through the course:
//   S0 phonics lessons → the S0 gate (test_s0) → S1 lessons, one day (A/B/C) at a time
//   → the S1 gate (test_s1) once all 24 lessons are done → S2 lessons (same A/B/C days)
//   → the S2 gate (test_s2) once every S2 lesson is done ("the rest of S2 is being made" only while
//   S2 lessons are genuinely missing, see learning.s2CourseComplete) → S3 lessons once the S2 gate
//   is passed or soft-unlocked (A/B/C days, a role-play on day C) → the S3 gate (test_s3) once every
//   S3 lesson is done → "S4 is being made" once the S3 gate is passed or soft-unlocked (review, reading
//   or outside input every day, the weekly 真人口语). While S3 has no lessons at all, "S3 is being made"
//   (review + reading every day); while later S3 lessons are missing, "the next units are being made".
// In S1 an optional 读物 step follows when a graded reader is open and not read yet. S2 and S3 read
// every day (docs/ROADMAP.md ④ 阅读): one story / reader a day while one is open, otherwise an
// optional outside reading / listening step (#/links + 记录站外分钟); plus an optional 写作 step when
// a writing task is open and not written yet.
// S3 adds (README "M4a additions > Today and Map in S3"): the 写作块 on settings.writingDays (an open
// email task becomes a main step in place of the reading and listening steps), the optional unit quiz
// after a unit's last lesson until it is passed, and a weekly optional 真人口语 step.
// Pure function of (state, now) so the home page can render it from useStore().
import {
  FACES,
  allLessonsById,
  chunks,
  lessons,
  s1Lessons,
  s2Lessons,
  s2Stories,
  s3Lessons,
  s3Readers,
  testsById,
  writeTasks,
} from '../content'

const S0_CHUNK_IDS = new Set(chunks.map((c) => c.id))
import { quizStatus, quizzesForStage, testStatus } from './gates'
import { externalThisWeek, externalToday } from './externalLog'
import {
  nextS1Day,
  nextS1Lesson,
  nextS2Lesson,
  nextS3Lesson,
  S2_GATE_ID,
  S2_PLANNED_LESSONS,
  S3_GATE_ID,
  S3_PLANNED_LESSONS,
  s1Unlocked,
  s2AllLessonsDone,
  s2CourseComplete,
  s2Unlocked,
  s3AllLessonsDone,
  s3CourseComplete,
  s3Finished as s3FinishedLearning,
  s3HasLessons,
  s3UnitComplete,
  s3UnitLessons,
  s3Unlocked,
  s3UnitsOnline,
} from './learning'
import { nextReader, READER_KIND_ZH, readersForStage, readerStatus } from './readers'
import { dueCards, SECONDS_PER_REVIEW } from './srs'
import { todayKey } from './storage'

export const S0_GATE_ID = 'test_s0'
export const S1_GATE_ID = 'test_s1'
/** Planned S1 lessons (docs/ROADMAP.md). The S1 gate opens once all of them exist and are done. */
export const S1_PLANNED_LESSONS = 24
/** test_s2 and the 28 planned S2 lessons (content/s2/SYLLABUS.md) live in lib/learning.js, as do S3's. */
export { S2_GATE_ID, S2_PLANNED_LESSONS, S3_GATE_ID, S3_PLANNED_LESSONS }

const READER_MINUTES = 5
/** Planned S2 series stories (content/s2/SYLLABUS.md, 故事圣经). */
const S2_PLANNED_STORIES = 20
/** ④ 阅读 outside the site (docs/ROADMAP.md: 10 minutes) when no S2 story is open. */
const OUTSIDE_READING_MINUTES = 10
const WRITE_MINUTES = 15
/** Planned S3 readers (content/s3/SYLLABUS.md, 读物 25 篇). */
const S3_PLANNED_READERS = 25
/** 写作块 (docs/ROADMAP.md: S3 起每周 2 天，各 20 分钟). */
const WRITE_BLOCK_MINUTES = 20
/** Default settings.writingDays: Wednesday and Saturday (0 = Sunday). */
const DEFAULT_WRITING_DAYS = [3, 6]
/** 真人口语 (README "M4a additions": once a week, 15 minutes with a person or a voice tool). */
const SPEAK_MINUTES = 15

const LESSON_MINUTES = 15
const S1_DAY_MINUTES = 20
const S1_DAY_DESC = {
  A: '听对话，学前 8 个新项',
  B: '学后 8 个新项，做语法卡和练习',
  C: '巩固练习、听写、读物和本课输出',
}
const S2_DAY_DESC = {
  A: '听对话，学前 8 个新项',
  B: '学后 8 个新项，做语法卡和句子变形',
  C: '巩固练习、听写、读物和本课输出',
}
const S3_DAY_DESC = {
  A: '听对话，学前 8 个新项',
  B: '学后 8 个新项，做语法卡和句子练习',
  C: '巩固练习、读物、角色扮演和本课输出',
}
const DAY_DESC = { 1: S1_DAY_DESC, 2: S2_DAY_DESC, 3: S3_DAY_DESC }
const PAIRS_MINUTES = 7
const CHUNKS_MINUTES = 5
/** Lessons done before chunk practice is suggested on the home page. */
const CHUNKS_AFTER_LESSONS = 3

function isToday(iso, now) {
  if (!iso) return false
  const d = new Date(iso)
  return !Number.isNaN(d.getTime()) && todayKey(d) === todayKey(now)
}

function itemIdOf(key) {
  return key.slice(0, key.lastIndexOf(':'))
}

/** Short Chinese date for retest dates: "12 月 8 日 09:05". */
export function formatShortDate(date) {
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${hh}:${mm}`
}

/** All 12 S0 phonics lessons done? */
export function phonicsAllDone(progress) {
  return lessons.every((l) => progress.lessons[l.id]?.status === 'done')
}

/** Every planned S1 lesson exists as content and is done (the S1 gate is open). */
export function s1AllDone(progress) {
  return (
    s1Lessons.length >= S1_PLANNED_LESSONS && s1Lessons.every((l) => progress.lessons[l.id]?.status === 'done')
  )
}

/**
 * Every S2 lesson is done and none is still being made (all 28 exist, or the last one, s2-u7-l4,
 * does): the S2 gate can open. See learning.s2AllLessonsDone.
 */
export function s2AllDone(progress) {
  return s2AllLessonsDone(progress)
}

/** A stage gate passed, or the learner chose to go on without passing. False when the test doesn't exist. */
function gateCleared(testId, progress, now = new Date()) {
  if (!testsById[testId]) return false
  const st = testStatus(testId, progress, now)
  return st.passed || st.softUnlocked
}

/** S1 gate passed, or the learner chose to go on without passing. */
export function s1GateCleared(progress, now = new Date()) {
  return gateCleared(S1_GATE_ID, progress, now)
}

/** S2 gate passed, or the learner chose to go on without passing (learning.s3Unlocked). */
export function s2GateCleared(progress, now = new Date()) {
  return gateCleared(S2_GATE_ID, progress, now)
}

/** Every S3 lesson is done and none is still being made (learning.s3AllLessonsDone). */
export function s3AllDone(progress) {
  return s3AllLessonsDone(progress)
}

/** S3 gate (M4b) passed or soft-unlocked. False while test_s3 doesn't exist. */
export function s3GateCleared(progress, now = new Date()) {
  return gateCleared(S3_GATE_ID, progress, now)
}

/**
 * S3 is finished: every planned S3 lesson exists and is done, and the S3 gate is passed or
 * soft-unlocked (learning.s3Finished). S4 is being made after that.
 */
export function s3Finished(progress) {
  return s3FinishedLearning(progress)
}

/**
 * The learner is in S3 with S3 lessons to take: the S2 gate is passed or soft-unlocked (like S1 → S2,
 * passing the gate early also moves the learner on) and S3 content exists. While S3 has no lessons,
 * an open S3 shows "S3 is being made" in the S2 part of the plan instead.
 */
export function inS3Course(progress) {
  return s3Unlocked(progress) && s3HasLessons()
}

/**
 * S2 is finished: every lesson done and the S2 gate passed or soft-unlocked. Passing the gate early
 * alone doesn't finish S2 (the lessons still come first), as for S1.
 */
export function s2Finished(progress, now = new Date()) {
  return s2AllDone(progress) && s2GateCleared(progress, now)
}

/**
 * The stage the learner is in now: 0 (phonics), 1 (S1 open), 2 (S2 open: the S1 gate passed or
 * soft-unlocked; lib/learning.s2Unlocked) or 3 (S3 open with lessons, inS3Course). Passing a gate
 * early also moves the learner on.
 */
export function currentStage(progress) {
  if (inS3Course(progress)) return 3
  if (s2Unlocked(progress)) return 2
  if (s1Unlocked(progress)) return 1
  return 0
}

/**
 * S1 is finished: every lesson done and the gate passed or soft-unlocked. The gate can be taken
 * (and passed, or soft-unlocked) before the lessons are done; that alone doesn't finish S1.
 */
export function s1Finished(progress, now = new Date()) {
  return s1AllDone(progress) && s1GateCleared(progress, now)
}

/**
 * Where the "课程" tab / button should go right now:
 * phonics while S1 is locked; in S1 the next S1 lesson, else the S1 gate, else the S1 part of the map;
 * in S2 the next S2 lesson, else the S2 gate (once it exists), else the S2 part of the map;
 * in S3 the next S3 lesson, else the S3 gate (M4b, once it exists), else the S3 part of the map.
 */
export function courseTarget(progress) {
  if (!s1Unlocked(progress)) return '/phonics'
  if (inS3Course(progress)) {
    const next3 = nextS3Lesson(progress)
    if (next3) return `/lesson/${next3.id}`
    if (s3AllDone(progress) && testsById[S3_GATE_ID]) {
      // S3 finished: S4 is being made (the map's "later stages" part says so).
      return s3GateCleared(progress) ? '/map#later' : `/test/${S3_GATE_ID}`
    }
    return '/map#s3'
  }
  if (s2Unlocked(progress)) {
    const next2 = nextS2Lesson(progress)
    if (next2) return `/lesson/${next2.id}`
    if (s2AllDone(progress) && testsById[S2_GATE_ID]) {
      // S2 finished: S3 is being made (the map's "later stages" part says so).
      return s2GateCleared(progress) ? '/map#later' : `/test/${S2_GATE_ID}`
    }
    return '/map#s2'
  }
  const next = nextS1Lesson(progress)
  if (next) return `/lesson/${next.id}`
  if (s1AllDone(progress) && testsById[S1_GATE_ID] && !s1GateCleared(progress)) return `/test/${S1_GATE_ID}`
  return '/map#s1'
}

const KIND_BY_PREFIX = { ch_: 'chunk', lx_: 'lex', sw_: 'sight', iv_: 'irr', rw_: 'rw' }

/**
 * Was a day of this S1 / S2 lesson finished today? Returns 'A' | 'B' | 'C' or null.
 * Day C sets doneAt; days A/B set dayDoneAt[day] the first time they are finished (never again
 * once the lesson is done, see learning.completeS1Day). Records from before dayDoneAt existed fall
 * back to that day's new items enrolled into SRS today and not reviewed yet.
 */
export function s1DayDoneToday(lesson, state, now = new Date()) {
  const rec = state.progress.lessons[lesson.id]
  if (!rec) return null
  const days = rec.daysDone || []
  if (days.includes('C') && isToday(rec.doneAt, now)) return 'C'
  for (const d of ['B', 'A']) {
    if (!days.includes(d)) continue
    if (isToday(rec.dayDoneAt?.[d], now)) return d
    const items = lesson.newItems?.[d] || []
    const enrolledToday = items.some((itemId) => {
      const kind = KIND_BY_PREFIX[itemId.slice(0, 3)] || null
      return (FACES[kind] || []).some((face) => {
        const card = state.srs[`${itemId}:${face}`]?.card
        return card && card.state === 0 && isToday(card.due, now)
      })
    })
    if (enrolledToday) return d
  }
  return null
}

/** Counts used by the home page stats row and the stage map. */
export function learningStats(state, now = new Date()) {
  const lessonsDone = lessons.filter((l) => state.progress.lessons[l.id]?.status === 'done').length
  const s1Done = s1Lessons.filter((l) => state.progress.lessons[l.id]?.status === 'done').length
  const s2Done = s2Lessons.filter((l) => state.progress.lessons[l.id]?.status === 'done').length
  const s3Done = s3Lessons.filter((l) => state.progress.lessons[l.id]?.status === 'done').length
  const items = {
    letter: new Set(),
    word: new Set(),
    pair: new Set(),
    chunk: new Set(),
    sight: new Set(),
    lex: new Set(),
    irr: new Set(),
    rw: new Set(),
  }
  for (const [key, entry] of Object.entries(state.srs)) {
    items[entry.kind]?.add(itemIdOf(key))
  }
  const today = state.log[todayKey(now)]
  return {
    lessonsDone,
    lessonsTotal: lessons.length,
    s1Done,
    s1Total: s1Lessons.length,
    s1Unlocked: s1Unlocked(state.progress),
    s2Done,
    s2Total: s2Lessons.length,
    s2Unlocked: s2Unlocked(state.progress),
    // S2 lessons still being made (fewer than planned and the last one missing)
    s2Coming: !s2CourseComplete(),
    // The S2 gate passed or soft-unlocked: S3 is next (being made while it has no lessons)
    s3Unlocked: s3Unlocked(state.progress),
    s3Done,
    s3Total: s3Lessons.length,
    // S3 is open and has lessons (inS3Course)
    s3Open: inS3Course(state.progress),
    // S3 lessons still being made (fewer than planned and the last one missing)
    s3Coming: !s3CourseComplete(),
    // Every S3 lesson done and the S3 gate passed or soft-unlocked: S4 is next (being made)
    s3Finished: s3Finished(state.progress),
    letters: items.letter.size,
    // 已学单词: S0 phonics words + S1–S3 lexicon words + reader words the learner chose to learn
    words: items.word.size + items.lex.size + items.rw.size,
    // Irregular verbs in SRS (their past forms; the base form is usually a lexicon word already)
    irr: items.irr.size,
    pairs: items.pair.size,
    // Shown against the S0 Chunks page total, so S1 lesson chunks are counted separately.
    chunks: [...items.chunk].filter((id) => S0_CHUNK_IDS.has(id)).length,
    s1Chunks: [...items.chunk].filter((id) => !S0_CHUNK_IDS.has(id)).length,
    sight: items.sight.size,
    due: dueCards(now, state.srs).length,
    todayMinutes: today ? today.minutes : 0,
  }
}

/** True when the learner has never done anything (first visit). */
export function isFirstVisit(state) {
  return (
    Object.keys(state.srs).length === 0 &&
    Object.keys(state.progress.lessons).length === 0 &&
    Object.keys(state.pairs).length === 0 &&
    Object.keys(state.log).length === 0
  )
}

/**
 * @param {object} state learner state from storage.js
 * @param {Date} now
 * @param {boolean|null} canSpeak from useCanSpeak(): when false, listening cards that would be silent
 *   here don't count as review backlog (Review leaves them due for a device with sound)
 * @returns {Array<{id: string, title: string, detail: string, to: string|null, done: boolean,
 *   minutes: number, blocked?: boolean, reason?: string, optional?: boolean, weekly?: boolean}>}
 *   weekly: a once-a-week step (真人口语); its minutes are not part of the day's remaining time
 */
export function buildTodayPlan(state, now = new Date(), canSpeak = null) {
  const steps = []
  const progress = state.progress
  const today = state.log[todayKey(now)] || { minutes: 0, reviews: 0, newItems: 0 }

  // ① Review
  const due = dueCards(now, state.srs, canSpeak).filter((d) => !d.silent)
  const reviewMinutes = (due.length * SECONDS_PER_REVIEW) / 60
  steps.push({
    id: 'review',
    title: '复习',
    detail: due.length
      ? `${due.length} 张卡片到期，约 ${Math.max(1, Math.ceil(reviewMinutes))} 分钟`
      : today.reviews
        ? `今天已复习 ${today.reviews} 张，没有到期的卡片了`
        : '今天没有到期的卡片',
    to: '/review',
    done: due.length === 0,
    minutes: Math.ceil(reviewMinutes),
  })

  // ② Course slot (throttled when the review backlog is large):
  //    phonics lesson → S0 gate → S1 lesson day.
  const throttled = reviewMinutes > (state.settings.dailyGoalMin || 45) * 0.5
  const inS1 = s1Unlocked(progress)
  const inS2 = s2Unlocked(progress)
  const inS3 = inS3Course(progress)
  // S3 写作块 days: the open email task replaces the reading and listening steps.
  let writingBlock = null
  if (inS3) {
    // S3 lesson days → the S3 gate (M4b) once every S3 lesson is done and the gate exists
    // (not on the day the last one was finished) → "S4 is being made" once it is cleared.
    const s3Done = s3AllDone(progress) && testsById[S3_GATE_ID]
    if (s3Done && gateCleared(S3_GATE_ID, progress, now)) steps.push(laterStep(S3_GATE_ID, progress, now))
    else if (s3Done && !stageLessonDoneToday(s3Lessons, state, now)) steps.push(gateStep(S3_GATE_ID, progress, now))
    else steps.push(stageLessonStep(3, state, now, throttled))
    writingBlock = writingBlockStep(state, now)
    if (writingBlock) steps.push(writingBlock)
    else {
      // ④ 阅读 every day: one S3 reader, or outside reading when none is open.
      steps.push(readingStep(state, now, 3))
      // Optional email on the other days: open and not written yet.
      const write = writeStep(state, now, 3)
      if (write) steps.push(write)
    }
    // Optional unit quiz after the unit's last lesson, until passed.
    const quiz = quizStep(progress, now)
    if (quiz) steps.push(quiz)
    // Optional 真人口语 once a week.
    const speak = speakStep(state, now)
    if (speak) steps.push(speak)
  } else if (inS2) {
    // S2 lesson days → the S2 gate once every S2 lesson is done and the gate exists
    // (not on the day the last one was finished) → "S3 is being made" once it is cleared.
    const s2Done = s2AllDone(progress) && testsById[S2_GATE_ID]
    if (s2Done && gateCleared(S2_GATE_ID, progress, now)) steps.push(laterStep(S2_GATE_ID, progress, now))
    else if (s2Done && !stageLessonDoneToday(s2Lessons, state, now)) steps.push(gateStep(S2_GATE_ID, progress, now))
    else steps.push(stageLessonStep(2, state, now, throttled))
    // ④ 阅读 every day: today's story, or outside reading when no story is open.
    steps.push(readingStep(state, now, 2))
    // Optional diary: open and not written yet; it never blocks the lesson.
    const write = writeStep(state, now, 2)
    if (write) steps.push(write)
  } else if (inS1) {
    // S1 lesson days → the S1 gate once every lesson is done (not on the day the last one was finished).
    // Passing (or soft-unlocking) the gate opens S2, handled above.
    const s1Done = s1AllDone(progress) && testsById[S1_GATE_ID]
    if (s1Done && !stageLessonDoneToday(s1Lessons, state, now)) steps.push(gateStep(S1_GATE_ID, progress, now))
    else steps.push(stageLessonStep(1, state, now, throttled))
    // Optional reader: one that is open (its lesson done) and not read yet; never blocks the lesson.
    const reader = readerStep(progress, now)
    if (reader) steps.push(reader)
  } else if (phonicsAllDone(progress) && !phonicsDoneToday(progress, now)) steps.push(gateStep(S0_GATE_ID, progress, now))
  else steps.push(phonicsStep(progress, now, throttled))

  // ③ Minimal pairs: done only after a real /pairs session today (Pairs logs pairsRounds when
  // a round of enough questions ends). Single answers, e.g. a pair card in review, don't count.
  const pairsToday = (today.pairsRounds || 0) > 0
  // (Not on an S3 写作块 day: the block replaces ③ and ④, docs/ROADMAP.md.)
  if (!writingBlock) steps.push({
    id: 'pairs',
    title: '听辨',
    detail: pairsToday ? '今天已经练过最小对立词' : '最小对立词听辨，一组 20 题',
    to: '/pairs',
    done: pairsToday,
    minutes: pairsToday ? 0 : PAIRS_MINUTES,
    // From S1 on, listening and shadowing happen inside the lesson; pairs stay as extra practice.
    optional: inS1,
  })

  // Optional: survival chunks once a few lessons are done
  const lessonsDone = lessons.filter((l) => progress.lessons[l.id]?.status === 'done').length
  if (!inS1 && lessonsDone >= CHUNKS_AFTER_LESSONS) {
    const chunksToday = Object.entries(state.srs).some(
      ([key, entry]) =>
        key.startsWith('ch_') &&
        (isToday(entry.card.last_review, now) || (entry.card.state === 0 && isToday(entry.card.due, now))),
    )
    steps.push({
      id: 'chunks',
      title: '语块',
      detail: chunksToday ? '今天已经练过生存语块' : '学几句生存语块：问候、数字、救命句',
      to: '/chunks',
      done: chunksToday,
      minutes: chunksToday ? 0 : CHUNKS_MINUTES,
      optional: true,
    })
  }

  return steps
}

/** The phonics lesson finished today, if any. */
function phonicsDoneToday(progress, now) {
  return (
    lessons.find((l) => progress.lessons[l.id]?.status === 'done' && isToday(progress.lessons[l.id].doneAt, now)) ||
    null
  )
}

/** S0: the next phonics lesson (current M1 behaviour). */
function phonicsStep(progress, now, throttled) {
  const next = lessons.find((l) => progress.lessons[l.id]?.status !== 'done') || null
  const doneToday = phonicsDoneToday(progress, now)
  const step = {
    id: 'lesson',
    title: '新课',
    detail: '',
    to: next ? `/phonics/${next.id}` : null,
    done: Boolean(doneToday),
    minutes: next && !doneToday ? LESSON_MINUTES : 0,
  }
  if (doneToday) {
    if (next) step.detail = `今天学完了「${doneToday.titleZh}」。下一课「${next.titleZh}」可以明天再学`
    else {
      const retestAt = testStatus(S0_GATE_ID, progress, now).canRetestAt
      step.detail = retestAt
        ? `今天学完了最后一课「${doneToday.titleZh}」。${formatShortDate(retestAt)} 起可以重测 S0 关卡`
        : `今天学完了最后一课「${doneToday.titleZh}」。明天可以参加 S0 关卡`
      step.to = `/test/${S0_GATE_ID}`
    }
  } else if (!next) {
    step.detail = 'S0 的拼读课都学完了'
    step.done = true
  } else {
    step.detail = `第 ${next.order} 课 · ${next.titleZh}`
    if (throttled) {
      step.blocked = true
      step.reason = '复习积压，先清复习'
    }
  }
  return step
}

/** Texts that differ between the S0 and the S1 gate step. */
const GATE_TEXT = {
  [S0_GATE_ID]: {
    title: 'S0 关卡',
    minutes: 15,
    first: (m) => `12 课拼读都学完了。测字母音、拼读、对立词和问候语，约 ${m} 分钟`,
    soft: '也可以选择先进入 S1，同时继续复习薄弱的音',
    takenToday: '错得多的词已经放进复习',
    waiting: '这几天先做复习和听辨，把错得多的音练熟',
  },
  [S1_GATE_ID]: {
    title: 'S1 关卡',
    minutes: 25,
    first: (m) => `${S1_PLANNED_LESSONS} 课都学完了。测词汇、语法、听力、阅读和写作，约 ${m} 分钟`,
    soft: '也可以选择先往下走，同时继续复习薄弱的语法',
    takenToday: '错的词和语块已经放进复习',
    waiting: '这几天先做复习，把关卡结果里提到的语法卡再看一遍',
  },
  [S2_GATE_ID]: {
    title: 'S2 关卡',
    minutes: 30,
    first: (m) => `S2 的课都学完了。测词汇、三种时态、不规则动词、听力、阅读、口语和写作，约 ${m} 分钟`,
    soft: '也可以选择先往下走，同时继续复习薄弱的时态和不规则动词',
    takenToday: '错的词和不规则动词已经放进复习',
    waiting: '这几天先做复习，清一清错题本，把关卡结果里提到的语法卡再看一遍',
  },
  [S3_GATE_ID]: {
    title: 'S3 关卡',
    minutes: 35,
    first: (m) => `S3 的课都学完了。测词汇、将来时和比较、听力、阅读、口语和写一封邮件，约 ${m} 分钟`,
    // Nothing comes after S3 yet: the gate page's button is 先不考了（以后再来重测）.
    soft: '也可以选择先不考，以后再来重测，同时继续复习薄弱的语法',
    takenToday: '错的词和短语已经放进复习',
    waiting: '这几天先做复习，清一清错题本，把关卡结果里提到的语法卡再看一遍',
  },
}

/** Take (or wait to retake) a stage gate: S0 when all phonics is done, S1 when all S1 lessons are. */
function gateStep(testId, progress, now) {
  const test = testsById[testId]
  const text = GATE_TEXT[testId]
  const st = testStatus(testId, progress, now)
  const step = {
    id: 'gate',
    title: text.title,
    detail: '',
    to: `/test/${testId}`,
    done: false,
    minutes: test?.minutes || text.minutes,
  }
  const takenToday = isToday(st.lastAt, now)
  if (!st.attempts) {
    step.detail = text.first(step.minutes)
  } else if (st.canSoftUnlock) {
    step.detail = st.canRetestAt
      ? `${formatShortDate(st.canRetestAt)} 起可以重测；${text.soft}`
      : `可以再测一次，${text.soft}`
  } else if (st.canRetestAt) {
    const when = formatShortDate(st.canRetestAt)
    step.minutes = 0
    if (takenToday) {
      step.done = true
      step.detail = `今天参加了关卡，${when} 起可以重测。${text.takenToday}`
    } else {
      step.blocked = true
      step.reason = '等待重测'
      step.detail = `${when} 起可以重测。${text.waiting}`
    }
  } else {
    step.detail = '可以重测了。题目会重新抽，不和上次重复'
  }
  return step
}

/** The next stage after each gate, while it is not made yet. */
const LATER_TEXT = {
  [S2_GATE_ID]: {
    stage: 'S2',
    next: 'S3',
    name: '计划、比较与办事',
    routine: '这段时间每天做复习，再读一读故事或站外的慢速英语，保持手感',
  },
  [S3_GATE_ID]: {
    stage: 'S3',
    next: 'S4',
    name: '经历与连贯表达',
    softHead: '你选择了以后再考，S3 关卡随时可以再测。',
    routine: '这段时间每天做复习，读一篇读物或站外的英语，每周找人用英语聊一次，保持手感',
  },
}

/** The stage after `testId` is not made yet: the gate is passed (or soft-unlocked), keep reviewing. */
function laterStep(testId, progress, now) {
  const st = testStatus(testId, progress, now)
  const text = LATER_TEXT[testId] || LATER_TEXT[S2_GATE_ID]
  const stage = text.stage
  const head = st.passed
    ? isToday(st.passedAt, now)
      ? `今天通过了 ${stage} 关卡。`
      : `${stage} 关卡已通过。`
    : text.softHead || `你选择了先往下走，${stage} 关卡随时可以再测。`
  return {
    id: 'lesson',
    title: `${text.next} 正在制作`,
    detail: `${head}${text.next}「${text.name}」正在制作。${text.routine}`,
    to: '/map#later',
    done: true,
    minutes: 0,
  }
}

/** Per-stage texts of the daily reading step (S2 series stories, S3 readers). */
const STAGE_READING = {
  2: {
    list: s2Stories,
    lessons: s2Lessons,
    title: '读故事',
    after: () => '故事',
    next: '下一集',
    planned: S2_PLANNED_STORIES,
    allRead: (n) => `${n} 集故事都读完了`,
    onlineRead: '已上线的故事都读完了',
    reread: '；也可以重读学过的故事',
  },
  3: {
    list: s3Readers,
    lessons: s3Lessons,
    title: '读一篇',
    after: (r) => READER_KIND_ZH[r.kind] || '读物',
    next: '下一篇',
    planned: S3_PLANNED_READERS,
    allRead: (n) => `${n} 篇读物都读完了`,
    onlineRead: '已上线的读物都读完了',
    reread: '；也可以重读学过的读物',
  },
}

/**
 * ④ 阅读 (docs/ROADMAP.md: S2 and S3 read every day), one story / reader a day:
 * - one finished today → done;
 * - else the first open one not read yet → today's reading (part of the day's core plan);
 * - else (none open: waiting for the next lesson, or everything read) → optional outside reading
 *   or slow English from #/links, done once outside 读 / 听 minutes are logged today.
 */
function readingStep(state, now, stage) {
  const cfg = STAGE_READING[stage]
  const progress = state.progress
  const readToday = cfg.list.find((r) => isToday(progress.readers?.[r.id]?.doneAt, now))
  if (readToday) {
    return {
      id: 'reader',
      title: cfg.title,
      detail: `今天读了${storyName(readToday)}。${afterStoryText(progress, stage)}`,
      to: `/reader/${readToday.id}`,
      done: true,
      minutes: 0,
    }
  }
  const open = nextReader(progress, stage)
  if (open) {
    const lesson = cfg.lessons.find((l) => l.id === open.afterLessonId)
    return {
      id: 'reader',
      title: cfg.title,
      detail: `${storyName(open)}${lesson ? `，第 ${lesson.order} 课之后的${cfg.after(open)}` : ''}`,
      to: `/reader/${open.id}`,
      done: false,
      minutes: READER_MINUTES,
    }
  }
  const ext = externalToday(state.log, now)
  const outside = Math.round(ext.read + ext.listen)
  const anyRead = cfg.list.some((r) => progress.readers?.[r.id]?.doneAt)
  const why = anyRead ? `${afterStoryText(progress, stage)}。` : ''
  return {
    id: 'reader',
    title: '阅读',
    detail: outside
      ? `今天在站外读和听了 ${outside} 分钟`
      : `${why}去站外资源找一篇分级读物或一段慢速英语，读完回来点「记录站外分钟」${anyRead ? cfg.reread : ''}`,
    to: '/links',
    done: outside > 0,
    minutes: outside ? 0 : OUTSIDE_READING_MINUTES,
    optional: true,
  }
}

/**
 * What comes after the stories / readers read so far: the next one is open (read it tomorrow), still
 * locked behind its lesson, or there is none left (everything read).
 */
function afterStoryText(progress, stage = 2) {
  const cfg = STAGE_READING[stage]
  if (nextReader(progress, stage)) return `${cfg.next}明天再读`
  const locked = cfg.list.find((r) => readerStatus(r.id, progress) === 'locked')
  const lockedAfter = locked && cfg.lessons.find((l) => l.id === locked.afterLessonId)
  if (lockedAfter) return `${cfg.next}学完第 ${lockedAfter.order} 课后开放`
  if (locked) return `${cfg.next}学完后面的课再开放`
  return cfg.list.length >= cfg.planned ? cfg.allRead(cfg.planned) : cfg.onlineRead
}

/**
 * 第 4 集「Sam's Menu」· Sam 的菜单 (S2 titles may end in ？ / ！, which reads badly before a ，).
 * S3 readers that aren't stories say what they are: 邮件「Dinner on Friday?」· 周五一起吃饭
 */
function storyName(story) {
  const zh = String(story.titleZh || '').replace(/[？?！!。]+$/, '')
  const kind = !story.episode && story.kind && story.kind !== 'story' ? READER_KIND_ZH[story.kind] || '' : ''
  return `${story.episode ? `第 ${story.episode} 集` : kind}「${story.titleEn}」${zh ? `· ${zh}` : ''}`
}

/** Was a day of any of these lessons finished today? (The gate waits until the next day, like S0.) */
function stageLessonDoneToday(list, state, now) {
  return list.some((lesson) => s1DayDoneToday(lesson, state, now))
}

/** Optional S1 读物 step: the first open reader not read yet, or the one read today. (S2–S3: readingStep.) */
function readerStep(progress, now) {
  const list = readersForStage(1)
  const title = '读物'
  const open = nextReader(progress, 1)
  if (open) {
    const lesson = s1Lessons.find((l) => l.id === open.afterLessonId)
    return {
      id: 'reader',
      title,
      detail: `「${open.titleEn}」${open.titleZh ? `· ${open.titleZh}` : ''}${lesson ? `，第 ${lesson.order} 课之后的短文` : ''}`,
      to: `/reader/${open.id}`,
      done: false,
      minutes: READER_MINUTES,
      optional: true,
    }
  }
  const readToday = list.find(
    (r) => readerStatus(r.id, progress) === 'done' && isToday(progress.readers?.[r.id]?.doneAt, now),
  )
  if (!readToday) return null
  return {
    id: 'reader',
    title,
    detail: `今天读了「${readToday.titleEn}」`,
    to: `/reader/${readToday.id}`,
    done: true,
    minutes: 0,
    optional: true,
  }
}

/** Is a writing task open? Its lesson is done (or it has no lesson and its stage is open). */
function writeTaskOpen(task, progress) {
  if (task.afterLessonId) return progress.lessons[task.afterLessonId]?.status === 'done'
  if (task.stage === 3) return s3Unlocked(progress)
  return task.stage === 2 ? s2Unlocked(progress) : task.stage === 1 ? s1Unlocked(progress) : false
}

/** A stage's writing tasks (write/tasks.json: diaries, S3 emails) in course order: by their afterLessonId lesson. */
export function stageWriteTasks(stage) {
  const orderOf = (t) => allLessonsById[t.afterLessonId]?.order ?? Number.MAX_SAFE_INTEGER
  return (writeTasks || []).filter((t) => t && t.stage === stage).sort((a, b) => orderOf(a) - orderOf(b))
}

/**
 * The first open writing task of the stage with nothing in the portfolio yet (`open`, with whether a
 * draft is waiting), and the task written today, if any. S3 looks at email tasks only.
 */
function stageWriting(state, now, stage) {
  const progress = state.progress
  const portfolio = Array.isArray(state.portfolio) ? state.portfolio : []
  const tasks = stageWriteTasks(stage).filter((t) => stage !== 3 || t.kind === 'email')
  const written = (taskId) => portfolio.some((e) => e && e.taskId === taskId)
  const open = tasks.find((t) => writeTaskOpen(t, progress) && !written(t.id)) || null
  const draft = open ? state.drafts?.[open.id] : null
  const hasDraft = Boolean(draft && String(draft.text || '').trim())
  const today = tasks.find((t) => portfolio.some((e) => e && e.taskId === t.id && isToday(e.createdAt, now))) || null
  return { open, hasDraft, today }
}

const wordRange = (task) => (task.minWords && task.maxWords ? `，${task.minWords}–${task.maxWords} 词` : '')

/**
 * Optional 写作 step: the first open writing task of the stage with nothing in the portfolio yet,
 * or the one written today.
 */
function writeStep(state, now, stage) {
  const { open, hasDraft, today } = stageWriting(state, now, stage)
  const title = stage === 3 ? '写邮件' : '写作'
  if (open) {
    return {
      id: 'write',
      title,
      detail: `「${open.titleZh}」${wordRange(open)}${hasDraft ? '。有一篇草稿还没写完' : ''}`,
      to: `/write/${open.id}`,
      done: false,
      minutes: WRITE_MINUTES,
      optional: true,
    }
  }
  if (!today) return null
  return {
    id: 'write',
    title,
    detail: `今天写了「${today.titleZh}」，已经存进作品集`,
    to: '/portfolio',
    done: true,
    minutes: 0,
    optional: true,
  }
}

/** settings.writingDays, cleaned: weekday numbers 0..6 (0 = Sunday); [3, 6] when missing or invalid. */
export function writingDays(settings) {
  const v = settings?.writingDays
  if (!Array.isArray(v)) return DEFAULT_WRITING_DAYS
  return [...new Set(v.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))]
}

/** Is `now` one of the learner's 写作块 days? */
export function isWritingDay(settings, now = new Date()) {
  return writingDays(settings).includes(now.getDay())
}

/**
 * S3 写作块 (docs/ROADMAP.md: S3 起每周 2 天，各 20 分钟): on settings.writingDays, an open email task
 * (or the one written today) is a main step in place of the reading and listening steps. Null on other
 * days, and when no email task is open: then the day runs as usual.
 */
function writingBlockStep(state, now) {
  if (!isWritingDay(state.settings, now)) return null
  const { open, hasDraft, today } = stageWriting(state, now, 3)
  if (today) {
    return {
      id: 'write',
      title: '写作块',
      detail: `今天写了「${today.titleZh}」，已经存进作品集。想听听别人的意见，可以在作品集里点「导出求反馈」`,
      to: '/portfolio',
      done: true,
      minutes: 0,
    }
  }
  if (!open) return null
  return {
    id: 'write',
    title: '写作块',
    detail: `今天是写作日，读和听换成写一封邮件：「${open.titleZh}」${wordRange(open)}${hasDraft ? '。有一篇草稿还没写完' : ''}`,
    to: `/write/${open.id}`,
    done: false,
    minutes: WRITE_BLOCK_MINUTES,
  }
}

const pct = (x) => `${Math.round((Number(x) || 0) * 100)}%`

/**
 * Optional unit quiz (README "M4a additions > Unit quizzes"): offered after the unit's last lesson
 * (`afterLessonId`) until it is passed; after a fail it waits `retestDays`. Quizzes block nothing.
 * The first unit (in order) that has something to show wins; a quiz passed today shows as done.
 */
function quizStep(progress, now) {
  let passedToday = null
  for (const quiz of quizzesForStage(3)) {
    const st = quizStatus(quiz.id, progress, now)
    if (!st || !st.ready) continue
    const title = `第 ${quiz.unit} 单元小测`
    const base = { id: 'quiz', title, to: `/test/${quiz.id}`, optional: true }
    if (st.passed) {
      if (!passedToday && isToday(st.passedAt, now)) {
        passedToday = {
          ...base,
          detail: `今天通过了小测，最好成绩 ${pct(st.best)}。地图上这个单元已经点亮`,
          done: true,
          minutes: 0,
        }
      }
      continue
    }
    const minutes = quiz.minutes || 10
    if (st.canRetestAt) {
      const when = formatShortDate(st.canRetestAt)
      const score = st.lastScore != null ? `得分 ${pct(st.lastScore)}` : ''
      if (isToday(st.lastAt, now)) {
        return {
          ...base,
          detail: `今天做了小测${score ? `，${score}` : ''}。${when} 起可以重测，错的词已经放进复习`,
          done: true,
          minutes: 0,
        }
      }
      return {
        ...base,
        detail: `${when} 起可以重测。这几天先做复习，看看错题本里的题`,
        done: false,
        blocked: true,
        reason: '等待重测',
        minutes: 0,
      }
    }
    if (st.attempts) {
      return {
        ...base,
        detail: `可以重测了${st.best != null ? `，之前最好 ${pct(st.best)}` : ''}。题目会重新抽，不和上次重复`,
        done: false,
        minutes,
      }
    }
    const parts = (quiz.sections || []).map((x) => x.titleZh).filter(Boolean)
    const lessonDone = progress.lessons?.[quiz.afterLessonId]?.doneAt
    return {
      ...base,
      detail:
        `第 ${quiz.unit} 单元的课学完了。约 ${minutes} 分钟${parts.length ? `：${parts.join('、')}` : ''}。不影响往下学` +
        (isToday(lessonDone, now) ? '，也可以明天复习以后再做' : ''),
      done: false,
      minutes,
    }
  }
  return passedToday
}

/**
 * 真人口语 (docs/ROADMAP.md: S3 起每周 1 次): an optional reminder to talk with a person or a voice tool
 * for 15 minutes and log it as outside 说 minutes (ExternalLog kind `speak`). Shown until speaking is
 * logged this week (Monday to Sunday); done on the day it was logged, gone for the rest of that week.
 */
function speakStep(state, now) {
  const today = externalToday(state.log, now).speak
  if (today > 0) {
    return {
      id: 'speak',
      title: '真人口语',
      detail: `今天用英语说了 ${Math.round(today)} 分钟，这周的口语练习完成了`,
      to: '/links',
      done: true,
      minutes: 0,
      optional: true,
    }
  }
  if (externalThisWeek(state.log, now).speak > 0) return null
  return {
    id: 'speak',
    title: '真人口语',
    detail: '每周一次：找语伴、老师，或用语音聊天工具，用英语聊 15 分钟。聊完在「站外学习」里选「说」，记下分钟数',
    to: '/links',
    done: false,
    minutes: SPEAK_MINUTES,
    optional: true,
    // Once a week, shown all week: its minutes are not added to every day's 今天还剩.
    weekly: true,
  }
}

/** Per-stage texts and lists for the lesson-day step. */
const STAGE_COURSE = {
  1: {
    lessons: s1Lessons,
    next: nextS1Lesson,
    gate: S1_GATE_ID,
    map: '/map#s1',
    allDone: s1AllDone,
    complete: () => s1Lessons.length >= S1_PLANNED_LESSONS,
  },
  2: {
    lessons: s2Lessons,
    next: nextS2Lesson,
    gate: S2_GATE_ID,
    map: '/map#s2',
    allDone: s2AllDone,
    complete: s2CourseComplete,
  },
  3: {
    lessons: s3Lessons,
    next: nextS3Lesson,
    gate: S3_GATE_ID,
    map: '/map#s3',
    allDone: s3AllDone,
    complete: s3CourseComplete,
  },
}

/** An S3 unit quiz can be taken now (its unit's last lesson done, not passed, no retest wait). */
function quizWaiting(progress, now) {
  return quizzesForStage(3).some((q) => Boolean(quizStatus(q.id, progress, now)?.offer))
}

/**
 * What of S3 is online, for "the next units are being made": "第 1 单元" / "第 1、2 单元", and a unit
 * whose later lessons are still missing as "第 2 单元的前 2 课" ("第 1 单元和第 2 单元的前 2 课").
 */
function unitsOnlineText() {
  const units = s3UnitsOnline()
  const full = units.filter((u) => s3UnitComplete(u))
  const parts = full.length ? [`第 ${full.join('、')} 单元`] : []
  for (const u of units.filter((x) => !s3UnitComplete(x))) parts.push(`第 ${u} 单元的前 ${s3UnitLessons(u).length} 课`)
  return parts.join('和')
}

/** "后面的单元" or, while an online unit still misses lessons, "后面的课". */
function s3ComingWhat() {
  return s3UnitsOnline().every((u) => s3UnitComplete(u)) ? '后面的单元' : '后面的课'
}

/** S1 / S2 / S3: the next day (A/B/C) of the stage's next lesson, or "done for today". */
function stageLessonStep(stage, state, now, throttled) {
  const cfg = STAGE_COURSE[stage]
  const list = cfg.lessons
  const label = `S${stage}`
  const progress = state.progress
  const next = cfg.next(progress)
  const day = next ? nextS1Day(next.id, progress) : null
  const allDone = cfg.allDone(progress)
  // Lessons of this stage still being made (S2: only while some are genuinely missing).
  const coming = !cfg.complete()
  const finished = list.map((lesson) => ({ lesson, day: s1DayDoneToday(lesson, state, now) })).find((x) => x.day)
  const step = {
    id: 'lesson',
    title: next && day ? `第 ${next.order} 课 · ${day} 日` : '新课',
    detail: '',
    to: next ? `/lesson/${next.id}` : cfg.map,
    done: false,
    minutes: 0,
  }
  if (finished) {
    step.done = true
    step.title = '今天已学完'
    const what = `第 ${finished.lesson.order} 课 · ${finished.day} 日「${finished.lesson.titleZh}」`
    if (next && day) step.detail = `今天学完了${what}。第 ${next.order} 课 · ${day} 日可以明天再学`
    else if (allDone && testsById[cfg.gate]) {
      // An earlier attempt may still hold the gate closed for a few days (retestDays).
      const retestAt = testStatus(cfg.gate, progress, now).canRetestAt
      step.detail = retestAt
        ? `今天学完了最后一课：${what}。${formatShortDate(retestAt)} 起可以重测 ${label} 关卡`
        : `今天学完了最后一课：${what}。明天可以参加 ${label} 关卡`
      step.to = `/test/${cfg.gate}`
    } else if (stage === 2 && !next && coming) {
      step.detail = `今天学完了${what}。S2 后面的课正在制作，这段时间每天做复习、读故事`
    } else if (stage === 3 && !next && coming) {
      step.detail = `今天学完了${what}。S3 ${s3ComingWhat()}正在制作，这段时间每天做复习、读一篇读物`
    } else step.detail = `今天学完了${what}`
  } else if (!next || !day) {
    step.done = true
    if (coming) {
      step.detail =
        stage === 3
          ? `S3 已上线的${unitsOnlineText()}都学完了，${s3ComingWhat()}正在制作。这段时间每天做复习，读一篇读物${
              quizWaiting(progress, now) ? '，也可以做单元小测' : ''
            }`
          : stage === 2
            ? `S2 已上线的 ${list.length} 课都学完了，后面的课正在制作。这段时间每天做复习，读一读故事`
            : `S1 已上线的 ${list.length} 课都学完了，后面的课正在制作`
    } else {
      step.detail =
        stage >= 2 && !testsById[cfg.gate] ? `${label} 的课都学完了，${label} 关卡正在制作` : `${label} 的课都学完了`
    }
  } else {
    step.minutes = S1_DAY_MINUTES
    step.detail = `${next.titleZh} · ${(DAY_DESC[stage] || S1_DAY_DESC)[day]}`
    if (throttled) {
      step.blocked = true
      step.reason = '复习积压，先清复习'
    }
  }
  return step
}

/** The step the "开始今天的学习" button should open: first open, not-done, not-blocked step. */
export function nextStep(steps) {
  return steps.find((s) => !s.done && !s.blocked && s.to) || null
}
