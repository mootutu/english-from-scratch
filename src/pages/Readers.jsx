// #/reader (S1 graded readers, S2 series stories and S3 readers, by stage and unit) and #/reader/:id
// (read one, then the comprehension questions). Content: content/s1/readers/rNN.json,
// content/s2/stories/stNN.json, content/s3/readers/rNN.json (content/README.md, M2b, M3a and M4a
// additions; S3 emails and notices show their header above the text). Progress and exposure: lib/readers.js.
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { IconBack } from '../components/Icons'
import PageHero from '../components/PageHero'
import NextButton from '../components/lesson/NextButton'
import ReaderHeader from '../components/reader/ReaderHeader'
import ReaderQuiz from '../components/reader/ReaderQuiz'
import ReaderText from '../components/reader/ReaderText'
import { allLessonsById, allReadersById, s2Stories, s3Readers } from '../content'
import { stopAll } from '../lib/audio'
import { focusQuietly, scrollBehavior } from '../lib/motion'
import {
  completeReader,
  READER_KIND_ZH,
  readerStage,
  readerStageOpen,
  readersForStage,
  readerStatus,
} from '../lib/readers'
import { useScaffoldMode } from '../lib/scaffold'
import { useStore } from '../lib/storage'
import './Readers.css'

/** "01" from s1-r01 / s2-st01 (falls back to the order). */
function readerNo(r) {
  const m = /(?:r|st)(\d+)$/.exec(r.id)
  return m ? m[1] : String(r.order).padStart(2, '0')
}

/** 读物 for S1 readers, 故事 for S2 stories, the kind for S3 readers (邮件, 通知, 人物, 故事, 短文). */
const noun = (r) => {
  const stage = readerStage(r)
  if (stage === 3) return READER_KIND_ZH[r.kind] || '读物'
  return stage === 2 ? '故事' : '读物'
}

function lessonTitle(r) {
  return allLessonsById[r.afterLessonId]?.titleZh || null
}

/** What opens a locked reader: the stage gate (when still closed) and its lesson. */
function lockedText(r, progress) {
  const t = lessonTitle(r)
  const lesson = t ? `学完《${t}》` : '学完对应的课'
  const stage = readerStage(r)
  if (progress && !readerStageOpen(r, progress)) return `通过 S${stage - 1} 关卡、${lesson}后打开`
  return `${lesson}后打开`
}

const wordCount = (r) => (r.sentences || []).reduce((n, s) => n + String(s.en || '').trim().split(/\s+/).filter(Boolean).length, 0)

/** "2/3" from a stored 0..1 score, or null when there is none. */
function scoreFraction(score, total) {
  if (score == null || !total) return null
  return `${Math.round(score * total)}/${total}`
}

export default function Readers() {
  const { id } = useParams()
  if (id === undefined) return <ReaderList />
  const reader = allReadersById[id]
  if (!reader) return <ReaderNotFound />
  return <ReaderPage key={reader.id} reader={reader} />
}

/* ------------------------------------------------------------------ list */

const STAGES = [
  {
    stage: 1,
    title: 'S1 读物',
    en: 'Readers',
    gate: '通过 S0 关卡后，读物会跟着 S1 的课一篇篇打开。下面可以先看看有哪些。',
  },
  {
    stage: 2,
    title: 'S2 连载故事',
    en: 'Stories',
    gate: '通过 S1 关卡后，故事会跟着 S2 的课一集集打开。下面可以先看看有哪些。',
  },
  {
    stage: 3,
    title: 'S3 读物',
    en: 'Emails, notices & stories',
    gate: '通过 S2 关卡后，读物会跟着 S3 的课一篇篇打开。下面可以先看看有哪些。',
  },
]

function ReaderList() {
  const [progress] = useStore((s) => s.progress)
  const hasS2 = s2Stories.length > 0
  const hasS3 = s3Readers.length > 0
  const stages = STAGES.filter((st) => readersForStage(st.stage).length > 0)

  return (
    <>
      <PageHero
        eyebrow={hasS3 ? 'S1 – S3 · READERS' : hasS2 ? 'S1 – S2 · READERS' : 'S1 · READERS'}
        title="Readers"
        titleZh="读物"
        lead={
          hasS3
            ? '用你学过的词写成的短文，只有几个新词。S1 每个单元两篇小短文，S2 是一个连续的故事，S3 有邮件、通知、人物小传、短文和故事的续篇。学完对应的课就会打开，读完做几道小题。'
            : hasS2
            ? '用你学过的词写成的短文，只有几个新词。S1 每个单元两篇小短文，S2 是一个连续的故事。学完对应的课就会打开，读完做几道小题。'
            : '每个单元两篇小短文，用你学过的词写成，只有几个新词。学完对应的课就会打开，读完做 3 道小题。'
        }
      />
      <div className="container readers">
        {stages.length === 0 ? (
          <p className="muted">读物正在制作，做好后会出现在这里。</p>
        ) : (
          stages.map((st) => (
            <StageSection key={st.stage} meta={st} progress={progress} showHeading={stages.length > 1} />
          ))
        )}
      </div>
    </>
  )
}

