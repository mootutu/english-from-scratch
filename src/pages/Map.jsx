// #/map 学习地图: stage → unit → lesson (and S1 readers / S2 stories and diary tasks / S3 readers, email
// tasks, role-plays and unit quizzes), with lock / in-progress / done states, stars and the gate cards.
// S3 units that are not written yet are shown as being made (README "M4a additions > Today and Map in S3");
// after the S3 gate (M4b) the later-stages part says S4 is being made.
import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PageHero from '../components/PageHero'
import StudyCalendar from '../components/StudyCalendar'
import { IconAbc, IconArrow, IconCards, IconChat, IconEar, IconSpeaker } from '../components/Icons'
import { IconFolder, IconLink, IconMistakes, IconPen, IconVerb } from '../components/lesson/toolIcons'
import {
  allLessonsById,
  chunks,
  irregularVerbs,
  letters,
  lessons,
  links,
  pairs,
  s1Lessons,
  s2Lessons,
  s2LessonsById,
  s2Stories,
  s3Lessons,
  sightWords,
  testsById,
  writeTasks,
} from '../content'
import { offeredQuizzes, quizStatus, quizzesForStage, testStatus } from '../lib/gates'
import {
  isLessonUnlocked,
  isS1LessonUnlocked,
  isS2LessonUnlocked,
  isS3LessonUnlocked,
  nextLesson,
  nextS1Lesson,
  nextS2Lesson,
  nextS3Lesson,
  S3_UNITS,
  s1Unlocked,
  s2CourseComplete,
  s2Unlocked,
  s3CourseComplete,
  s3Finished,
  s3HasLessons,
  s3UnitComplete,
  s3UnitsOnline,
  s3Unlocked,
  s3WaitingForUnits,
  S3_LESSONS_PER_UNIT,
} from '../lib/learning'
import { focusQuietly, scrollBehavior } from '../lib/motion'
import { READER_KIND_ZH, readerStage, readersForUnit, readerStatus } from '../lib/readers'
import { hasRoleplay, isRoleplayUnlocked, roleplayStatus } from '../lib/roleplay'
import { useStore } from '../lib/storage'
import {
  formatShortDate,
  learningStats,
  s1AllDone,
  s1Finished,
  s2AllDone,
  s2Finished,
  stageWriteTasks,
  S0_GATE_ID,
  S1_GATE_ID,
  S1_PLANNED_LESSONS,
  S2_GATE_ID,
  S2_PLANNED_LESSONS,
  s3AllDone,
  S3_GATE_ID,
  S3_PLANNED_LESSONS,
} from '../lib/today'
import './Map.css'

/** S2 unit names, in the order of content/s2/SYLLABUS.md (lessons carry the unit number). */
const S2_UNITS = {
  1: '日常与此刻',
  2: '吃饭和点餐',
  3: '城市和出行',
  4: '讲过去（一）',
  5: '讲过去（二）',
  6: '购物、爱好和感受',
  7: '天气、旅行和讲故事',
}

/** S3 unit names (content/s3/SYLLABUS.md); a unit without lessons yet is shown as being made. */
const S3_UNIT_NAMES = {
  1: '计划和邀请',
  2: '比较和选择',
  3: '打电话、预订和出差',
  4: '健康和规则',
  5: '工作和学习',
  6: '人、自然和科技',
}

const LATER_STAGES = [
  { id: 'S3', name: '计划、比较与办事', cefr: 'A2.1', desc: '说计划和安排，比较选择，提建议，写短邮件。', weeks: '16–17 周', making: true },
  { id: 'S4', name: '经历与连贯表达', cefr: 'A2.2', desc: '谈经历，用连接词把句子连成一段。', weeks: '16–17 周' },
  { id: 'S5', name: '独立使用者', cefr: 'B1', desc: '就熟悉话题表达观点，处理生活中的意外情况。', weeks: '20–22 周' },
]

const LAYERS = [
  { layer: 1, zh: '第 1 层 · 短元音' },
  { layer: 2, zh: '第 2 层 · 二合字母' },
  { layer: 3, zh: '第 3 层 · 辅音连缀' },
]

const pad = (n) => String(n).padStart(2, '0')

function Stars({ stars = 0 }) {
  return (
    <span className="map-stars" role="img" aria-label={`${stars} 颗星`}>
      {'★'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars))}
    </span>
  )
}

function LessonStatus({ rec, unlocked, current }) {
  if (rec?.status === 'done') {
    return (
      <span className="map-lesson__status">
        <span className="chip chip--ok">已完成</span>
        <Stars stars={rec.stars || 0} />
      </span>
    )
  }
  if (!unlocked) return <span className="chip">未解锁</span>
  if (rec?.status === 'started') return <span className="chip chip--accent">进行中</span>
  return <span className="chip chip--accent">{current ? '下一课' : '可以开始'}</span>
}

/** A / B / C day dots for an S1 lesson. */
function DayDots({ rec }) {
  const done = rec?.status === 'done' ? ['A', 'B', 'C'] : rec?.daysDone || []
  const label = done.length ? `已学完 ${done.join('、')} 日` : '还没开始'
  return (
    <span className="map-days" role="img" aria-label={label}>
      {['A', 'B', 'C'].map((d) => (
        <span key={d} className={`map-days__dot ${done.includes(d) ? 'is-done' : ''}`} aria-hidden="true">
          {d}
        </span>
      ))}
    </span>
  )
}

