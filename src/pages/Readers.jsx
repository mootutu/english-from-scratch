// #/reader (list of S1 graded readers by unit) and #/reader/:id (read one, then 3 questions).
// Content: content/s1/readers/rNN.json (content/README.md, M2b additions). Progress: lib/readers.js.
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { IconBack } from '../components/Icons'
import PageHero from '../components/PageHero'
import NextButton from '../components/lesson/NextButton'
import ReaderQuiz from '../components/reader/ReaderQuiz'
import ReaderText from '../components/reader/ReaderText'
import { s1LessonsById, s1Readers, s1ReadersById } from '../content'
import { stopAll } from '../lib/audio'
import { s1Unlocked } from '../lib/learning'
import { focusQuietly, scrollBehavior } from '../lib/motion'
import { completeReader, readerStatus } from '../lib/readers'
import { useStore } from '../lib/storage'
import './Readers.css'

/** "01" from s1-r01 (falls back to the order). */
function readerNo(r) {
  const m = /r(\d+)$/.exec(r.id)
  return m ? m[1] : String(r.order).padStart(2, '0')
}

function lessonTitle(r) {
  return s1LessonsById[r.afterLessonId]?.titleZh || null
}

function lockedText(r) {
  const t = lessonTitle(r)
  return t ? `学完《${t}》后打开` : '学完对应的课后打开'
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
  const reader = s1ReadersById[id]
  if (!reader) return <ReaderNotFound />
  return <ReaderPage key={reader.id} reader={reader} />
}

/* ------------------------------------------------------------------ list */

function ReaderList() {
  const [progress] = useStore((s) => s.progress)
  const units = [...new Set(s1Readers.map((r) => r.unit))].sort((a, b) => a - b)
  const done = s1Readers.filter((r) => readerStatus(r.id, progress) === 'done').length

  return (
    <>
      <PageHero
        eyebrow="S1 · READERS"
        title="Readers"
        titleZh="读物"
        lead="每个单元两篇小短文，用你学过的词写成，只有几个新词。学完对应的课就会打开，读完做 3 道小题。"
      />
      <div className="container readers">
        {!s1Unlocked(progress) && s1Readers.length > 0 && (
          <div className="notice readers__notice">
            <p>通过 S0 关卡后，读物会跟着 S1 的课一篇篇打开。下面可以先看看有哪些。</p>
          </div>
        )}

        {s1Readers.length === 0 ? (
          <p className="muted">读物正在制作，做好后会出现在这里。</p>
        ) : (
          <>
            <p className="mono muted readers__count">
              已读 {done} / {s1Readers.length} 篇
            </p>
            <div className="readers__units">
              {units.map((u) => (
                <section className="readers-unit" key={u} aria-labelledby={`readers-unit-${u}`}>
                  <h2 className="readers-unit__title" id={`readers-unit-${u}`}>
                    第 {u} 单元
                    <span className="mono muted readers-unit__count">Unit {u}</span>
                  </h2>
                  <ul className="entry-list">
                    {s1Readers
                      .filter((r) => r.unit === u)
                      .map((r) => (
                        <ReaderRow key={r.id} reader={r} status={readerStatus(r.id, progress)} rec={progress.readers?.[r.id]} />
                      ))}
                  </ul>
                </section>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  )
}

function ReaderRow({ reader: r, status, rec }) {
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
          <span className="entry__meta">{r.titleZh}</span>
          {status === 'locked' && <span className="readers-row__lock">{lockedText(r)}</span>}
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
    <PageHero eyebrow="S1 · 读物" title="找不到这篇读物" lead="链接里的编号可能写错了。可以从读物列表里找。">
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
        <div className="eyebrow">S1 · 读物 {readerNo(reader)}</div>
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
    const lesson = s1LessonsById[reader.afterLessonId]
    const gate = !s1Unlocked(progress)
    return (
      <div className="container reader-page">
        <div className="reading">
          <ReaderHead reader={reader} rec={rec} />
          <div className="notice reader-page__locked">
            <p>
              这篇读物{lockedText(reader)}。
              {gate
                ? '先通过 S0 关卡，S1 的课会按顺序打开。'
                : '它用的是那一课和之前学过的词，先学完再读，会轻松很多。'}
            </p>
          </div>
          <div className="btn-row readers-hero__actions">
            {gate ? (
              <Link to="/test/test_s0" className="btn btn--primary">
                去做 S0 关卡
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
  const [phase, setPhase] = useState('read') // 'read' | 'quiz' | 'done'
  const [run, setRun] = useState(0) // bump to answer the questions again
  const [result, setResult] = useState(null) // { correct, total, prevBest }
  const [startedAt] = useState(() => Date.now())
  const sinceRef = useRef(null) // last time minutes were logged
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
    completeReader(reader.id, { score: total ? correct / total : null, minutes })
    setResult({ correct, total, prevBest })
    setPhase('done')
  }

  function again() {
    stopSounds()
    setResult(null)
    setRun((n) => n + 1)
    setPhase('quiz')
  }

  const words = wordCount(reader)
  const lesson = s1LessonsById[reader.afterLessonId]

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
          <p className="muted reader-section__lead">先听一遍或自己读一遍，不懂的新词点一下。中文可以先藏起来，读完再对。</p>
          <ReaderText reader={reader} defaultZh stopRef={textStopRef} />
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
  const idx = s1Readers.findIndex((r) => r.id === reader.id)
  const next = s1Readers[idx + 1] || null
  const nextStatus = next ? readerStatus(next.id, progress) : null
  const { correct, total, prevBest } = result
  const prevFrac = scoreFraction(prevBest, total)
  const improvedOrSame = prevBest == null || correct / total >= prevBest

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
                ? '全部答对，这篇你读懂了。'
                : '没答对的题，回到上面的短文里找一找对应的那一句，再读一遍。'}
            </p>
            {!improvedOrSame && prevFrac && <p className="muted">之前最好是 {prevFrac}，记录里保留最好的那次。</p>}
          </>
        )}
        {next && nextStatus === 'locked' && (
          <p className="muted">
            下一篇《{next.titleZh}》{lockedText(next)}。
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
