// Builds the ordered daily plan shown on #/ (docs/ROADMAP.md, 每日学习流程):
// ① 复习 → ② 新课 → ③ 听辨, plus an optional 语块 step once a few lessons are done.
// The ② slot follows the learner through the course:
//   S0 phonics lessons → the S0 gate (test_s0) → S1 lessons, one day (A/B/C) at a time.
// Pure function of (state, now) so the home page can render it from useStore().
import { FACES, chunks, lessons, s1Lessons, testsById } from '../content'

const S0_CHUNK_IDS = new Set(chunks.map((c) => c.id))
import { testStatus } from './gates'
import { nextS1Day, nextS1Lesson, s1Unlocked } from './learning'
import { dueCards, SECONDS_PER_REVIEW } from './srs'
import { todayKey } from './storage'

export const S0_GATE_ID = 'test_s0'
/** Planned S1 lessons (docs/ROADMAP.md); only the pilot ones exist as content so far. */
export const S1_PLANNED_LESSONS = 24

const LESSON_MINUTES = 15
const S1_DAY_MINUTES = 20
const S1_DAY_DESC = {
  A: '听对话，学前 8 个新项',
  B: '学后 8 个新项，做语法卡和练习',
  C: '巩固练习、听写、读物和本课输出',
}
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

/**
 * Where the "课程" tab / button should go right now:
 * phonics while S1 is locked, else the next S1 lesson, else the S1 part of the map.
 */
export function courseTarget(progress) {
  if (!s1Unlocked(progress)) return '/phonics'
  const next = nextS1Lesson(progress)
  return next ? `/lesson/${next.id}` : '/map#s1'
}

/**
 * Was a day of this S1 lesson finished today? Returns 'A' | 'B' | 'C' or null.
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
      const kind = itemId.startsWith('ch_') ? 'chunk' : itemId.startsWith('lx_') ? 'lex' : itemId.startsWith('sw_') ? 'sight' : null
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
  const items = { letter: new Set(), word: new Set(), pair: new Set(), chunk: new Set(), sight: new Set(), lex: new Set() }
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
    letters: items.letter.size,
    // 已学单词: S0 phonics words + S1 lexicon words
    words: items.word.size + items.lex.size,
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
 *   minutes: number, blocked?: boolean, reason?: string, optional?: boolean}>}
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
  if (inS1) steps.push(s1LessonStep(state, now, throttled))
  else if (phonicsAllDone(progress) && !phonicsDoneToday(progress, now)) steps.push(gateStep(progress, now))
  else steps.push(phonicsStep(progress, now, throttled))

  // ③ Minimal pairs: done only after a real /pairs session today (Pairs logs pairsRounds when
  // a round of enough questions ends). Single answers, e.g. a pair card in review, don't count.
  const pairsToday = (today.pairsRounds || 0) > 0
  steps.push({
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
      step.detail = `今天学完了最后一课「${doneToday.titleZh}」。明天可以参加 S0 关卡`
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

/** All phonics done, S1 still locked: take (or wait to retake) the S0 gate. */
function gateStep(progress, now) {
  const test = testsById[S0_GATE_ID]
  const st = testStatus(S0_GATE_ID, progress, now)
  const step = {
    id: 'gate',
    title: 'S0 关卡',
    detail: '',
    to: `/test/${S0_GATE_ID}`,
    done: false,
    minutes: test?.minutes || 15,
  }
  const takenToday = isToday(st.lastAt, now)
  if (!st.attempts) {
    step.detail = `12 课拼读都学完了。测字母音、拼读、对立词和问候语，约 ${step.minutes} 分钟`
  } else if (st.canSoftUnlock) {
    step.detail = st.canRetestAt
      ? `${formatShortDate(st.canRetestAt)} 起可以重测；也可以选择先进入 S1，同时继续复习薄弱的音`
      : '可以再测一次，也可以选择先进入 S1，同时继续复习薄弱的音'
  } else if (st.canRetestAt) {
    const when = formatShortDate(st.canRetestAt)
    step.minutes = 0
    if (takenToday) {
      step.done = true
      step.detail = `今天参加了关卡，${when} 起可以重测。错得多的词已经放进复习`
    } else {
      step.blocked = true
      step.reason = '等待重测'
      step.detail = `${when} 起可以重测。这几天先做复习和听辨，把错得多的音练熟`
    }
  } else {
    step.detail = '可以重测了。题目会重新抽，不和上次重复'
  }
  return step
}

/** S1: the next day (A/B/C) of the next S1 lesson, or "done for today". */
function s1LessonStep(state, now, throttled) {
  const progress = state.progress
  const next = nextS1Lesson(progress)
  const day = next ? nextS1Day(next.id, progress) : null
  const finished = s1Lessons
    .map((lesson) => ({ lesson, day: s1DayDoneToday(lesson, state, now) }))
    .find((x) => x.day)
  const step = {
    id: 'lesson',
    title: next && day ? `第 ${next.order} 课 · ${day} 日` : '新课',
    detail: '',
    to: next ? `/lesson/${next.id}` : '/map#s1',
    done: false,
    minutes: 0,
  }
  if (finished) {
    step.done = true
    step.title = '今天已学完'
    const what = `第 ${finished.lesson.order} 课 · ${finished.day} 日「${finished.lesson.titleZh}」`
    step.detail =
      next && day
        ? `今天学完了${what}。第 ${next.order} 课 · ${day} 日可以明天再学`
        : `今天学完了${what}`
  } else if (!next || !day) {
    step.done = true
    step.detail =
      s1Lessons.length < S1_PLANNED_LESSONS
        ? `S1 已上线的 ${s1Lessons.length} 课都学完了，后面的课正在制作`
        : 'S1 的课都学完了'
  } else {
    step.minutes = S1_DAY_MINUTES
    step.detail = `${next.titleZh} · ${S1_DAY_DESC[day]}`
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
