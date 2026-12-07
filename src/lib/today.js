// Builds the ordered daily plan shown on #/ (docs/ROADMAP.md, 每日学习流程):
// ① 复习 → ② 新课 → ③ 听辨, plus an optional 语块 step once a few lessons are done.
// The ② slot follows the learner through the course:
//   S0 phonics lessons → the S0 gate (test_s0) → S1 lessons, one day (A/B/C) at a time
//   → the S1 gate (test_s1) once all 24 lessons are done → S2 lessons (same A/B/C days)
//   → "the rest of S2 is being made" while fewer than 28 exist → the S2 gate (test_s2) once it exists.
// In S1 an optional 读物 step follows when a graded reader is open and not read yet; in S2 the same
// for the series stories, plus an optional 写作 step when a diary task is open and not written yet.
// Pure function of (state, now) so the home page can render it from useStore().
import { FACES, chunks, lessons, s1Lessons, s2Lessons, testsById, writeTasks } from '../content'

const S0_CHUNK_IDS = new Set(chunks.map((c) => c.id))
import { testStatus } from './gates'
import { nextS1Day, nextS1Lesson, nextS2Lesson, s1Unlocked, s2Unlocked } from './learning'
import { nextReader, readersForStage, readerStatus } from './readers'
import { dueCards, SECONDS_PER_REVIEW } from './srs'
import { todayKey } from './storage'

export const S0_GATE_ID = 'test_s0'
export const S1_GATE_ID = 'test_s1'
/** Planned S1 lessons (docs/ROADMAP.md). The S1 gate opens once all of them exist and are done. */
export const S1_PLANNED_LESSONS = 24
export const S2_GATE_ID = 'test_s2'
/** Planned S2 lessons (content/s2/SYLLABUS.md: 7 units × 4 lessons). */
export const S2_PLANNED_LESSONS = 28

const READER_MINUTES = 5
const WRITE_MINUTES = 15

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

