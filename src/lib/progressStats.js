// Numbers for the progress page #/progress (content/README.md "M4a additions > Progress page",
// docs/ROADMAP.md #/progress and 时长如实写明). Everything is computed from local learner state:
// pure functions of (state, now) with no writes and no network, so the page can render them from
// useStore() and node scripts can test them with synthetic states.
import { lessons as phonicsLessons, lexById, s1Lessons, s2Lessons, s3Lessons, testsById } from '../content'
import { externalOfDay } from './externalLog'
import { s1Unlocked, s2Unlocked, s3Unlocked } from './learning'
import { todayKey } from './storage'

const DAY_MS = 24 * 60 * 60 * 1000

/* ------------------------------------------------------------------ the route plan */

/** Standard pace (docs/ROADMAP.md): 45 minutes a day, 6 days a week. */
export const STANDARD_DAY_MINUTES = 45
export const STANDARD_WEEK_MINUTES = STANDARD_DAY_MINUTES * 6

/**
 * The six stages as planned in docs/ROADMAP.md:
 *   weeks     预计时长 (the middle of a range: S1 12–13 → 12.5)
 *   lessons   planned standard lessons (S0: the 12 phonics lessons the site has; S4/S5: from the ROADMAP)
 *   words     cumulative word reference at the end of the stage (README "Progress page"; the
 *             词汇预算表 sums: 120, +336, +456, +550, +700, +790), chunks not included
 *   cefr      CEFR label of that reference line (null where the ROADMAP names none)
 */
export const STAGE_PLAN = [
  { stage: 0, nameZh: '发音地基与开口第一句', level: 'Pre-A1', weeks: 6, lessons: 12, words: 120, cefr: null },
  { stage: 1, nameZh: '我和我的身边', level: 'A1.1', weeks: 12.5, lessons: 24, words: 450, cefr: null },
  { stage: 2, nameZh: '日常生活与讲过去', level: 'A1.2', weeks: 14.5, lessons: 28, words: 900, cefr: 'A1' },
  { stage: 3, nameZh: '计划、比较与办事', level: 'A2.1', weeks: 16.5, lessons: 30, words: 1450, cefr: 'A2.1' },
  { stage: 4, nameZh: '经历与连贯表达', level: 'A2.2', weeks: 16.5, lessons: 30, words: 2150, cefr: 'A2' },
  { stage: 5, nameZh: '独立使用者', level: 'B1', weeks: 21, lessons: 36, words: 3000, cefr: 'B1' },
]

/** Planned minutes of one stage at the standard pace. */
export function stagePlanMinutes(stage) {
  const plan = STAGE_PLAN[stage]
  return plan ? plan.weeks * STANDARD_WEEK_MINUTES : 0
}

/* ------------------------------------------------------------------ helpers */

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

function num(v) {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0
}

/** Local midnight of a date. */
function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function addDays(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n)
}

/** Whole calendar days from a to b (local dates; DST-safe). */
function daysBetween(a, b) {
  return Math.round((startOfDay(b) - startOfDay(a)) / DAY_MS)
}

/** 'YYYY-MM-DD' → local Date, or null. */
function parseKey(key) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? null : d
}

/** A day with any recorded learning (StudyCalendar counts any entry; here it must hold some activity). */
function isStudyDay(rec) {
  return isPlainObject(rec) && (num(rec.minutes) > 0 || num(rec.reviews) > 0 || num(rec.newItems) > 0)
}

/* ------------------------------------------------------------------ stage */

/**
 * The stage the learner is in: 0 (phonics) … 3 (S3 open: the S2 gate passed or soft-unlocked).
 * Same rule as today.currentStage, extended to S3 (lib/learning.s3Unlocked).
 */
export function learnerStage(progress) {
  if (s3Unlocked(progress)) return 3
  if (s2Unlocked(progress)) return 2
  if (s1Unlocked(progress)) return 1
  return 0
}

const STAGE_LESSONS = { 0: phonicsLessons, 1: s1Lessons, 2: s2Lessons, 3: s3Lessons }

/**
 * Lessons of a stage done, and the share of the stage's planned lessons that is (0..1).
 * Counted against the planned number (not the lessons that exist yet), so a stage whose later
 * units are still being made is not shown as finished.
 */