function LessonRow({ to, unlocked, index, title, meta, extra, status, after = null, className = '' }) {
  const body = (
    <>
      <span className="entry__index">{index}</span>
      <span className="map-lesson__text">
        <span className="entry__title">{title}</span>
        <span className="entry__meta">{meta}</span>
        {extra}
      </span>
      {status}
    </>
  )
  return (
    <li>
      {unlocked ? (
        <Link to={to} className={`entry map-lesson ${className}`}>
          {body}
        </Link>
      ) : (
        <div className={`entry map-lesson is-locked ${className}`} aria-disabled="true">
          {body}
        </div>
      )}
      {after}
    </li>
  )
}

function StageHead({ id, name, cefr, status, children }) {
  return (
    <div className="map-stage__head">
      <div className="map-stage__index mono">
        {id} · {cefr}
        {status}
      </div>
      <h2 className="section__title map-stage__title" id={`map-${id.toLowerCase()}-title`}>
        {name}
      </h2>
      {children}
    </div>
  )
}

function Progress({ done, total, label }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="map-progress">
      <div
        className="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label={label}
      >
        <div className="progress__bar" style={{ width: `${pct}%` }} />
      </div>
      <span className="mono muted map-progress__text">
        {done} / {total}
      </span>
    </div>
  )
}

/** S0 / S1 gate texts; the pass rule comes from the test config. */
const GATE_INFO = {
  [S0_GATE_ID]: {
    label: 'S0 关卡',
    lessons: '12 课',
    soft: '已选择先进入 S1',
    softHint: '先进入 S1',
    desc: (t) => `约 ${t.minutes} 分钟：听音选字母、拼读、最小对立词、问候语。总分 ≥80% 且对立词 ≥70% 就能进入 S1。`,
  },
  [S1_GATE_ID]: {
    label: 'S1 关卡',
    lessons: `${S1_PLANNED_LESSONS} 课`,
    soft: '已选择先往下走',
    softHint: '先往下走',
    desc: (t) => `约 ${t.minutes} 分钟：词汇和语块、语法、听力、读一篇短文、写 5 句自我介绍。${passRule(t)} 就算通过。`,
  },
  [S2_GATE_ID]: {
    label: 'S2 关卡',
    lessons: `${S2_PLANNED_LESSONS} 课`,
    soft: '已选择先往下走',
    softHint: '先往下走',
    desc: (t) => `约 ${t.minutes} 分钟：词汇、三种时态、听力、读两篇故事、讲和写「上周末」。${passRule(t)} 就算通过。`,
  },
  [S3_GATE_ID]: {
    label: 'S3 关卡',
    lessons: `${S3_PLANNED_LESSONS} 课`,
    // Nothing comes after S3 yet: the gate page's button is 先不考了（以后再来重测）.
    soft: '已选择以后再考',
    softHint: '先不考，以后再来重测',
    desc: (t) => `约 ${t.minutes} 分钟：词汇、语法、听力、阅读、口语，再写一封邮件。${passRule(t)} 就算通过。`,
  },
}

/** "总分 ≥75% 且「be 动词与三单」≥70%" from passTotal and the sections' passSub. */
function passRule(test) {
  const pct = (x) => `${Math.round(x * 100)}%`
  const subs = (test.sections || []).filter((s) => s.passSub != null).map((s) => `「${s.titleZh}」≥${pct(s.passSub)}`)
  return `总分 ≥${pct(test.passTotal ?? 0.8)}${subs.length ? ` 且${subs.join('、')}` : ''}`
}

function GateCard({ testId, progress, allDone, open = true }) {
  const test = testsById[testId]
  const info = GATE_INFO[testId]
  if (!test || !info) return null
  const st = testStatus(testId, progress)
  const best = st.best > 0 ? `最好成绩 ${Math.round(st.best * 100)}%` : ''
  let chip
  let note
  if (st.passed) chip = <span className="chip chip--ok">已通过{best ? ` · ${best}` : ''}</span>
  else if (st.softUnlocked) {
    chip = <span className="chip chip--accent">{info.soft}</span>
    note = '关卡还没通过。想再测时随时可以回来。'
  } else if (!st.attempts) chip = <span className="chip">{allDone ? '可以参加' : `学完 ${info.lessons}后参加`}</span>
  else if (st.canRetestAt) {
    chip = <span className="chip chip--accent">{best || '等待重测'}</span>
    note = `${formatShortDate(st.canRetestAt)} 起可以重测。这几天先做复习${testId === S0_GATE_ID ? '和听辨' : ''}。`
  } else {
    chip = <span className="chip chip--accent">{best ? `${best} · ` : ''}可以重测</span>
  }
  if (st.canSoftUnlock) note = `${note ? `${note} ` : ''}你也可以选择${info.softHint}，在关卡页里操作。`
  // Passing S2 is the end of the course for now (content/README.md, M3b additions).
  if (testId === S2_GATE_ID && (st.passed || st.softUnlocked) && allDone) {
    note = `${note ? `${note} ` : ''}${s3HasLessons() ? 'S3 已经打开，就在下面。' : 'S3 正在制作，做好后会在下面打开。'}`
  }
  // Passing S3 is the end of the shipped course until S4 exists (content/README.md, M4b additions).
  if (testId === S3_GATE_ID && (st.passed || st.softUnlocked) && allDone) {
    note = `${note ? `${note} ` : ''}S4 正在制作，做好后会在下面「后面的阶段」里打开。`
  }
  const main = allDone && !st.passed && !st.softUnlocked
  return (
    <div className={`card map-gate ${main ? 'map-gate--main' : ''}`}>
      <div className="map-gate__body">
        <div className="eyebrow">{info.label}</div>
        <h3 className="map-gate__title">{test.titleZh || info.label}</h3>
        <p className="map-gate__desc muted">{info.desc(test)}</p>
        {note && <p className="map-gate__note">{note}</p>}
      </div>
      <div className="map-gate__foot">
        {chip}
        {open && (
          <Link to={`/test/${testId}`} className={`btn ${main ? 'btn--primary' : 'btn--sm'}`}>
            {st.passed ? '查看关卡' : allDone ? '去关卡' : '先看看'}
            <IconArrow width={16} height={16} />
          </Link>
        )}
      </div>
    </div>
  )
}

