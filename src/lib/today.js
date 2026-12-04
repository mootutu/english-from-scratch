// Builds the ordered daily plan shown on #/ (docs/ROADMAP.md, 每日学习流程):
// ① 复习 → ② 新课 → ③ 听辨, plus an optional 语块 step once a few lessons are done.
// Pure function of (state, now) so the home page can render it from useStore().
import { lessons } from '../content'
import { dueCards, SECONDS_PER_REVIEW } from './srs'
import { todayKey } from './storage'

const LESSON_MINUTES = 15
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

/** Counts used by the home page stats row and the stage map. */
export function learningStats(state, now = new Date()) {
  const lessonsDone = lessons.filter((l) => state.progress.lessons[l.id]?.status === 'done').length
  const items = { letter: new Set(), word: new Set(), pair: new Set(), chunk: new Set() }
  for (const [key, entry] of Object.entries(state.srs)) {
    items[entry.kind]?.add(itemIdOf(key))
  }
  const today = state.log[todayKey(now)]
  return {
    lessonsDone,
    lessonsTotal: lessons.length,
    letters: items.letter.size,
    words: items.word.size,
    pairs: items.pair.size,
    chunks: items.chunk.size,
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
 * @returns {Array<{id: string, title: string, detail: string, to: string|null, done: boolean,
 *   minutes: number, blocked?: boolean, reason?: string, optional?: boolean}>}
 */
export function buildTodayPlan(state, now = new Date()) {
  const steps = []
  const progress = state.progress
  const today = state.log[todayKey(now)] || { minutes: 0, reviews: 0, newItems: 0 }

  // ① Review
  const due = dueCards(now, state.srs)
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

  // ② New lesson (throttled when the review backlog is large)
  const next = lessons.find((l) => progress.lessons[l.id]?.status !== 'done') || null
  const doneToday = lessons.find(
    (l) => progress.lessons[l.id]?.status === 'done' && isToday(progress.lessons[l.id].doneAt, now),
  )
  const throttled = reviewMinutes > (state.settings.dailyGoalMin || 45) * 0.5
  const lessonStep = {
    id: 'lesson',
    title: '新课',
    detail: '',
    to: next ? `/phonics/${next.id}` : null,
    done: Boolean(doneToday),
    minutes: next && !doneToday ? LESSON_MINUTES : 0,
  }
  if (doneToday) {
    lessonStep.detail = next
      ? `今天学完了「${doneToday.titleZh}」。下一课「${next.titleZh}」可以明天再学`
      : `今天学完了「${doneToday.titleZh}」`
  } else if (!next) {
    lessonStep.detail = 'S0 的拼读课都学完了'
    lessonStep.done = true
  } else {
    lessonStep.detail = `第 ${next.order} 课 · ${next.titleZh}`
    if (throttled) {
      lessonStep.blocked = true
      lessonStep.reason = '复习积压，先清复习'
    }
  }
  steps.push(lessonStep)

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
  })

  // Optional: survival chunks once a few lessons are done
  const lessonsDone = lessons.filter((l) => progress.lessons[l.id]?.status === 'done').length
  if (lessonsDone >= CHUNKS_AFTER_LESSONS) {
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

/** The step the "开始今天的学习" button should open: first open, not-done, not-blocked step. */
export function nextStep(steps) {
  return steps.find((s) => !s.done && !s.blocked && s.to) || null
}