export function stageLessonProgress(stage, progress) {
  const planned = STAGE_PLAN[stage]?.lessons || 0
  const list = STAGE_LESSONS[stage] || []
  const lessonRecs = isPlainObject(progress?.lessons) ? progress.lessons : {}
  const done = list.filter((l) => lessonRecs[l.id]?.status === 'done').length
  return { done, planned, share: planned ? Math.min(1, done / planned) : 0 }
}

/** Each stage's gate (passing it, or soft-unlocking it, closes the stage). */
const STAGE_GATE = { 0: 'test_s0', 1: 'test_s1', 2: 'test_s2', 3: 'test_s3' }

/**
 * Is the learner's stage finished? Every planned lesson of it exists and is done, and its gate exists
 * and is passed or soft-unlocked. For S0–S2 that also opens the next stage (learnerStage moves on), so
 * in practice this is true only for the last stage the site has: S3 done while S4 is being made.
 */
export function stageFinished(stage, progress) {
  const planned = STAGE_PLAN[stage]?.lessons || 0
  const list = STAGE_LESSONS[stage] || []
  const lessonRecs = isPlainObject(progress?.lessons) ? progress.lessons : {}
  if (!planned || list.length < planned || !list.every((l) => lessonRecs[l.id]?.status === 'done')) return false
  const gateId = STAGE_GATE[stage]
  const rec = progress?.tests?.[gateId]
  return Boolean(gateId && testsById[gateId] && (rec?.passedAt || rec?.softUnlocked))
}

/* ------------------------------------------------------------------ 1. words learnt */

const WORD_KIND_BY_PREFIX = { w_: 'phonics', sw_: 'sight', lx_: 'lex', iv_: 'irr', rw_: 'rw' }

/**
 * Distinct items with at least one SRS card (retired cards included), README "Progress page":
 *   words  = w_ sw_ lx_ iv_ rw_ items; byKind splits them (lex = lesson words, phrase = lesson
 *            phrases, `type: "phrase"` in the S3 lexicon, still counted as words like the ROADMAP budget)
 *   chunks = ch_ items (S0 survival chunks and lesson chunks)
 * A reader word and the lesson word it twins with never both hold cards (lib/srs.enroll moves them),
 * so nothing is counted twice.
 */
export function wordsLearnt(srs) {
  const seen = new Set()
  const byKind = { phonics: 0, sight: 0, lex: 0, phrase: 0, irr: 0, rw: 0 }
  let chunks = 0
  for (const key of Object.keys(isPlainObject(srs) ? srs : {})) {
    const cut = key.lastIndexOf(':')
    if (cut <= 0) continue
    const itemId = key.slice(0, cut)
    if (seen.has(itemId)) continue
    seen.add(itemId)
    if (itemId.startsWith('ch_')) {
      chunks += 1
      continue
    }
    const prefix = itemId.slice(0, itemId.indexOf('_') + 1)
    let kind = WORD_KIND_BY_PREFIX[prefix]
    if (!kind) continue
    if (kind === 'lex' && lexById[itemId]?.type === 'phrase') kind = 'phrase'
    byKind[kind] += 1
  }
  const words = Object.values(byKind).reduce((a, b) => a + b, 0)
  return { words, chunks, byKind }
}

/**
 * The reference lines to draw against the learner's word count:
 *   current    the reference of the learner's stage (where the stage should end)
 *   refs       references up to `scaleMax` (S0 … the stage after the current one, more if the
 *              learner is already past them)
 *   scaleMax   the end of the chart's scale
 *   passed     the highest reference the count has reached (or null)
 */
export function wordReference(stage, words) {
  const current = STAGE_PLAN[stage] || STAGE_PLAN[0]
  const nextIdx = Math.min(STAGE_PLAN.length - 1, current.stage + 1)
  let scaleMax = STAGE_PLAN[nextIdx].words
  if (words > scaleMax) {
    const above = STAGE_PLAN.find((p) => p.words >= words)
    scaleMax = above ? above.words : Math.ceil(words / 100) * 100
  }
  const refs = STAGE_PLAN.filter((p) => p.words <= scaleMax).map((p) => ({
    stage: p.stage,
    words: p.words,
    cefr: p.cefr,
  }))
  const reached = STAGE_PLAN.filter((p) => words >= p.words)
  return {
    current: { stage: current.stage, words: current.words, cefr: current.cefr, level: current.level },
    refs,
    scaleMax,
    passed: reached.length ? reached[reached.length - 1].stage : null,
  }
}