/** A graded reader (S1) or series story (S2) row under its unit: locked until its lesson is done, then open / read. */
function ReaderRow({ reader, progress }) {
  const status = readerStatus(reader.id, progress)
  const lesson = allLessonsById[reader.afterLessonId]
  const story = String(reader.id).startsWith('s2-')
  const after = lesson ? `第 ${lesson.order} 课后` : ''
  // S3 readers say what they are (邮件, 通知, 人物, 故事, 短文).
  const kind = readerStage(reader) === 3 ? READER_KIND_ZH[reader.kind] || '' : ''
  const score = progress.readers?.[reader.id]?.score
  let chip
  if (status === 'done') {
    chip = (
      <span className="chip chip--ok">
        已读{score != null ? ` · ${Math.round(score * 100)}%` : ''}
      </span>
    )
  } else if (status === 'open') chip = <span className="chip chip--accent">可以读</span>
  else chip = <span className="chip">{lesson ? `学完第 ${lesson.order} 课` : '未解锁'}</span>
  return (
    <LessonRow
      to={`/reader/${reader.id}`}
      unlocked={status !== 'locked'}
      index={story ? `EP·${pad(reader.episode || reader.order)}` : `R·${pad(reader.order)}`}
      title={reader.titleZh || reader.titleEn}
      meta={[kind, reader.titleEn, after].filter(Boolean).join(' · ')}
      status={chip}
    />
  )
}

/** The unit a writing task belongs to: its afterLessonId's unit (s2-u3-l4 → 3, s3-u1-l5 → 1). */
function taskUnit(task) {
  const lesson = s2LessonsById[task.afterLessonId] || allLessonsById[task.afterLessonId]
  if (lesson) return lesson.unit
  const m = /^s\d-u(\d+)-/.exec(task.afterLessonId || '')
  return m ? Number(m[1]) : null
}

const pct = (x) => `${Math.round((Number(x) || 0) * 100)}%`

/** The 角色扮演 link under an S3 lesson (#/dialogue/:id), with its status from progress.roleplay. */
function RoleplayLink({ lesson, progress }) {
  if (!hasRoleplay(lesson) || !isRoleplayUnlocked(lesson.id, progress)) return null
  const st = roleplayStatus(lesson.id, progress)
  return (
    <Link to={`/dialogue/${lesson.id}`} className="map-roleplay">
      <span className="map-roleplay__label">
        角色扮演<span className="sr-only">：{lesson.titleZh}</span>
      </span>
      <span className={`chip ${st.done ? 'chip--ok' : ''}`}>{st.done ? `已演过 · 最好 ${pct(st.best)}` : '可以演'}</span>
    </Link>
  )
}

/** A unit quiz (S3, `kind: "quiz"`): lit with its best score once passed; it blocks nothing. */
function QuizRow({ quiz, progress, index }) {
  const st = quizStatus(quiz.id, progress)
  if (!st) return null
  const lesson = allLessonsById[quiz.afterLessonId]
  const best = st.best != null ? `最好 ${pct(st.best)}` : ''
  let chip
  if (st.passed) chip = <span className="chip chip--ok">已通过 · {best}</span>
  else if (st.canRetestAt) chip = <span className="chip">{formatShortDate(st.canRetestAt)} 起可重测</span>
  else if (st.attempts) chip = <span className="chip chip--accent">{best ? `${best} · ` : ''}可以重测</span>
  else if (st.ready) chip = <span className="chip chip--accent">可以做</span>
  else chip = <span className="chip">{lesson ? `学完第 ${lesson.order} 课` : '未解锁'}</span>
  const open = s3Unlocked(progress) && (st.ready || st.attempts > 0)
  return (
    <LessonRow
      to={`/test/${quiz.id}`}
      unlocked={open}
      index={`Q·${pad(index)}`}
      title={quiz.titleZh || `第 ${quiz.unit} 单元小测`}
      meta={`约 ${quiz.minutes || 10} 分钟 · 选做，不影响往下学${st.passed ? ' · 这个单元已点亮' : ''}`}
      status={chip}
      className={st.lit ? 'map-quiz is-lit' : 'map-quiz'}
    />
  )
}

/** A diary task (write/tasks.json) under its unit: locked until its lesson is done, then open / written. */
function WriteRow({ task, index, progress, portfolio, drafts }) {
  const lesson = allLessonsById[task.afterLessonId]
  const open = progress.lessons[task.afterLessonId]?.status === 'done'
  const written = portfolio.filter((e) => e && e.taskId === task.id).length
  const draft = String(drafts?.[task.id]?.text || '').trim()
  let chip
  if (written) chip = <span className="chip chip--ok">已写{written > 1 ? ` ${written} 篇` : ''}</span>
  else if (open) chip = <span className="chip chip--accent">{draft ? '有草稿' : '可以写'}</span>
  else chip = <span className="chip">{lesson ? `学完第 ${lesson.order} 课` : '未解锁'}</span>
  const range = task.minWords && task.maxWords ? `${task.minWords}–${task.maxWords} 词` : ''
  return (
    <LessonRow
      to={`/write/${task.id}`}
      unlocked={open || written > 0}
      index={`W·${pad(index)}`}
      title={task.titleZh || task.titleEn}
      meta={[task.titleEn, lesson ? `第 ${lesson.order} 课后` : '', range].filter(Boolean).join(' · ')}
      status={chip}
    />
  )
}

