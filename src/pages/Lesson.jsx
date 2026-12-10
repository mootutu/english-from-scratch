import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import GrammarCard from '../components/GrammarCard'
import { IconBack, IconCheck } from '../components/Icons'
import PageHero from '../components/PageHero'
import DialoguePlayer from '../components/lesson/DialoguePlayer'
import EmailOutput from '../components/lesson/EmailOutput'
import ExerciseRun from '../components/lesson/ExerciseRun'
import ItemCards from '../components/lesson/ItemCards'
import NextButton from '../components/lesson/NextButton'
import OutputTask from '../components/lesson/OutputTask'
import PronPoint from '../components/lesson/PronPoint'
import Reader from '../components/lesson/Reader'
import RoleplayStep from '../components/lesson/RoleplayStep'
import { grammarById, s1LessonsById, s2LessonsById, s3LessonsById, stageLessons, testsById, writeTasks, writeTasksById } from '../content'
import { stopAll } from '../lib/audio'
import { quizStatus, quizzesForStage, testStatus } from '../lib/gates'
import {
  completeS1Day,
  isStageLessonUnlocked,
  nextS1Day,
  nextS1Lesson,
  nextS2Lesson,
  nextS3Lesson,
  s1Unlocked,
  s2CourseComplete,
  s2Unlocked,
  s3CourseComplete,
  s3UnitComplete,
  s3Unlocked,
  stageOfLessonId,
  startLesson,
} from '../lib/learning'
import { focusQuietly, scrollBehavior } from '../lib/motion'
import { KIND_ZH } from '../lib/portfolio'
import { READER_KIND_ZH, readerAfterLesson } from '../lib/readers'
import { hasRoleplay } from '../lib/roleplay'
import { recordMistake, useStore } from '../lib/storage'
import { formatShortDate, S1_GATE_ID, s1AllDone, S2_GATE_ID, s2AllDone, S3_GATE_ID, s3AllDone } from '../lib/today'
import './Lesson.css'

const DAYS = ['A', 'B', 'C']
const DAY_INFO = {
  A: {
    zh: '对话',
    steps: [
      { id: 'dialogue', zh: '对话' },
      { id: 'items', zh: '新词' },
      { id: 'practice', zh: '练习' },
      { id: 'summary', zh: '小结' },
    ],
  },
  B: {
    zh: '语法',
    steps: [
      { id: 'items', zh: '新词' },
      { id: 'grammar', zh: '语法' },
      { id: 'pron', zh: '发音' },
      { id: 'practice', zh: '练习' },
      { id: 'summary', zh: '小结' },
    ],
  },
  C: {
    zh: '读写',
    steps: [
      { id: 'reader', zh: '读物' },
      { id: 'practice', zh: '练习' },
      { id: 'output', zh: '输出' },
      { id: 'summary', zh: '小结' },
    ],
  },
}
/** S3 day C (README "M4a additions"): a 角色扮演 step after the practice, before the output. */
const C_STEPS_ROLEPLAY = [
  { id: 'reader', zh: '读物' },
  { id: 'practice', zh: '练习' },
  { id: 'roleplay', zh: '角色扮演' },
  { id: 'output', zh: '输出' },
  { id: 'summary', zh: '小结' },
]

/** The steps of one day of this lesson: day C of a lesson with a role-play has the extra step. */
function daySteps(lesson, day) {
  return day === 'C' && hasRoleplay(lesson) ? C_STEPS_ROLEPLAY : DAY_INFO[day].steps
}

const STEP_TITLE = {
  roleplay: '角色扮演',
  dialogue: '场景对话',
  items: '新词和语块',
  grammar: '语法卡',
  pron: '发音点',
  practice: '练习',
  reader: '读物',
  output: '写一写',
  summary: '小结',
}

const stepIndex = (lesson, day, id) => daySteps(lesson, day).findIndex((s) => s.id === id)
const starsFor = (score) => (score >= 0.9 ? 3 : score >= 0.7 ? 2 : 1)
const starText = (n = 0) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n))

/** Planned lessons per stage (docs/ROADMAP.md, content/s2/SYLLABUS.md, content/s3/SYLLABUS.md). */
const PLANNED = { 1: 24, 2: 28, 3: 30 }