function StageSection({ meta, progress, showHeading }) {
  const list = readersForStage(meta.stage)
  const units = [...new Set(list.map((r) => r.unit))].sort((a, b) => a - b)
  const done = list.filter((r) => readerStatus(r.id, progress) === 'done').length
  const open = list.length > 0 && readerStageOpen(list[0], progress)
  const headingId = `readers-stage-${meta.stage}`
  const UnitTitle = showHeading ? 'h3' : 'h2'
  const unitNoun = meta.stage === 2 ? '集' : '篇'

  return (
    <section className="readers-stage" aria-labelledby={showHeading ? headingId : undefined}>
      {showHeading && (
        <h2 className="readers-stage__title" id={headingId}>
          {meta.title}
          <span className="mono muted readers-stage__en">{meta.en}</span>
        </h2>
      )}
      {!open && (
        <div className="notice readers__notice">
          <p>{meta.gate}</p>
        </div>
      )}
      <p className="mono muted readers__count">
        已读 {done} / {list.length} {unitNoun}
      </p>
      <div className="readers__units">
        {units.map((u) => (
          <section className="readers-unit" key={u} aria-labelledby={`readers-unit-${meta.stage}-${u}`}>
            <UnitTitle className="readers-unit__title" id={`readers-unit-${meta.stage}-${u}`}>
              {showHeading ? `S${meta.stage} ` : ''}第 {u} 单元
              <span className="mono muted readers-unit__count">Unit {u}</span>
            </UnitTitle>
            <ul className="entry-list">
              {list
                .filter((r) => r.unit === u)
                .map((r) => (
                  <ReaderRow
                    key={r.id}
                    reader={r}
                    status={readerStatus(r.id, progress)}
                    rec={progress.readers?.[r.id]}
                    progress={progress}
                  />
                ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  )
}

function ReaderRow({ reader: r, status, rec, progress }) {
  const total = (r.questions || []).length
  const frac = scoreFraction(rec?.score, total)
  return (
    <li>
      <Link to={`/reader/${r.id}`} className={`entry readers-row ${status === 'locked' ? 'is-locked' : ''}`}>
        <span className="entry__index">{readerNo(r)}</span>
        <span className="readers-row__text">
          <span className="entry__title" lang="en">
            {r.titleEn}
          </span>
          <span className="entry__meta">
            {r.episode ? `第 ${r.episode} 集 · ` : readerStage(r) === 3 && READER_KIND_ZH[r.kind] ? `${READER_KIND_ZH[r.kind]} · ` : ''}
            {r.titleZh}
          </span>
          {status === 'locked' && <span className="readers-row__lock">{lockedText(r, progress)}</span>}
        </span>
        {status === 'done' && <span className="chip chip--ok readers-row__chip">{frac ? `已读 · ${frac}` : '已读'}</span>}
        {status === 'open' && <span className="chip chip--accent readers-row__chip">可以读</span>}
        {status === 'locked' && <span className="sr-only">（未打开）</span>}
      </Link>
    </li>
  )
}

/* ------------------------------------------------------------------ not found */

function ReaderNotFound() {
  return (
    <PageHero eyebrow="读物" title="找不到这篇读物" lead="链接里的编号可能写错了。可以从读物列表里找。">
      <div className="btn-row readers-hero__actions">
        <Link to="/reader" className="btn btn--primary">
          看全部读物
        </Link>
        <Link to="/" className="btn">
          回到今日任务
        </Link>
      </div>
    </PageHero>
  )
}

/* ------------------------------------------------------------------ one reader */

function ReaderHead({ reader, rec }) {
  const total = (reader.questions || []).length
  const frac = scoreFraction(rec?.score, total)
  const stage = readerStage(reader)
  return (
    <>
      <div className="reader-page__top">
        <Link to="/reader" className="reader-page__back">
          <IconBack width={18} height={18} />
          <span>全部读物</span>
        </Link>
        {rec?.doneAt && <span className="chip chip--ok">{frac ? `已读 · 最好 ${frac}` : '已读'}</span>}
      </div>
      <header className="reader-page__head">
        <div className="eyebrow">
          S{stage} · {noun(reader)} {readerNo(reader)}
          {reader.episode ? ` · 第 ${reader.episode} 集` : ''}
        </div>
        <h1 className="reader-page__title" lang="en">
          {reader.titleEn}
        </h1>
        <p className="reader-page__zh">{reader.titleZh}</p>
      </header>
    </>
  )
}

function ReaderPage({ reader }) {
  const [progress] = useStore((s) => s.progress)
  const status = readerStatus(reader.id, progress)
  const rec = progress.readers?.[reader.id]

  if (status === 'locked') {
    const lesson = allLessonsById[reader.afterLessonId]
    const stage = readerStage(reader)
    const gate = !readerStageOpen(reader, progress)
    return (
      <div className="container reader-page">
        <div className="reading">
          <ReaderHead reader={reader} rec={rec} />
          <div className="notice reader-page__locked">
            <p>
              这篇{noun(reader)}{lockedText(reader, progress)}。
              {gate
                ? `先通过 S${stage - 1} 关卡，S${stage} 的课会按顺序打开。`
                : '它用的是那一课和之前学过的词，先学完再读，会轻松很多。'}
            </p>
          </div>
          <div className="btn-row readers-hero__actions">
            {gate ? (
              <Link to={`/test/test_s${stage - 1}`} className="btn btn--primary">
                去做 S{stage - 1} 关卡
              </Link>
            ) : (
              lesson && (
                <Link to={`/lesson/${lesson.id}`} className="btn btn--primary">
                  去学《{lesson.titleZh}》
                </Link>
              )
            )}
            <Link to="/reader" className="btn">
              看全部读物
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return <ReaderRun reader={reader} rec={rec} progress={progress} />
}

function ReaderRun({ reader, rec, progress }) {
  const questions = reader.questions || []
  const stage = readerStage(reader)
  // 中文支架 (settings.scaffold): whether the Chinese starts shown decides the lead text below.
  const zhShown = useScaffoldMode(stage) === 'zh'
  const [phase, setPhase] = useState('read') // 'read' | 'quiz' | 'done'
  const [run, setRun] = useState(0) // bump to answer the questions again
  const [result, setResult] = useState(null) // { correct, total, prevBest, exposed }
  const [startedAt] = useState(() => Date.now())
  const sinceRef = useRef(null) // last time minutes were logged
  const exposedRef = useRef(null) // words whose items got an exposure on this visit (counted once per reading)
  const quizHeadRef = useRef(null)
  const doneHeadRef = useRef(null)
  const firstRef = useRef(true)
  const textStopRef = useRef(null) // stops ReaderText's 全文朗读 (it stays mounted through the quiz)

  /** Stop every sound, the play-all loop of the text included (stopAll() alone misses its gaps). */
  function stopSounds() {
    if (textStopRef.current) textStopRef.current()
    else stopAll()
  }

  // New phase: bring its heading into view and give it focus (the button that moved us on is gone).
  useEffect(() => {
    if (firstRef.current) {
      firstRef.current = false
      return
    }
    const el = phase === 'quiz' ? quizHeadRef.current : phase === 'done' ? doneHeadRef.current : null
    if (!el) return
    const header = document.querySelector('.site-header')?.offsetHeight || 0
    const top = el.getBoundingClientRect().top + window.scrollY - header - 16
    window.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior() })
    focusQuietly(el)
  }, [phase, run])

  function startQuiz() {
    stopSounds()
    if (!questions.length) {
      finish({ correct: 0, total: 0 })
      return
    }
    setPhase('quiz')
  }

  function finish({ correct, total }) {
    const now = Date.now()
    const minutes = Math.round(Math.min(60, (now - (sinceRef.current ?? startedAt)) / 60000) * 10) / 10
    sinceRef.current = now
    const prevBest = progress.readers?.[reader.id]?.score ?? null
    // Answering the questions again on this visit is not a new reading: exposure counts once.
    const first = exposedRef.current == null
    const res = completeReader(reader.id, { score: total ? correct / total : null, minutes, countExposure: first })
    if (first) exposedRef.current = res?.exposedWords || 0
    setResult({ correct, total, prevBest, exposed: exposedRef.current })
    setPhase('done')
  }

  function again() {
    stopSounds()
    setResult(null)
    setRun((n) => n + 1)
    setPhase('quiz')
  }

  const words = wordCount(reader)
  const lesson = allLessonsById[reader.afterLessonId]

  return (
    <div className="container reader-page">
      <div className="reading">
        <ReaderHead reader={reader} rec={rec} />
        <p className="muted reader-page__meta">
          <span className="mono">{words}</span> 词 · <span className="mono">{(reader.glossary || []).length}</span> 个新词
          {questions.length > 0 && (
            <>
              {' '}
              · <span className="mono">{questions.length}</span> 道理解题
            </>
          )}
          {lesson && <> · 配合《{lesson.titleZh}》</>}
        </p>

        <section className="reader-section" aria-labelledby="reader-text-title">
          <h2 className="reader-section__title" id="reader-text-title">
            读一读
          </h2>
          <p className="muted reader-section__lead">
            {!zhShown
              ? '先听一遍或自己读一遍。中文默认藏起来，先试着只看英文，实在卡住再打开。不认识的词点一下。'
              : '先听一遍或自己读一遍，不懂的词点一下。中文可以先藏起来，读完再对。'}
          </p>
          <ReaderHeader reader={reader} />
          <ReaderText reader={reader} stage={stage} stopRef={textStopRef} />
        </section>

        {phase === 'read' && (
          <NextButton label={questions.length ? `读完了，做 ${questions.length} 道理解题` : '读完了'} onClick={startQuiz} />
        )}

        {phase === 'quiz' && (
          <section className="reader-section reader-section--quiz" aria-labelledby="reader-quiz-title">
            <h2 className="reader-section__title" id="reader-quiz-title" ref={quizHeadRef} tabIndex={-1}>
              理解题
            </h2>
            <p className="muted reader-section__lead">答案都在上面的短文里，可以随时往上翻着看。</p>
            <ReaderQuiz key={run} questions={questions} onFinish={finish} headingRef={quizHeadRef} onStopSounds={stopSounds} />
          </section>
        )}

        {phase === 'done' && result && (
          <ReaderFinish reader={reader} result={result} progress={progress} headRef={doneHeadRef} onAgain={again} />
        )}
      </div>
    </div>
  )
}

function ReaderFinish({ reader, result, progress, headRef, onAgain }) {
  const list = readersForStage(readerStage(reader))
  const idx = list.findIndex((r) => r.id === reader.id)
  const next = list[idx + 1] || null
  const nextStatus = next ? readerStatus(next.id, progress) : null
  const { correct, total, prevBest, exposed } = result
  const prevFrac = scoreFraction(prevBest, total)
  const improvedOrSame = prevBest == null || correct / total >= prevBest
  const kind = noun(reader)

  return (
    <section className="reader-section reader-finish" aria-labelledby="reader-finish-title">
      <div className="card reader-finish__card">
        <h2 className="reader-finish__title" id="reader-finish-title" ref={headRef} tabIndex={-1}>
          读完了
        </h2>
        <p className="reader-finish__lead">《{reader.titleZh}》读完了。</p>
        {total > 0 && (
          <>
            <p className="reader-finish__score">
              {total} 道题答对 <span className="mono">{correct}</span> 道
              <span className="mono muted">（{Math.round((correct / total) * 100)}%）</span>
            </p>
            <p className="muted">
              {correct === total
                ? `全部答对，这篇${kind}你读懂了。`
                : '没答对的题，回到上面的短文里找一找对应的那一句，再读一遍。'}
            </p>
            {!improvedOrSame && prevFrac && <p className="muted">之前最好是 {prevFrac}，记录里保留最好的那次。</p>}
          </>
        )}
        {exposed > 0 && (
          <p className="muted">
            这篇里有 <span className="mono">{exposed}</span> 个你在复习的词，这次各记一次「在文章里见过」。
          </p>
        )}
        {next && nextStatus === 'locked' && (
          <p className="muted">
            下一篇《{next.titleZh}》{lockedText(next, progress)}。
          </p>
        )}
      </div>
      <div className="reader-finish__actions">
        <Link to="/" className="btn btn--primary btn--block">
          回到今日任务
        </Link>
        {next && nextStatus !== 'locked' && (
          <Link to={`/reader/${next.id}`} className="btn btn--block">
            下一篇：{next.titleZh}
          </Link>
        )}
        <Link to="/reader" className="btn btn--block">
          看全部读物
        </Link>
        {total > 0 && (
          <button type="button" className="btn btn--ghost btn--block" onClick={onAgain}>
            再做一遍题目
          </button>
        )}
      </div>
    </section>
  )
}