export default function MapPage() {
  const [state] = useStore()
  const { hash } = useLocation()
  const progress = state.progress
  const stats = learningStats(state)
  const inS1 = s1Unlocked(progress)
  const nextS0 = nextLesson(progress)
  const nextS1 = inS1 ? nextS1Lesson(progress) : null
  const inS2 = s2Unlocked(progress)
  const nextS2 = inS2 ? nextS2Lesson(progress) : null
  // S0 counts as finished once the gate is passed (or every lesson is done and S1 was opened anyway).
  const s0Done =
    testStatus(S0_GATE_ID, progress).passed || (inS1 && stats.lessonsDone === stats.lessonsTotal)
  const s1LessonsDone = inS1 && s1AllDone(progress)
  // Lessons done and the gate cleared: passing (or soft-unlocking) the gate early doesn't finish S1.
  const s1Cleared = inS1 && s1Finished(progress)

  // #/map#s1 → scroll to that stage after Layout's own scroll-to-top on route change.
  useEffect(() => {
    if (!hash) return undefined
    const id = hash.slice(1)
    const raf = requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
    })
    return () => cancelAnimationFrame(raf)
  }, [hash])

  const tools = [
    { to: '/alphabet', title: '字母表', Icon: IconAbc, foot: `已学 ${stats.letters} / ${letters.length}` },
    { to: '/sounds', title: '单音', Icon: IconSpeaker, foot: '字母音和音素，点一下就听' },
    { to: '/pairs', title: '听辨', Icon: IconEar, foot: `已练 ${stats.pairs} / ${pairs.length} 组` },
    { to: '/chunks', title: '语块', Icon: IconChat, foot: `已学 ${stats.chunks} / ${chunks.length} 条` },
    {
      to: '/sight-words',
      title: '视觉词',
      Icon: IconCards,
      foot: sightWords.length ? `${sightWords.length} 个高频词，整体认读` : '高频词，整体认读',
    },
  ]

  const units = [...new Set(s1Lessons.map((l) => l.unit))].sort((a, b) => a - b)
  const s1Pilot = s1Lessons.length < S1_PLANNED_LESSONS
  // S2 diary tasks (write/tasks.json, stage 2), each under the unit of its lesson.
  const s2Tasks = stageWriteTasks(2).map((t, i) => ({ task: t, index: i + 1, unit: taskUnit(t) }))
  // S2 units: every unit that has a lesson, plus a unit that only has a story or task so far.
  const s2Units = [...new Set([...s2Lessons, ...s2Stories, ...s2Tasks].map((x) => x.unit))]
    .filter((u) => Number.isInteger(u))
    .sort((a, b) => a - b)
  // Only while S2 lessons are genuinely missing (learning.s2CourseComplete).
  const s2Pilot = !s2CourseComplete()
  const s2LessonsDone = inS2 && s2AllDone(progress)
  // Lessons done and the S2 gate passed or soft-unlocked: S3 would be next (being made).
  const s2Cleared = inS2 && s2Finished(progress)
  // S2 finished and S3 has no lessons yet: S3 is being made (the later-stages notice).
  const s3Online = s3HasLessons()
  const s3Open = s2Cleared && s3Unlocked(progress) && !s3Online
  // S3 (M4a): open once the S2 gate is passed or soft-unlocked (lessons in order).
  const inS3 = s3Unlocked(progress)
  const nextS3 = inS3 ? nextS3Lesson(progress) : null
  const s3Pilot = !s3CourseComplete()
  const s3LessonsAllDone = inS3 && s3AllDone(progress)
  // Lessons done and the S3 gate passed or soft-unlocked: S4 is next (being made).
  const s3Over = inS3 && s3Finished(progress)
  const s3Waiting = inS3 && s3WaitingForUnits(progress)
  // While waiting: later lessons of an online unit are missing (后面的课) or whole units (后面的单元).
  const s3WaitingWhat = s3UnitsOnline().every((u) => s3UnitComplete(u)) ? '后面的单元' : '后面的课'
  const s3QuizOffered = s3Waiting && offeredQuizzes(progress).some((q) => Number(q.stage) === 3)
  const s3Tasks = stageWriteTasks(3).map((t, i) => ({ task: t, index: i + 1, unit: taskUnit(t) }))
  const s3Quizzes = quizzesForStage(3)
  const s3UnitsAll = Array.from({ length: S3_UNITS }, (_, i) => i + 1)
  const laterStages = s3Online ? LATER_STAGES.filter((x) => x.id !== 'S3') : LATER_STAGES
  const openMistakes = (state.mistakes || []).filter((m) => m && !m.clearedAt).length
  const s2Tools = [
    {
      to: '/irregular',
      title: '不规则动词',
      Icon: IconVerb,
      foot: irregularVerbs.length ? `${irregularVerbs.length} 个，已学 ${stats.irr} 个` : '按读音分组记过去式',
    },
    {
      to: '/mistakes',
      title: '错题本',
      Icon: IconMistakes,
      foot: openMistakes ? `${openMistakes} 道还没清理` : '做错的题按类型归好',
    },
    {
      to: '/write',
      title: '写作',
      Icon: IconPen,
      foot: writeTasks.length ? `${writeTasks.length} 个日记题目` : '时间 → 事件 → 感受',
    },
    {
      to: '/portfolio',
      title: '我的作品集',
      Icon: IconFolder,
      foot: (state.portfolio || []).length ? `已存 ${state.portfolio.length} 篇` : '写完的日记都在这里',
    },
    {
      to: '/links',
      title: '站外资源',
      Icon: IconLink,
      foot: links.length ? `${links.length} 个慢速英语和分级读物` : '慢速英语和分级读物',
    },
  ]

  const s3Written = (state.portfolio || []).filter((e) => e && s3Tasks.some((t) => t.task.id === e.taskId)).length
  // S3's own tools (错题本, 作品集 and the rest stay in the S2 part above).
  const s3Tools = [
    {
      to: '/write',
      title: '写邮件',
      Icon: IconPen,
      foot: s3Tasks.length ? `${s3Tasks.length} 个邮件任务${s3Written ? `，已写 ${s3Written} 封` : ''}` : '从填空到自己写',
    },
    {
      to: '/links',
      title: '站外资源',
      Icon: IconLink,
      foot: '读和听，每周再找人说一次',
    },
    {
      to: '/progress',
      title: '我的进度',
      Icon: IconCards,
      foot: '词汇量、能力和预计完成时间',
    },
  ]

  return (
    <>
      <PageHero
        eyebrow="LEARNING MAP"
        title="Learning Map"
        titleZh="学习地图"
        lead="从 S0 到 S5，A0 → B1，约 20–24 个月。每个阶段学完、通过关卡，下一阶段就会打开。"
      >
        <div className="map-jump">
          <a href="#/map#s0" className="chip" onClick={(e) => jump(e, 's0')}>
            S0 · 发音地基
          </a>
          <a href="#/map#s1" className="chip" onClick={(e) => jump(e, 's1')}>
            S1 · 我和我的身边
          </a>
          <a href="#/map#s2" className="chip" onClick={(e) => jump(e, 's2')}>
            S2 · 日常生活与讲过去
          </a>
          {s3Online && (
            <a href="#/map#s3" className="chip" onClick={(e) => jump(e, 's3')}>
              S3 · 计划、比较与办事
            </a>
          )}
          <a href="#/map#later" className="chip" onClick={(e) => jump(e, 'later')}>
            {s3Online ? 'S4–S5' : 'S3–S5'}
          </a>
          <Link to="/progress" className="chip">
            我的进度
          </Link>
        </div>
      </PageHero>

      <div className="container">
        <section className="section" aria-labelledby="map-cal-title">
          <div className="section__head">
            <h2 className="section__title" id="map-cal-title">
              学习日历
            </h2>
            <span className="muted map-hint">只做 5 分钟复习也算打卡</span>
          </div>
          <StudyCalendar log={state.log} goal={state.settings.dailyGoalMin || 45} />
        </section>

        {/* ---------------------------------------------------------------- S0 */}
        <section className="section map-stage" id="s0" aria-labelledby="map-s0-title" tabIndex={-1}>
          <StageHead
            id="S0"
            name="发音地基与开口第一句"
            cefr="Pre-A1"
            status={
              s0Done ? (
                <span className="chip chip--ok map-stage__chip">已完成</span>
              ) : (
                <span className="chip chip--accent map-stage__chip">进行中</span>
              )
            }
          >
            <p className="muted map-stage__desc">字母、拼读、最小对立词和生存语块，约 6 周。</p>
            <Progress done={stats.lessonsDone} total={stats.lessonsTotal} label="S0 拼读课进度" />
          </StageHead>

          <div className="map-units">
            {LAYERS.map(({ layer, zh }) => {
              const group = lessons.filter((l) => l.layer === layer)
              if (!group.length) return null
              return (
                <div className="map-unit" key={layer}>
                  <h3 className="map-unit__title">
                    {zh}
                    <span className="mono muted map-unit__count">{group.length} 课</span>
                  </h3>
                  <ul className="entry-list">
                    {group.map((l) => (
                      <LessonRow
                        key={l.id}
                        to={`/phonics/${l.id}`}
                        unlocked={isLessonUnlocked(l.id, progress)}
                        index={pad(l.order)}
                        title={l.titleZh}
                        meta={`${l.titleEn} · ${l.words.length} 个词`}
                        status={
                          <LessonStatus
                            rec={progress.lessons[l.id]}
                            unlocked={isLessonUnlocked(l.id, progress)}
                            current={nextS0?.id === l.id}
                          />
                        }
                      />
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>

          <GateCard testId={S0_GATE_ID} progress={progress} allDone={!nextS0} />

          <h3 className="map-unit__title map-tools__title">随时练习</h3>
          <ul className="map-tools">
            {tools.map(({ to, title, Icon, foot }) => (
              <li key={to}>
                <Link to={to} className="map-tool">
                  <span className="map-tool__icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="map-tool__text">
                    <span className="map-tool__title">{title}</span>
                    <span className="map-tool__foot">{foot}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ---------------------------------------------------------------- S1 */}
        <section className="section map-stage" id="s1" aria-labelledby="map-s1-title" tabIndex={-1}>
          <StageHead
            id="S1"
            name="我和我的身边"
            cefr="A1.1"
            status={
              s1Cleared ? (
                <span className="chip chip--ok map-stage__chip">已完成</span>
              ) : inS1 ? (
                <span className="chip chip--accent map-stage__chip">进行中</span>
              ) : (
                <span className="chip map-stage__chip">未解锁</span>
              )
            }
          >
            <p className="muted map-stage__desc">
              介绍自己和家人，问简单问题，在小店买东西、问路。共 {S1_PLANNED_LESSONS} 课，每课分 A、B、C
              三天；每单元还有两篇短读物。
            </p>
            {inS1 && <Progress done={stats.s1Done} total={S1_PLANNED_LESSONS} label="S1 课程进度" />}
          </StageHead>

          {!inS1 && (
            <div className="notice map-notice">
              <p>
                通过 S0 关卡后，S1 就会打开。下面可以先看看要学什么。
                {stats.lessonsDone < stats.lessonsTotal && ` 先把剩下的 ${stats.lessonsTotal - stats.lessonsDone} 节拼读课学完。`}
              </p>
            </div>
          )}

          <div className="map-units">
            {units.map((u) => {
              const group = s1Lessons.filter((l) => l.unit === u)
              const readers = readersForUnit(u)
              return (
                <div className="map-unit" key={u}>
                  <h3 className="map-unit__title">
                    第 {u} 单元
                    <span className="mono muted map-unit__count">Unit {u}</span>
                  </h3>
                  <ul className="entry-list">
                    {group.map((l) => {
                      const unlocked = isS1LessonUnlocked(l.id, progress)
                      const rec = progress.lessons[l.id]
                      return (
                        <LessonRow
                          key={l.id}
                          to={`/lesson/${l.id}`}
                          unlocked={unlocked}
                          index={`S1·${pad(l.order)}`}
                          title={l.titleZh}
                          meta={l.titleEn}
                          extra={<DayDots rec={rec} />}
                          status={<LessonStatus rec={rec} unlocked={unlocked} current={nextS1?.id === l.id} />}
                        />
                      )
                    })}
                  </ul>
                  {readers.length > 0 && (
                    <>
                      <h4 className="map-readers__title">读物</h4>
                      <ul className="entry-list map-readers">
                        {readers.map((r) => (
                          <ReaderRow key={r.id} reader={r} progress={progress} />
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )
            })}
          </div>
          {s1Pilot && (
            <p className="muted map-coming">
              S1 先上线前 {s1Lessons.length} 课试点。其余 {S1_PLANNED_LESSONS - s1Lessons.length}{' '}
              课正在制作，做好后会出现在这里。
            </p>
          )}
          <GateCard testId={S1_GATE_ID} progress={progress} allDone={s1LessonsDone} open={inS1} />
          {inS1 && (
            <p className="map-links">
              <Link to="/reader" className="text-link">
                全部读物
              </Link>
              {' · '}
              <Link to="/grammar" className="text-link">
                语法速查
              </Link>
              {' · '}
              <Link to="/me" className="text-link">
                我的名片
              </Link>
              {' · '}
              <Link to="/mistakes" className="text-link">
                错题本
              </Link>
            </p>
          )}
        </section>

        {/* ---------------------------------------------------------------- S2 */}
        <section className="section map-stage" id="s2" aria-labelledby="map-s2-title" tabIndex={-1}>
          <StageHead
            id="S2"
            name="日常生活与讲过去"
            cefr="A1.2"
            status={
              s2Cleared ? (
                <span className="chip chip--ok map-stage__chip">已完成</span>
              ) : s2LessonsDone ? (
                <span className="chip chip--ok map-stage__chip">课已学完</span>
              ) : inS2 ? (
                <span className="chip chip--accent map-stage__chip">进行中</span>
              ) : (
                <span className="chip map-stage__chip">未解锁</span>
              )
            }
          >
            <p className="muted map-stage__desc">
              描述日常和正在做的事，点餐、问路、坐地铁，讲昨天和上周末做了什么。共 {S2_PLANNED_LESSONS} 课，每课分
              A、B、C 三天；还有一个连续的系列故事，跟着课一集一集读。课文的中文默认收起，需要时点开。
            </p>
            {inS2 && <Progress done={stats.s2Done} total={S2_PLANNED_LESSONS} label="S2 课程进度" />}
          </StageHead>

          {!inS2 && (
            <div className="notice map-notice">
              <p>
                通过 S1 关卡后，S2 就会打开。下面可以先看看要学什么。
                {inS1 &&
                  stats.s1Done < S1_PLANNED_LESSONS &&
                  ` 先把 S1 剩下的 ${S1_PLANNED_LESSONS - stats.s1Done} 课学完，再参加 S1 关卡。`}
              </p>
            </div>
          )}

          <div className="map-units">
            {s2Units.map((u) => {
              const group = s2Lessons.filter((l) => l.unit === u)
              const stories = readersForUnit(u, 2)
              const tasks = s2Tasks.filter((t) => t.unit === u)
              return (
                <div className="map-unit" key={u}>
                  <h3 className="map-unit__title">
                    第 {u} 单元{S2_UNITS[u] ? ` · ${S2_UNITS[u]}` : ''}
                    <span className="mono muted map-unit__count">Unit {u}</span>
                  </h3>
                  {group.length > 0 && (
                    <ul className="entry-list">
                      {group.map((l) => {
                        const unlocked = isS2LessonUnlocked(l.id, progress)
                        const rec = progress.lessons[l.id]
                        return (
                          <LessonRow
                            key={l.id}
                            to={`/lesson/${l.id}`}
                            unlocked={unlocked}
                            index={`S2·${pad(l.order)}`}
                            title={l.titleZh}
                            meta={l.titleEn}
                            extra={<DayDots rec={rec} />}
                            status={<LessonStatus rec={rec} unlocked={unlocked} current={nextS2?.id === l.id} />}
                          />
                        )
                      })}
                    </ul>
                  )}
                  {stories.length > 0 && (
                    <>
                      <h4 className="map-readers__title">系列故事</h4>
                      <ul className="entry-list map-readers">
                        {stories.map((r) => (
                          <ReaderRow key={r.id} reader={r} progress={progress} />
                        ))}
                      </ul>
                    </>
                  )}
                  {tasks.length > 0 && (
                    <>
                      <h4 className="map-readers__title">写作</h4>
                      <ul className="entry-list map-readers">
                        {tasks.map(({ task, index }) => (
                          <WriteRow
                            key={task.id}
                            task={task}
                            index={index}
                            progress={progress}
                            portfolio={state.portfolio || []}
                            drafts={state.drafts}
                          />
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )
            })}
          </div>
          {s2Pilot && (
            <p className="muted map-coming">
              共 {S2_PLANNED_LESSONS} 课，已上线 {s2Lessons.length} 课。其余{' '}
              {Math.max(0, S2_PLANNED_LESSONS - s2Lessons.length)} 课和后面的故事正在制作，做好后会出现在这里。
            </p>
          )}
          {testsById[S2_GATE_ID] ? (
            <GateCard testId={S2_GATE_ID} progress={progress} allDone={s2LessonsDone} open={inS2} />
          ) : (
            <p className="muted map-coming">学完 {S2_PLANNED_LESSONS} 课后有 S2 关卡，关卡也在制作中。</p>
          )}

          {/* S2 tools only once S2 is open (错题本 stays reachable from the S1 links). */}
          {inS2 && <h3 className="map-unit__title map-tools__title">随时练习</h3>}
          {inS2 && (
          <ul className="map-tools">
            {s2Tools.map(({ to, title, Icon, foot }) => (
              <li key={to}>
                <Link to={to} className="map-tool">
                  <span className="map-tool__icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="map-tool__text">
                    <span className="map-tool__title">{title}</span>
                    <span className="map-tool__foot">{foot}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          )}
          {inS2 && (
            <p className="map-links">
              <Link to="/reader" className="text-link">
                全部故事和读物
              </Link>
              {' · '}
              <Link to="/grammar" className="text-link">
                语法速查
              </Link>
            </p>
          )}
        </section>

        {/* ---------------------------------------------------------------- S3 */}
        {s3Online && (
          <section className="section map-stage" id="s3" aria-labelledby="map-s3-title" tabIndex={-1}>
            <StageHead
              id="S3"
              name="计划、比较与办事"
              cefr="A2.1"
              status={
                s3Over ? (
                  <span className="chip chip--ok map-stage__chip">已完成</span>
                ) : s3LessonsAllDone ? (
                  <span className="chip chip--ok map-stage__chip">课已学完</span>
                ) : inS3 ? (
                  <span className="chip chip--accent map-stage__chip">进行中</span>
                ) : (
                  <span className="chip map-stage__chip">未解锁</span>
                )
              }
            >
              <p className="muted map-stage__desc">
                说计划和安排，比较和选择，打电话、订房、看病、请假，写短邮件。共 {S3_PLANNED_LESSONS} 课，6 个单元，每课分
                A、B、C 三天，C 日有角色扮演；每个单元学完有一个 10 分钟的小测，选做。
              </p>
              {inS3 && <Progress done={stats.s3Done} total={S3_PLANNED_LESSONS} label="S3 课程进度" />}
            </StageHead>

            {!inS3 && (
              <div className="notice map-notice">
                <p>
                  通过 S2 关卡后，S3 就会打开。下面可以先看看要学什么。
                  {inS2 &&
                    stats.s2Done < S2_PLANNED_LESSONS &&
                    ` 先把 S2 剩下的 ${S2_PLANNED_LESSONS - stats.s2Done} 课学完，再参加 S2 关卡。`}
                </p>
              </div>
            )}
            {s3Waiting && (
              <div className="notice map-notice">
                <p>
                  {`已上线的课都学完了，${s3WaitingWhat}正在制作，做好后会出现在这里。这段时间每天做复习、读一篇读物${
                    s3QuizOffered ? '，也可以做单元小测。' : '。'
                  }`}
                </p>
              </div>
            )}

            <div className="map-units">
              {s3UnitsAll.map((u) => {
                const group = s3Lessons.filter((l) => l.unit === u)
                const readers = readersForUnit(u, 3)
                const tasks = s3Tasks.filter((t) => t.unit === u)
                const quiz = s3Quizzes.find((q) => Number(q.unit) === u)
                const making = group.length === 0
                // Some lessons of this unit are online, the rest are still being made.
                const partial = !making && !s3UnitComplete(u)
                return (
                  <div className={`map-unit ${making ? 'map-unit--making' : ''}`} key={u}>
                    <h3 className="map-unit__title">
                      第 {u} 单元{S3_UNIT_NAMES[u] ? ` · ${S3_UNIT_NAMES[u]}` : ''}
                      <span className="mono muted map-unit__count">Unit {u}</span>
                    </h3>
                    {making && (
                      <p className="map-unit__making">
                        <span className="chip">正在制作</span>
                        <span className="muted">这个单元的课正在制作，做好后会出现在这里。</span>
                      </p>
                    )}
                    {group.length > 0 && (
                      <ul className="entry-list">
                        {group.map((l) => {
                          const unlocked = isS3LessonUnlocked(l.id, progress)
                          const rec = progress.lessons[l.id]
                          return (
                            <LessonRow
                              key={l.id}
                              to={`/lesson/${l.id}`}
                              unlocked={unlocked}
                              index={`S3·${pad(l.order)}`}
                              title={l.titleZh}
                              meta={l.titleEn}
                              extra={<DayDots rec={rec} />}
                              status={<LessonStatus rec={rec} unlocked={unlocked} current={nextS3?.id === l.id} />}
                              after={<RoleplayLink lesson={l} progress={progress} />}
                            />
                          )
                        })}
                      </ul>
                    )}
                    {partial && (
                      <p className="map-unit__making">
                        <span className="chip">正在制作</span>
                        <span className="muted">
                          这个单元还有 {Math.max(1, S3_LESSONS_PER_UNIT - group.length)} 课正在制作，做好后会出现在这里。
                        </span>
                      </p>
                    )}
                    {readers.length > 0 && (
                      <>
                        <h4 className="map-readers__title">读物</h4>
                        <ul className="entry-list map-readers">
                          {readers.map((r) => (
                            <ReaderRow key={r.id} reader={r} progress={progress} />
                          ))}
                        </ul>
                      </>
                    )}
                    {tasks.length > 0 && (
                      <>
                        <h4 className="map-readers__title">写邮件</h4>
                        <ul className="entry-list map-readers">
                          {tasks.map(({ task, index }) => (
                            <WriteRow
                              key={task.id}
                              task={task}
                              index={index}
                              progress={progress}
                              portfolio={state.portfolio || []}
                              drafts={state.drafts}
                            />
                          ))}
                        </ul>
                      </>
                    )}
                    {quiz && (
                      <>
                        <h4 className="map-readers__title">单元小测</h4>
                        <ul className="entry-list map-readers">
                          <QuizRow quiz={quiz} progress={progress} index={u} />
                        </ul>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
            {s3Pilot && (
              <p className="muted map-coming">
                共 {S3_PLANNED_LESSONS} 课，已上线 {s3Lessons.length} 课。其余{' '}
                {Math.max(0, S3_PLANNED_LESSONS - s3Lessons.length)} 课和后面的读物正在制作，做好后会出现在这里。
              </p>
            )}
            {testsById[S3_GATE_ID] ? (
              <GateCard testId={S3_GATE_ID} progress={progress} allDone={s3LessonsAllDone} open={inS3} />
            ) : (
              <p className="muted map-coming">学完 {S3_PLANNED_LESSONS} 课后有 S3 关卡，关卡也在制作中。</p>
            )}

            {inS3 && <h3 className="map-unit__title map-tools__title">随时练习</h3>}
            {inS3 && (
              <ul className="map-tools">
                {s3Tools.map(({ to, title, Icon, foot }) => (
                  <li key={to}>
                    <Link to={to} className="map-tool">
                      <span className="map-tool__icon" aria-hidden="true">
                        <Icon />
                      </span>
                      <span className="map-tool__text">
                        <span className="map-tool__title">{title}</span>
                        <span className="map-tool__foot">{foot}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {inS3 && (
              <p className="map-links">
                <Link to="/reader" className="text-link">
                  全部读物
                </Link>
                {' · '}
                <Link to="/grammar" className="text-link">
                  语法速查
                </Link>
                {' · '}
                <Link to="/progress" className="text-link">
                  我的进度
                </Link>
              </p>
            )}
          </section>
        )}

        {/* ---------------------------------------------------------------- S3–S5 (S4–S5 once S3 is online) */}
        <section className="section" id="later" aria-labelledby="map-later-title" tabIndex={-1}>
          <div className="section__head">
            <h2 className="section__title" id="map-later-title">
              后面的阶段
            </h2>
            <span className="muted map-hint">{s3Online ? 'A2.2 → B1' : 'A2.1 → B1'}</span>
          </div>
          {s3Over && (
            <div className="notice map-notice">
              <p>
                {'S3 学完了。S4「经历与连贯表达」正在制作，做好后会在这里打开。这段时间每天做复习，读一篇读物或站外的英语，每周找人用英语聊一次，别让学过的东西生疏。'}{' '}
                <Link to="/links" className="text-link">
                  看站外资源
                </Link>
              </p>
            </div>
          )}
          {s3Open && (
            <div className="notice map-notice">
              <p>
                S2 学完了。S3 正在制作，做好后会在这里打开。这段时间每天做复习，读一读学过的故事，再听听站外的慢速英语，
                别让学过的东西生疏。{' '}
                <Link to="/links" className="text-link">
                  看站外资源
                </Link>
              </p>
            </div>
          )}
          <ul className="card-grid">
            {laterStages.map((s) => (
              <li key={s.id}>
                <div className="topic-card map-later" aria-disabled="true">
                  <span className="topic-card__index">
                    {s.id} · {s.cefr}
                  </span>
                  <h3 className="topic-card__title">{s.name}</h3>
                  <p className="topic-card__desc">{s.desc}</p>
                  {s.noteZh && <p className="map-later__note">{s.noteZh}</p>}
                  <div className="topic-card__foot">
                    <span>{s.weeks}</span>
                    <span className={`chip ${(s.making && s3Open) || (s.id === 'S4' && s3Over) ? 'chip--accent' : ''}`}>
                      {s.making || (s.id === 'S4' && s3Over) ? '正在制作' : '未解锁'}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

/** In-page jump links: HashRouter owns the hash, so scroll and focus by hand. */
function jump(e, id) {
  e.preventDefault()
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
  focusQuietly(el)
}