/** Is a stage's course content complete? (S2 / S3: all lessons, or the last planned one, exist.) */
const COURSE_COMPLETE = { 2: s2CourseComplete, 3: s3CourseComplete }

/** 1, 2 or 3: from the lesson's stage field, else its id (s1-… / s2-… / s3-…). */
function stageOf(lesson) {
  return lesson.stage || stageOfLessonId(lesson.id) || 1
}

/** The lessons of this lesson's stage, in order. */
function stageList(lesson) {
  return stageLessons[stageOf(lesson)] || []
}

function lessonNumber(lesson) {
  const inUnit = stageList(lesson).filter((l) => l.unit === lesson.unit)
  const i = inUnit.findIndex((l) => l.id === lesson.id)
  return i >= 0 ? i + 1 : lesson.order
}

function eyebrowFor(lesson) {
  return `S${stageOf(lesson)} · UNIT ${lesson.unit} · LESSON ${lessonNumber(lesson)}`
}

/** The lesson-locked page: the stage itself is closed (gate not passed) or an earlier lesson isn't done. */
function LockedLesson({ lesson, progress }) {
  const stage = stageOf(lesson)
  if (stage === 3 && !s3Unlocked(progress)) {
    const inS2 = s2Unlocked(progress)
    return (
      <PageHero
        eyebrow={eyebrowFor(lesson)}
        title="S2 关卡还没通过"
        titleZh={lesson.titleZh}
        lead={
          inS2
            ? 'S3 的课会用到 S2 学过的时态和句子。学完 S2 的课，再做一次 S2 关卡，大约 30 分钟。通过后，S3 的课会按顺序打开。'
            : 'S3 的课在 S2 之后。先一段一段往下学，通过 S2 关卡后，S3 就会打开。'
        }
      >
        <div className="btn-row lesson-hero__actions">
          {inS2 && (
            <Link to="/test/test_s2" className="btn btn--primary">
              去看 S2 关卡
            </Link>
          )}
          <Link to="/map" className={`btn ${inS2 ? '' : 'btn--primary'}`}>
            看学习地图
          </Link>
        </div>
      </PageHero>
    )
  }
  if (stage === 2 && !s2Unlocked(progress)) {
    const inS1 = s1Unlocked(progress)
    return (
      <PageHero
        eyebrow={eyebrowFor(lesson)}
        title="S1 关卡还没通过"
        titleZh={lesson.titleZh}
        lead={
          inS1
            ? 'S2 的课会用到 S1 学过的句子和语法。学完 S1 的课，再做一次 S1 关卡，大约 25 分钟。通过后，S2 的课会按顺序打开。'
            : 'S2 的课在 S1 之后。先学完 S0 的拼读和 S1 的课，通过 S1 关卡后，S2 就会打开。'
        }
      >
        <div className="btn-row lesson-hero__actions">
          {inS1 && (
            <Link to="/test/test_s1" className="btn btn--primary">
              去看 S1 关卡
            </Link>
          )}
          <Link to="/map" className={`btn ${inS1 ? '' : 'btn--primary'}`}>
            看学习地图
          </Link>
        </div>
      </PageHero>
    )
  }
  if (stage === 1 && !s1Unlocked(progress)) {
    return (
      <PageHero
        eyebrow={eyebrowFor(lesson)}
        title="S0 关卡还没通过"
        titleZh={lesson.titleZh}
        lead="S1 的课会用到 S0 学过的字母音、拼读和救命句。先做一次 S0 关卡，大约 15 分钟。通过后，S1 的课会按顺序打开。"
      >
        <div className="btn-row lesson-hero__actions">
          <Link to="/test/test_s0" className="btn btn--primary">
            去做 S0 关卡
          </Link>
          <Link to="/map" className="btn">
            看学习地图
          </Link>
        </div>
      </PageHero>
    )
  }
  const open = stage === 3 ? nextS3Lesson(progress) : stage === 2 ? nextS2Lesson(progress) : nextS1Lesson(progress)
  return (
    <PageHero
      eyebrow={eyebrowFor(lesson)}
      title="这一课还没解锁"
      titleZh={lesson.titleZh}
      lead={`S${stage} 的课要按顺序学，后面的课会用到前面的句子。学完前一课的 A、B、C 三天，这一课就会打开。`}
    >
      <div className="btn-row lesson-hero__actions">
        {open && (
          <Link to={`/lesson/${open.id}`} className="btn btn--primary">
            去第 {lessonNumber(open)} 课：{open.titleZh}
          </Link>
        )}
        <Link to="/map" className="btn">
          看学习地图
        </Link>
      </div>
    </PageHero>
  )
}