/* ------------------------------------------------------------------ 2. skills */

/** Radar axes, in drawing order (clockwise from the top). */
export const SKILL_AXES = [
  { id: 'vocab', zh: '词汇' },
  { id: 'grammar', zh: '语法' },
  { id: 'listening', zh: '听力' },
  { id: 'reading', zh: '阅读' },
  { id: 'writing', zh: '写作' },
  { id: 'speaking', zh: '口语' },
]

/**
 * Test section `skill` → radar axis.
 *   vocab, chunk-meaning (S0: hear a chunk, pick its meaning)     → 词汇
 *   grammar, irregular (past forms are grammar, ROADMAP S2 gate)  → 语法
 *   listening, dialogue, pairs, letter-sound (S0: telling sounds
 *     apart by ear is the first listening skill)                  → 听力
 *   reading                                                       → 阅读
 *   writing, email (the S3 gate's email, M4b)                     → 写作
 *   speaking, appropriate                                         → 口语
 * `appropriate` (pick the polite / natural reply in a situation) is pragmatics: choosing what to *say*
 * to a person, the skill the role-play and 真人口语 train. It is not grammar (all three options are
 * usually grammatical) nor listening (the prompt may be silent), so it belongs with 口语.
 * `phonics` (S0 spelling / decoding single words) is left out on purpose: it is not reading
 * comprehension, and putting it on 阅读 would show a reading score before any text was read.
 */
export const SKILL_AXIS_OF = {
  vocab: 'vocab',
  'chunk-meaning': 'vocab',
  grammar: 'grammar',
  irregular: 'grammar',
  listening: 'listening',
  dialogue: 'listening',
  pairs: 'listening',
  'letter-sound': 'listening',
  reading: 'reading',
  writing: 'writing',
  email: 'writing',
  speaking: 'speaking',
  appropriate: 'speaking',
}

/** Review mistakes are recorded by #/review with these tags and no lessonId (pages/Review.jsx). */
const REVIEW_MISTAKE_TAGS = new Set(['review', 'past', 'vocab'])
/** Reviews needed in the window before the 记住率 says anything. */
export const MIN_REVIEWS_FOR_ACCURACY = 30
const ACCURACY_DAYS = 28
const MISTAKES_CAP = 500

/**
 * Share of review cards remembered over the last 28 days: 1 − (cards graded 忘了 / reviews).
 * Reviews come from log[day].reviews (one per graded card, lib/srs.grade), misses from the review
 * mistakes (one per card answered wrong). The mistakes list keeps the latest 500 only: when it is
 * full and its oldest entry is inside the window, the window starts there so no misses are lost.
 * Returns { value, reviews, days } or null with fewer than MIN_REVIEWS_FOR_ACCURACY reviews.
 */
export function reviewAccuracy(state, now = new Date()) {
  const log = isPlainObject(state?.log) ? state.log : {}
  const mistakes = Array.isArray(state?.mistakes) ? state.mistakes : []
  let start = addDays(startOfDay(now), -(ACCURACY_DAYS - 1))
  if (mistakes.length >= MISTAKES_CAP) {
    const oldest = Math.min(...mistakes.map((m) => (Number.isFinite(m?.ts) ? m.ts : Infinity)))
    if (Number.isFinite(oldest)) {
      const oldestDay = addDays(startOfDay(new Date(oldest)), 1) // that day may have lost earlier misses
      if (oldestDay > start) start = oldestDay
    }
  }
  const days = daysBetween(start, now) + 1
  if (days < 1) return null
  let reviews = 0
  for (let i = 0; i < days; i += 1) reviews += num(log[todayKey(addDays(start, i))]?.reviews)
  if (reviews < MIN_REVIEWS_FOR_ACCURACY) return null
  const from = start.getTime()
  const to = now.getTime()
  const misses = mistakes.filter(
    (m) => isPlainObject(m) && !m.lessonId && REVIEW_MISTAKE_TAGS.has(m.tag) && m.ts >= from && m.ts <= to,
  ).length
  return { value: Math.max(0, Math.min(1, 1 - misses / reviews)), reviews, days }
}

/** When the last attempt of a test was made (ms), or 0. */
function lastAttemptAt(rec) {
  const t = new Date(rec?.lastAt || (Array.isArray(rec?.history) && rec.history.at(-1)?.at) || 0).getTime()
  return Number.isFinite(t) ? t : 0
}