/** Every planned S2 lesson exists as content and is done (the S2 gate can open). */
export function s2AllDone(progress) {
  return (
    s2Lessons.length >= S2_PLANNED_LESSONS && s2Lessons.every((l) => progress.lessons[l.id]?.status === 'done')
  )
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

/**
 * The stage the learner is in now: 0 (phonics), 1 (S1 open) or 2 (S2 open: the S1 gate passed or
 * soft-unlocked; lib/learning.s2Unlocked). Passing the S1 gate early also moves the learner on.
 */
export function currentStage(progress) {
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
 * in S2 the next S2 lesson, else the S2 gate (once it exists), else the S2 part of the map.
 */
export function courseTarget(progress) {
  if (!s1Unlocked(progress)) return '/phonics'
  if (s2Unlocked(progress)) {
    const next2 = nextS2Lesson(progress)
    if (next2) return `/lesson/${next2.id}`
    if (s2AllDone(progress) && testsById[S2_GATE_ID] && !gateCleared(S2_GATE_ID, progress)) return `/test/${S2_GATE_ID}`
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
    letters: items.letter.size,
    // 已学单词: S0 phonics words + S1/S2 lexicon words + reader words the learner chose to learn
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
  const inS2 = s2Unlocked(progress)
  if (inS2) {
    // S2 lesson days → the S2 gate once all 28 lessons are done and the gate exists
    // (not on the day the last one was finished) → "S3 is being made" once it is cleared.
    const s2Done = s2AllDone(progress) && testsById[S2_GATE_ID]
    if (s2Done && gateCleared(S2_GATE_ID, progress, now)) steps.push(laterStep(S2_GATE_ID, progress, now))
    else if (s2Done && !stageLessonDoneToday(s2Lessons, state, now)) steps.push(gateStep(S2_GATE_ID, progress, now))
    else steps.push(stageLessonStep(2, state, now, throttled))
    // Optional story and diary: open and not done yet; they never block the lesson.
    const reader = readerStep(progress, now, 2)
    if (reader) steps.push(reader)
    const write = writeStep(state, now, 2)
    if (write) steps.push(write)
  } else if (inS1) {
    // S1 lesson days → the S1 gate once every lesson is done (not on the day the last one was finished).
    // Passing (or soft-unlocking) the gate opens S2, handled above.
    const s1Done = s1AllDone(progress) && testsById[S1_GATE_ID]
    if (s1Done && !stageLessonDoneToday(s1Lessons, state, now)) steps.push(gateStep(S1_GATE_ID, progress, now))
    else steps.push(stageLessonStep(1, state, now, throttled))
    // Optional reader: one that is open (its lesson done) and not read yet; never blocks the lesson.
    const reader = readerStep(progress, now, 1)
    if (reader) steps.push(reader)
  } else if (phonicsAllDone(progress) && !phonicsDoneToday(progress, now)) steps.push(gateStep(S0_GATE_ID, progress, now))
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
    first: (m) => `${S2_PLANNED_LESSONS} 课都学完了。测词汇、三种时态、听力、阅读、口语和写作，约 ${m} 分钟`,
    soft: '也可以选择先往下走，同时继续复习薄弱的时态和不规则动词',
    takenToday: '错的词和不规则动词已经放进复习',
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

/** The stage after `testId` is not made yet: the gate is passed (or soft-unlocked), keep reviewing. */
function laterStep(testId, progress, now) {
  const st = testStatus(testId, progress, now)
  const stage = testId === S2_GATE_ID ? 'S2' : 'S1'
  const head = st.passed
    ? isToday(st.passedAt, now)
      ? `今天通过了 ${stage} 关卡。`
      : `${stage} 关卡已通过。`
    : `你选择了先往下走，${stage} 关卡随时可以再测。`
  return {
    id: 'lesson',
    title: 'S3 正在制作',
    detail: `${head}S3「计划、比较与办事」正在制作，这段时间每天做复习，重读学过的故事`,
    to: '/map#later',
    done: true,
    minutes: 0,
  }
}

/** Was a day of any of these lessons finished today? (The gate waits until the next day, like S0.) */
function stageLessonDoneToday(list, state, now) {
  return list.some((lesson) => s1DayDoneToday(lesson, state, now))
}

/** Optional 读物 (S1) / 故事 (S2) step: the first open reader of the stage not read yet, or the one read today. */
function readerStep(progress, now, stage) {
  const list = readersForStage(stage)
  const lessonsOfStage = stage === 2 ? s2Lessons : s1Lessons
  const title = stage === 2 ? '读故事' : '读物'
  const open = nextReader(progress, stage)
  if (open) {
    const lesson = lessonsOfStage.find((l) => l.id === open.afterLessonId)
    const head = stage === 2 && open.episode ? `第 ${open.episode} 集` : ''
    // S2 titles may end in ？ / ！, which reads badly before the ，that follows.
    const zh = stage === 2 ? String(open.titleZh || '').replace(/[？?！!。]+$/, '') : open.titleZh
    return {
      id: 'reader',
      title,
      detail: `${head}「${open.titleEn}」${zh ? `· ${zh}` : ''}${lesson ? `，第 ${lesson.order} 课之后的${stage === 2 ? '故事' : '短文'}` : ''}`,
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
  return task.stage === 2 ? s2Unlocked(progress) : task.stage === 1 ? s1Unlocked(progress) : false
}

/**
 * Optional 写作 step: the first open diary task of the stage with nothing in the portfolio yet,
 * or the one written today.
 */
function writeStep(state, now, stage) {
  const progress = state.progress
  const portfolio = Array.isArray(state.portfolio) ? state.portfolio : []
  const tasks = (writeTasks || []).filter((t) => t && t.stage === stage)
  const written = (taskId) => portfolio.some((e) => e && e.taskId === taskId)
  const open = tasks.find((t) => writeTaskOpen(t, progress) && !written(t.id))
  if (open) {
    const draft = state.drafts?.[open.id]
    const hasDraft = Boolean(draft && String(draft.text || '').trim())
    const range = open.minWords && open.maxWords ? `，${open.minWords}–${open.maxWords} 词` : ''
    return {
      id: 'write',
      title: '写作',
      detail: `「${open.titleZh}」${range}${hasDraft ? '。有一篇草稿还没写完' : ''}`,
      to: `/write/${open.id}`,
      done: false,
      minutes: WRITE_MINUTES,
      optional: true,
    }
  }
  const today = tasks.find((t) => portfolio.some((e) => e && e.taskId === t.id && isToday(e.createdAt, now)))
  if (!today) return null
  return {
    id: 'write',
    title: '写作',
    detail: `今天写了「${today.titleZh}」，已经存进作品集`,
    to: '/portfolio',
    done: true,
    minutes: 0,
    optional: true,
  }
}

/** Per-stage texts and lists for the lesson-day step. */
const STAGE_COURSE = {
  1: { lessons: s1Lessons, planned: S1_PLANNED_LESSONS, next: nextS1Lesson, gate: S1_GATE_ID, map: '/map#s1' },
  2: { lessons: s2Lessons, planned: S2_PLANNED_LESSONS, next: nextS2Lesson, gate: S2_GATE_ID, map: '/map#s2' },
}

/** S1 / S2: the next day (A/B/C) of the stage's next lesson, or "done for today". */
function stageLessonStep(stage, state, now, throttled) {
  const cfg = STAGE_COURSE[stage]
  const list = cfg.lessons
  const label = `S${stage}`
  const progress = state.progress
  const next = cfg.next(progress)
  const day = next ? nextS1Day(next.id, progress) : null
  const allDone = list.length >= cfg.planned && list.every((l) => progress.lessons[l.id]?.status === 'done')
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
      step.detail = `今天学完了最后一课：${what}。明天可以参加 ${label} 关卡`
      step.to = `/test/${cfg.gate}`
    } else if (stage === 2 && !next && list.length < cfg.planned) {
      step.detail = `今天学完了${what}。S2 后面的课正在制作，这段时间每天做复习、读故事`
    } else step.detail = `今天学完了${what}`
  } else if (!next || !day) {
    step.done = true
    if (list.length < cfg.planned) {
      step.detail =
        stage === 2
          ? `S2 已上线的 ${list.length} 课都学完了，后面的课正在制作。这段时间每天做复习，读一读故事`
          : `S1 已上线的 ${list.length} 课都学完了，后面的课正在制作`
    } else {
      step.detail = stage === 2 && !testsById[cfg.gate] ? 'S2 的课都学完了，S2 关卡正在制作' : `${label} 的课都学完了`
    }
  } else {
    step.minutes = S1_DAY_MINUTES
    step.detail = `${next.titleZh} · ${(stage === 2 ? S2_DAY_DESC : S1_DAY_DESC)[day]}`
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