/* ------------------------------------------------------------------ */

export default function Lesson() {
  const { id } = useParams()
  const lesson = s1LessonsById[id] || s2LessonsById[id] || s3LessonsById[id]
  const [progress] = useStore((s) => s.progress)

  if (!lesson) {
    return (
      <PageHero eyebrow="LESSON" title="找不到这节课" lead="链接里的课号可能写错了。回到学习地图，从那里进入。">
        <div className="btn-row lesson-hero__actions">
          <Link to="/map" className="btn btn--primary">
            打开学习地图
          </Link>
          <Link to="/" className="btn">
            回到今日任务
          </Link>
        </div>
      </PageHero>
    )
  }

  if (!isStageLessonUnlocked(lesson.id, progress)) return <LockedLesson lesson={lesson} progress={progress} />

  return <LessonPlayer key={lesson.id} lesson={lesson} progress={progress} />
}

/* ------------------------------------------------------------------ */

const freshDay = () => ({ step: 0, maxStep: 0, exIdx: 0, run: 0, finished: false, final: null })

// The visit's progress (day, steps, answers, draft) is kept in sessionStorage so that leaving the
// lesson for a moment (语法 link, a tab, a reload) and coming back picks up where the learner was.
const visitKey = (lessonId) => `efs:lesson:${lessonId}`

function loadVisit(lessonId) {
  try {
    const raw = sessionStorage.getItem(visitKey(lessonId))
    const v = raw ? JSON.parse(raw) : null
    if (!v || v.v !== 1 || !DAYS.includes(v.day) || !v.days) return null
    return v
  } catch {
    return null
  }
}

function saveVisit(lessonId, visit) {
  try {
    if (visit) sessionStorage.setItem(visitKey(lessonId), JSON.stringify({ v: 1, ...visit }))
    else sessionStorage.removeItem(visitKey(lessonId))
  } catch {
    /* private mode / quota: the visit just won't survive leaving the page */
  }
}