/**
 * Skill scores for the radar, one entry per SKILL_AXES axis:
 *   { id, zh, value: 0..1 | null, test: { id, titleZh, at } | null, review: reviewAccuracy | null }
 * An axis takes the section scores (progress.tests[id].subs, the latest attempt) of the most recent
 * gate or unit quiz that scored a section of that skill; several sections of one test on the same
 * axis (S2: grammar-tense + irregular + grammar) are averaged weighted by their question counts.
 * 词汇 also uses the recent review 记住率: the mean of the test score and the review accuracy when
 * both exist, either one alone otherwise. No data → value null (drawn empty, 还没有数据).
 */
export function skillScores(state, now = new Date()) {
  const tests = isPlainObject(state?.progress?.tests) ? state.progress.tests : {}
  const best = {} // axis → { at, value, testId }
  for (const [testId, rec] of Object.entries(tests)) {
    const test = testsById[testId]
    if (!test || !isPlainObject(rec) || !isPlainObject(rec.subs)) continue
    const at = lastAttemptAt(rec)
    const acc = {} // axis → { sum, weight }
    for (const section of test.sections || []) {
      const axis = SKILL_AXIS_OF[section.skill]
      const score = rec.subs[section.id]
      if (!axis || typeof score !== 'number' || !Number.isFinite(score)) continue
      const w = num(section.count) || 1
      acc[axis] = acc[axis] || { sum: 0, weight: 0 }
      acc[axis].sum += Math.max(0, Math.min(1, score)) * w
      acc[axis].weight += w
    }
    for (const [axis, { sum, weight }] of Object.entries(acc)) {
      if (!best[axis] || at > best[axis].at) best[axis] = { at, value: sum / weight, testId }
    }
  }
  const review = reviewAccuracy(state, now)
  return SKILL_AXES.map((axis) => {
    const fromTest = best[axis.id] || null
    const test = fromTest
      ? {
          id: fromTest.testId,
          titleZh: testsById[fromTest.testId]?.titleZh || fromTest.testId,
          at: fromTest.at ? new Date(fromTest.at).toISOString() : null,
          value: fromTest.value,
        }
      : null
    let value = test ? test.value : null
    const rev = axis.id === 'vocab' ? review : null
    if (rev) value = value == null ? rev.value : (value + rev.value) / 2
    return { id: axis.id, zh: axis.zh, value, test, review: rev }
  })
}

/* ------------------------------------------------------------------ 3. weekly minutes */

/**
 * Minutes per calendar week (Monday to Sunday) for the last `weeks` weeks, oldest first, the
 * current week last (up to today):
 *   { start: 'YYYY-MM-DD' (Monday), onsite, external, total, current }
 * external = log[day].external (listen + read + speak); on-site = minutes − external (never below 0).
 */
export function weeklyMinutes(log, now = new Date(), weeks = 12) {
  const days = isPlainObject(log) ? log : {}
  const today = startOfDay(now)
  const monday = addDays(today, -((today.getDay() + 6) % 7))
  const out = []
  for (let w = weeks - 1; w >= 0; w -= 1) {
    const start = addDays(monday, -7 * w)
    let onsite = 0
    let external = 0
    for (let i = 0; i < 7; i += 1) {
      const d = addDays(start, i)
      if (d > today) break
      const rec = days[todayKey(d)]
      if (!isPlainObject(rec)) continue
      const ext = externalOfDay(rec).total
      external += ext
      onsite += Math.max(0, num(rec.minutes) - ext)
    }
    out.push({ start: todayKey(start), onsite, external, total: onsite + external, current: w === 0 })
  }
  return out
}

/* ------------------------------------------------------------------ 4. estimated finish */

/** Study days needed in the window before an estimate is made (README). */
export const MIN_STUDY_DAYS = 7
export const PACE_WINDOW_DAYS = 28

/**
 * The learner's pace: average minutes per calendar day over the last 28 days (today included).
 * A learner who started less than 28 days ago is averaged over the days since the first logged day,
 * so a new learner's pace is not diluted by days before they began. Rest days count as 0 minutes
 * (the plan, too, has a day off a week). All logged minutes count, outside ones included: they are
 * part of log[day].minutes and the ROADMAP plan's 45-minute day includes outside reading / listening.
 */
export function recentPace(log, now = new Date()) {
  const days = isPlainObject(log) ? log : {}
  const today = startOfDay(now)
  let windowStart = addDays(today, -(PACE_WINDOW_DAYS - 1))
  const firstDay = Object.keys(days)
    .filter((k) => isStudyDay(days[k]))
    .map(parseKey)
    .filter((d) => d && d <= today)
    .sort((a, b) => a - b)[0]
  if (firstDay && firstDay > windowStart) windowStart = firstDay
  const windowDays = daysBetween(windowStart, today) + 1
  let minutes = 0
  let studyDays = 0
  for (let i = 0; i < windowDays; i += 1) {
    const rec = days[todayKey(addDays(windowStart, i))]
    if (!isStudyDay(rec)) continue
    studyDays += 1
    minutes += num(rec.minutes)
  }
  return { minutes, studyDays, windowDays, perDay: windowDays ? minutes / windowDays : 0 }
}

/**
 * Planned minutes left to the end of S5 (B1) at the standard pace: the stages after the current one
 * in full, plus the current stage prorated by its planned lessons done. Gates, remediation and days
 * off are not in the plan (ROADMAP: 加上关卡、补救和缺勤缓冲 the route takes 20–24 months).
 */
export function remainingPlanMinutes(progress) {
  const stage = learnerStage(progress)
  const { share } = stageLessonProgress(stage, progress)
  let minutes = (1 - share) * stagePlanMinutes(stage)
  for (let s = stage + 1; s < STAGE_PLAN.length; s += 1) minutes += stagePlanMinutes(s)
  return { stage, stageShare: share, minutes }
}

/** "2028 年 5 月" */
export function formatMonth(date) {
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`
}

/**
 * Estimated date of finishing the route (end of S5, B1) = remaining planned minutes ÷ the learner's
 * average minutes per day over the last 28 days (README "Progress page").
 * Returns
 *   { ok: true, date, month, days, perDay, studyDays, windowDays, remainingMinutes, stage,
 *     standardDate, standardMonth }   (standard* = the same plan at 45 min × 6 days a week)
 *   { ok: false, reason: 'few-days', studyDays, needed, remainingMinutes, stage, standardDate, standardMonth }
 *     fewer than 7 study days in the window: no estimate from the learner's own pace yet
 *   { ok: false, reason: 'done', … } nothing left in the plan
 */
export function estimateFinish(state, now = new Date()) {
  const progress = state?.progress || {}
  const rest = remainingPlanMinutes(progress)
  const pace = recentPace(state?.log, now)
  const standardPerDay = STANDARD_WEEK_MINUTES / 7
  const standardDate = addDays(startOfDay(now), Math.ceil(rest.minutes / standardPerDay))
  const base = {
    remainingMinutes: rest.minutes,
    stage: rest.stage,
    stageShare: rest.stageShare,
    studyDays: pace.studyDays,
    windowDays: pace.windowDays,
    perDay: pace.perDay,
    standardDate,
    standardMonth: formatMonth(standardDate),
  }
  if (rest.minutes <= 0) return { ok: false, reason: 'done', ...base }
  if (pace.studyDays < MIN_STUDY_DAYS || pace.perDay <= 0) {
    return { ok: false, reason: 'few-days', needed: MIN_STUDY_DAYS, ...base }
  }
  const days = Math.ceil(rest.minutes / pace.perDay)
  const date = addDays(startOfDay(now), days)
  return { ok: true, date, month: formatMonth(date), days, ...base }
}

/* ------------------------------------------------------------------ everything for the page */

/**
 * stageDone: the learner's stage is finished (stageFinished: S3 done while S4 is being made); then
 * nextPlan is the stage after it and the word reference is that stage's line (where the learner heads).
 */
export function progressSummary(state, now = new Date()) {
  const progress = state?.progress || {}
  const stage = learnerStage(progress)
  const words = wordsLearnt(state?.srs)
  const stageDone = stageFinished(stage, progress) && stage + 1 < STAGE_PLAN.length
  return {
    stage,
    stagePlan: STAGE_PLAN[stage],
    stageDone,
    nextPlan: stageDone ? STAGE_PLAN[stage + 1] : null,
    stageLessons: stageLessonProgress(stage, progress),
    words,
    reference: wordReference(stageDone ? stage + 1 : stage, words.words),
    skills: skillScores(state, now),
    weeks: weeklyMinutes(state?.log, now, 12),
    finish: estimateFinish(state, now),
  }
}