function LessonPlayer({ lesson, progress }) {
  const rec = progress.lessons[lesson.id]
  const daysDone = rec?.daysDone || []
  const lessonDone = rec?.status === 'done'
  const [saved] = useState(() => loadVisit(lesson.id))
  const [day, setDay] = useState(() => saved?.day || nextS1Day(lesson.id, progress) || 'A')
  const [days, setDays] = useState(() => ({ A: freshDay(), B: freshDay(), C: freshDay(), ...saved?.days }))
  // Answers shown in the exercises right now (cleared by 再练一遍): { [exerciseId]: true | false | 'skipped' }
  const [results, setResults] = useState(() => saved?.results || {})
  // First-attempt results of this visit, used for scoring; a practice re-run never overwrites them.
  const [firstResults, setFirstResults] = useState(() => saved?.firstResults || {})
  const [outputText, setOutputText] = useState(() => saved?.outputText || '')
  const [finishedHere, setFinishedHere] = useState(() => saved?.finishedHere || []) // days completed during this visit
  const [startedAt] = useState(() => Date.now())
  const sinceRef = useRef(null) // last time minutes were logged
  const rootRef = useRef(null)
  const mountedRef = useRef(false)

  const ds = days[day]
  const steps = daySteps(lesson, day)
  const stepId = steps[Math.min(ds.step, steps.length - 1)].id
  const dayExercises = useMemo(() => (lesson.exercises || []).filter((e) => e.day === day), [lesson, day])

  useEffect(() => {
    startLesson(lesson.id)
  }, [lesson.id])

  // Keep the visit until the lesson is finished (then the summary is the end of it).
  useEffect(() => {
    saveVisit(lesson.id, days.C.finished ? null : { day, days, results, firstResults, outputText, finishedHere })
  }, [lesson.id, day, days, results, firstResults, outputText, finishedHere])

  // An unsent paragraph in 写一写: ask before the tab is closed or reloaded.
  const draftAtRisk = Boolean(outputText.trim()) && !days.C.finished
  useEffect(() => {
    if (!draftAtRisk) return undefined
    const onBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [draftAtRisk])

  // The button that moved us on is gone: put focus on the new step's heading.
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    scrollToStep()
    focusQuietly(rootRef.current?.querySelector('.lesson-step__title'))
  }, [day, ds.step, ds.exIdx])

  function patchDay(d, fn) {
    setDays((all) => ({ ...all, [d]: { ...all[d], ...fn(all[d]) } }))
  }

  /** Bring the day's progress bar + step content to the top (below the sticky site header). */
  function scrollToStep() {
    const anchor = rootRef.current?.querySelector('.lesson__progress')
    if (!anchor) return
    const header = document.querySelector('.site-header')?.offsetHeight || 0
    const top = anchor.getBoundingClientRect().top + window.scrollY - header - 12
    if (Math.abs(window.scrollY - top) > 4) window.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior() })
  }

  function goStep(i) {
    stopAll()
    patchDay(day, (cur) => ({ step: i, maxStep: Math.max(cur.maxStep, i) }))
  }

  function goNext() {
    goStep(Math.min(ds.step + 1, steps.length - 1))
  }

  function switchDay(d) {
    if (d === day) return
    stopAll()
    setDay(d)
  }

  function handleResult(ex, value) {
    if (results[ex.id] !== undefined) return
    setResults((r) => ({ ...r, [ex.id]: value }))
    if (firstResults[ex.id] !== undefined) return
    setFirstResults((r) => ({ ...r, [ex.id]: value }))
    if (value === false) {
      recordMistake({ itemId: ex.itemId || ex.id, tag: ex.tag || ex.type, lessonId: lesson.id })
    }
  }

  /** Scores always come from first attempts (firstResults), never from a practice re-run. */
  function tally(list) {
    const vals = list.map((e) => firstResults[e.id]).filter((v) => v !== undefined)
    const correct = vals.filter((v) => v === true).length
    const skipped = vals.filter((v) => v === 'skipped').length
    const scored = vals.length - skipped
    return { correct, skipped, scored, answered: vals.length }
  }

  /** Finish the current day: score (C), record progress once per run, show the summary. */
  function finishDay() {
    const d = day
    const summaryIdx = stepIndex(lesson, d, 'summary')
    if (days[d].finished) {
      goStep(summaryIdx)
      return
    }
    const now = Date.now()
    const minutes = Math.round(Math.min(60, (now - (sinceRef.current ?? startedAt)) / 60000) * 10) / 10
    sinceRef.current = now

    const own = tally(dayExercises)
    let final = { ...own, total: dayExercises.length }
    if (d === 'C') {
      // Score over every exercise answered during this visit (all days done now, or only C).
      const answeredHere = (lesson.exercises || []).filter((e) => firstResults[e.id] !== undefined)
      const all = tally(answeredHere)
      // Nothing answered on this visit (e.g. only the writing was redone): keep the earlier stars.
      const score = all.scored ? all.correct / all.scored : all.answered ? 0.7 : null
      const missed = answeredHere.filter((e) => firstResults[e.id] === false)
      const dayList = [...new Set(answeredHere.map((e) => e.day))].sort()
      final = { ...all, total: answeredHere.length, score, missed, days: dayList }
      completeS1Day(lesson.id, 'C', { score, minutes })
    } else {
      completeS1Day(lesson.id, d, { minutes })
    }
    setFinishedHere((f) => (f.includes(d) ? f : [...f, d]))
    patchDay(d, (cur) => ({
      finished: true,
      final,
      step: summaryIdx,
      maxStep: Math.max(cur.maxStep, summaryIdx),
    }))
    stopAll()
  }

  function restartPractice() {
    setResults((r) => {
      const next = { ...r }
      for (const e of dayExercises) delete next[e.id]
      return next
    })
    const p = stepIndex(lesson, day, 'practice')
    patchDay(day, (cur) => ({ exIdx: 0, run: cur.run + 1, finished: false, final: null, step: p }))
    stopAll()
  }

  // A gentle note when the learner jumps ahead (never a hard block).
  const dIdx = DAYS.indexOf(day)
  const prevDay = dIdx > 0 ? DAYS[dIdx - 1] : null
  let dayNote = null
  if (prevDay && !lessonDone && !daysDone.includes(day)) {
    if (!daysDone.includes(prevDay)) {
      dayNote = `${prevDay} 日还没学完。可以先看看，但建议按 A → B → C 的顺序，每天学一日，记得更牢。`
    } else if (finishedHere.includes(prevDay)) {
      dayNote = `你今天已经学完 ${prevDay} 日。建议明天再学 ${day} 日，中间睡一觉，记得更牢；想现在继续也可以。`
    }
  }

  // S3: the output may be an email task (written on #/write/:taskId) instead of templates.
  const emailOutput = Boolean(lesson.output?.writeTaskId)
  const outputLabel = emailOutput ? '写邮件' : '写一写'

  const fraction =
    stepId === 'practice' && dayExercises.length
      ? (ds.step + ds.exIdx / dayExercises.length) / (steps.length - 1)
      : Math.min(1, ds.step / (steps.length - 1))
  const dayDoneMark = (d) => daysDone.includes(d)
  // The lesson can only be finished (day C) once A and B are done: their new items join SRS then.
  const missingDays = ['A', 'B'].filter((d) => !daysDone.includes(d))
  const finishBlockedNote =
    day === 'C' && missingDays.length
      ? `先学完 ${missingDays.join('、')} 日，才能完成本课：${missingDays.join('、')} 日的新词要先学过，才会加入复习。`
      : null

  return (
    <div className="container lesson">
      <div className="reading" ref={rootRef}>
        <div className="lesson__top">
          <Link to="/map" className="lesson__back">
            <IconBack width={18} height={18} />
            <span>学习地图</span>
          </Link>
          {lessonDone && (
            <span className="lesson__stars" role="img" aria-label={`本课已完成，${rec?.stars || 0} 颗星`}>
              {starText(rec?.stars)}
            </span>
          )}
        </div>

        <header className="lesson__head">
          <div className="eyebrow">{eyebrowFor(lesson)}</div>
          <h1 className="lesson__title">{lesson.titleZh}</h1>
          <p className="muted lesson__en" lang="en">
            {lesson.titleEn}
          </p>
        </header>

        {ds.step === 0 && (lesson.canDo || []).length > 0 && (
          <div className="lesson__cando">
            <p className="lesson__cando-title">学完这课，你能：</p>
            <ul>
              {lesson.canDo.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="lesson-days" role="group" aria-label="选择学习日">
          {DAYS.map((d) => (
            <button
              key={d}
              type="button"
              className={`lesson-days__item ${d === day ? 'is-current' : ''} ${dayDoneMark(d) ? 'is-done' : ''}`}
              aria-pressed={d === day}
              onClick={() => switchDay(d)}
            >
              <span className="lesson-days__label">
                {d} 日
                {dayDoneMark(d) && <IconCheck width={14} height={14} aria-hidden="true" />}
              </span>
              <span className="lesson-days__sub">
                {DAY_INFO[d].zh}
                {dayDoneMark(d) && <span className="sr-only">（已完成）</span>}
              </span>
            </button>
          ))}
        </div>
        {dayNote && (
          <div className="notice lesson__day-note">
            <p>{dayNote}</p>
          </div>
        )}

        <div
          className="progress lesson__progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(fraction * 100)}
          aria-label={`${day} 日进度`}
        >
          <div className="progress__bar" style={{ width: `${Math.max(4, fraction * 100)}%` }} />
        </div>

        <ol className="lesson-steps" aria-label={`${day} 日步骤`} style={{ '--lesson-steps': steps.length }}>
          {steps.map((s, i) => {
            const isSummary = s.id === 'summary'
            const reachable = isSummary ? ds.finished : i <= ds.maxStep || dayDoneMark(day)
            const done = isSummary ? ds.finished : i < ds.maxStep || ds.finished
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className={`lesson-steps__item ${i === ds.step ? 'is-current' : ''} ${done ? 'is-done' : ''}`}
                  onClick={() => goStep(i)}
                  disabled={!reachable || i === ds.step}
                  aria-current={i === ds.step ? 'step' : undefined}
                >
                  <span className="mono">{i + 1}</span>
                  <span>{s.zh}</span>
                </button>
              </li>
            )
          })}
        </ol>

        <section className="lesson-step" aria-labelledby="lesson-step-title">
          <div className="lesson-step__row">
            <h2 className="lesson-step__title" id="lesson-step-title" tabIndex={-1}>
              {stepId === 'output' && emailOutput ? '写一封邮件' : STEP_TITLE[stepId]}
            </h2>
            <span className="mono muted lesson-step__count">
              {day} 日 · {ds.step + 1} / {steps.length}
            </span>
          </div>

          {stepId === 'dialogue' && (
            <DialoguePlayer dialogue={lesson.dialogue} onDone={goNext} lessonId={lesson.id} stage={stageOf(lesson)} />
          )}

          {stepId === 'items' && (
            <>
              <p className="muted lesson-step__lead">每个词先听一遍，再慢速听一遍，跟着读出来。学完这一天，它们会加入每天的复习。</p>
              <ItemCards ids={lesson.newItems?.[day] || []} />
              <NextButton label={`下一步：${steps[ds.step + 1]?.zh}`} onClick={goNext} />
            </>
          )}

          {stepId === 'grammar' && (
            <>
              {grammarById[lesson.grammarCardId] ? (
                <div className="card lesson-grammar">
                  <GrammarCard card={grammarById[lesson.grammarCardId]} headingLevel={3} />
                  <Link to={`/grammar/${lesson.grammarCardId}`} className="text-link lesson-grammar__link">
                    在语法速查里查看这张卡
                  </Link>
                </div>
              ) : (
                <p className="muted">这一课没有语法卡。</p>
              )}
              <NextButton label="下一步：发音" onClick={goNext} />
            </>
          )}

          {stepId === 'pron' && (
            <>
              <PronPoint pron={lesson.pron} />
              <NextButton label="下一步：练习" onClick={goNext} />
            </>
          )}

          {stepId === 'reader' && (
            <>
              <Reader reader={lesson.reader} stage={stageOf(lesson)} />
              <NextButton label="下一步：练习" onClick={goNext} />
            </>
          )}

          {stepId === 'practice' && (
            <ExerciseRun
              exercises={dayExercises}
              idx={Math.min(ds.exIdx, Math.max(0, dayExercises.length - 1))}
              results={results}
              run={ds.run}
              onResult={handleResult}
              onIndex={(i) => patchDay(day, () => ({ exIdx: i }))}
              onDone={day === 'C' ? goNext : finishDay}
              doneLabel={day === 'C' ? `下一步：${steps[ds.step + 1]?.id === 'roleplay' ? '角色扮演' : outputLabel}` : `看 ${day} 日小结`}
            />
          )}

          {stepId === 'roleplay' && (
            <RoleplayStep lesson={lesson} onNext={goNext} nextLabel={`下一步：${outputLabel}`} />
          )}

          {stepId === 'output' && emailOutput && (
            <EmailOutput lesson={lesson} onDone={finishDay} blockedNote={finishBlockedNote} />
          )}

          {stepId === 'output' && !emailOutput && (
            <OutputTask
              lesson={lesson}
              text={outputText}
              onText={setOutputText}
              onDone={finishDay}
              blockedNote={finishBlockedNote}
            />
          )}

          {stepId === 'summary' && ds.final && day !== 'C' && (
            <DaySummary
              lesson={lesson}
              day={day}
              final={ds.final}
              onNextDay={() => switchDay(DAYS[dIdx + 1])}
              onRestart={restartPractice}
            />
          )}
          {stepId === 'summary' && ds.final && day === 'C' && (
            <LessonSummary
              lesson={lesson}
              final={ds.final}
              stars={ds.final.score == null ? rec?.stars || 1 : starsFor(ds.final.score)}
              progress={progress}
              onRestart={restartPractice}
            />
          )}
        </section>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function ScoreLine({ final }) {
  if (!final.scored) return null
  return (
    <p className="lesson-summary__score">
      一次答对 <span className="mono">{final.correct}</span> / <span className="mono">{final.scored}</span> 题
      <span className="mono muted">（{Math.round((final.correct / final.scored) * 100)}%）</span>
    </p>
  )
}

function SkippedLine({ final }) {
  if (!final.skipped) return null
  return (
    <p className="muted">
      有 {final.skipped} 题因为这台设备没有英语发音被跳过，不计分。换到有发音的浏览器后可以再练一遍。
    </p>
  )
}

function DaySummary({ lesson, day, final, onNextDay, onRestart }) {
  const added = (lesson.newItems?.[day] || []).length
  const nextDay = DAYS[DAYS.indexOf(day) + 1]
  return (
    <div className="lesson-summary">
      <div className="card lesson-summary__card">
        <p className="lesson-summary__lead">{day} 日学完了。</p>
        <ScoreLine final={final} />
        <SkippedLine final={final} />
        {added > 0 && (
          <p className="muted">
            今天的 {added} 个新词和语块已经加入复习，之后会按记忆曲线出现在每天的复习里。
          </p>
        )}
        {nextDay && <p className="muted">{nextDay} 日建议明天再学：中间睡一觉，先复习，再学新的，记得更牢。</p>}
      </div>
      <div className="lesson-summary__actions">
        <Link to="/" className="btn btn--primary btn--block">
          回到今日任务
        </Link>
        {nextDay && (
          <button type="button" className="btn btn--block" onClick={onNextDay}>
            现在继续 {nextDay} 日
          </button>
        )}
        <button type="button" className="btn btn--ghost btn--block" onClick={onRestart}>
          再练一遍本日练习
        </button>
      </div>
    </div>
  )
}

/** The gate after each stage's lessons, and "every lesson of the stage is done" (lib/today). */
const STAGE_GATE = {
  1: { id: S1_GATE_ID, allDone: s1AllDone, minutes: 25 },
  2: { id: S2_GATE_ID, allDone: s2AllDone, minutes: 30 },
  3: { id: S3_GATE_ID, allDone: s3AllDone, minutes: 35 },
}

function LessonSummary({ lesson, final, stars, progress, onRestart }) {
  const stage = stageOf(lesson)
  const list = stageList(lesson)
  const idx = list.findIndex((l) => l.id === lesson.id)
  const after = list[idx + 1]
  // Last lesson online while the stage is still being made: say so instead of a bare map link.
  // S2 / S3 count as complete once their last planned lesson exists (learning.s2CourseComplete …).
  const moreComing = !after && (COURSE_COMPLETE[stage] ? !COURSE_COMPLETE[stage]() : list.length < (PLANNED[stage] || 0))
  // Every lesson of the stage is done now: the stage gate is next (tomorrow, like Today says).
  const gate = STAGE_GATE[stage]
  const test = gate && testsById[gate.id]
  const gateNext = !after && !moreComing && Boolean(test) && gate.allDone(progress)
  const gateRec = progress.tests?.[gate?.id]
  const gatePassed = gateNext && Boolean(gateRec?.passedAt)
  // Passed or soft-unlocked: the gate is behind the learner, no need to send them there.
  const gateCleared = gateNext && Boolean(gateRec?.passedAt || gateRec?.softUnlocked)
  // An earlier attempt (the gate is open before every lesson is done) may hold it closed a few more days.
  const retestAt = gateNext && !gateCleared ? testStatus(gate.id, progress).canRetestAt : null
  const onlyC = final.days?.length === 1 && final.days[0] === 'C'
  const reader = readerAfterLesson(lesson.id)
  // The lesson's email task (output.writeTaskId) or the writing task that opens after this lesson.
  const task = writeTasksById[lesson.output?.writeTaskId] || writeTasks.find((t) => t.afterLessonId === lesson.id)
  // A unit quiz that opens after this lesson (S3: the unit's last lesson), while it isn't passed.
  const quiz = quizzesForStage(stage).find((q) => q.afterLessonId === lesson.id)
  const quizSt = quiz ? quizStatus(quiz.id, progress) : null
  const quizNext = Boolean(quizSt && !quizSt.passed)
  return (
    <div className="lesson-summary">
      <div className="card lesson-summary__card">
        <div className="lesson__stars lesson-summary__stars" role="img" aria-label={`${stars} 颗星`}>
          {starText(stars)}
        </div>
        <p className="lesson-summary__lead">第 {lessonNumber(lesson)} 课「{lesson.titleZh}」学完了。</p>
        <ScoreLine final={final} />
        {onlyC && final.scored > 0 && <p className="muted">A、B 日是在之前学的，这次的分数只算 C 日的练习。</p>}
        <SkippedLine final={final} />
        {final.missed?.length > 0 && (
          <p className="muted">错的 {final.missed.length} 题，可以回到那一天的练习里再练一遍，也会记进错题本。</p>
        )}
        {moreComing && (
          <p className="muted">
            {stage === 3
              ? `这是 S3 目前上线的最后一课，${s3UnitComplete(lesson.unit) ? '后面的单元' : '这个单元后面的课'}正在制作。这段时间每天做复习，读一读读物。`
              : `这是 S${stage} 目前上线的最后一课，后面的课正在制作。这段时间每天做复习${stage === 2 ? '，读一读故事' : ''}。`}
          </p>
        )}
        {gateNext && !gateCleared && (
          <p className="muted">
            S{stage} 的课都学完了。下一步是 S{stage} 关卡，约 {test.minutes || gate.minutes} 分钟。
            {retestAt
              ? `${formatShortDate(retestAt)} 起可以重测，这几天先做复习。`
              : '建议明天先做复习，再去参加。'}
          </p>
        )}
        {gatePassed && (
          <p className="muted">
            S{stage} 的课都学完了，S{stage} 关卡你也已经通过。{stage === 3 ? 'S4 正在制作，这段时间每天做复习、读一篇读物。' : ''}
          </p>
        )}
        {quizNext && (
          <p className="muted">
            第 {quiz.unit} 单元学完了。有一个约 {quiz.minutes || 10} 分钟的单元小测，选做，不影响往下学
            {quizSt.canRetestAt ? `，${formatShortDate(quizSt.canRetestAt)} 起可以重测。` : '，建议明天先复习再做。'}
          </p>
        )}
        {(lesson.canDo || []).length > 0 && (
          <div className="lesson-summary__cando">
            <p className="lesson__cando-title">现在你能：</p>
            <ul>
              {lesson.canDo.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="lesson-summary__actions">
        <Link to="/" className="btn btn--primary btn--block">
          回到今日任务
        </Link>
        {reader && (
          <Link to={`/reader/${reader.id}`} className="btn btn--block">
            {stage === 2 ? '读故事' : stage === 3 ? `读${READER_KIND_ZH[reader.kind] || '读物'}` : '读一篇读物'}：{reader.titleEn}
          </Link>
        )}
        {task && (
          <Link to={`/write/${task.id}`} className="btn btn--block">
            {task.kind === 'email' ? '写一封邮件' : `写一篇${KIND_ZH[task.kind] || '短文'}`}：{task.titleZh}
          </Link>
        )}
        {quizNext && !quizSt.canRetestAt && (
          <Link to={`/test/${quiz.id}`} className="btn btn--block">
            看第 {quiz.unit} 单元小测
          </Link>
        )}
        {after ? (
          <Link to={`/lesson/${after.id}`} className="btn btn--block">
            下一课：{after.titleZh}
          </Link>
        ) : gateNext && !gateCleared ? (
          <Link to={`/test/${gate.id}`} className="btn btn--block">
            去看 S{stage} 关卡
          </Link>
        ) : (
          <Link to="/map" className="btn btn--block">
            看学习地图
          </Link>
        )}
        <button type="button" className="btn btn--ghost btn--block" onClick={onRestart}>
          再练一遍 C 日练习
        </button>
      </div>
    </div>
  )
}
