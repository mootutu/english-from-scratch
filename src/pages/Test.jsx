// #/test/:id — stage gate (content/tests/*.json, lib/gates.js).
// Intro → one question at a time (no right/wrong shown, only 已作答) → result.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AudioButton from '../components/AudioButton'
import SpellTiles from '../components/exercises/SpellTiles'
import { IconArrow, IconBack, IconSnail, IconSpeaker } from '../components/Icons'
import PageHero from '../components/PageHero'
import { itemById, lessons, s1Lessons, testsById } from '../content'
import { isSilent, playAudio, stopAll } from '../lib/audio'
import { useCanSpeak } from '../lib/capability'
import { buildTest, formatGateDate, recordAttempt, scoreTest, softUnlock, testStatus } from '../lib/gates'
import { focusQuietly, scrollBehavior } from '../lib/motion'
import { getState, logActivity, useStore } from '../lib/storage'
import './Test.css'

const pct = (x) => Math.round((x || 0) * 100)

/** Pass rule in words, e.g. "总分 ≥ 80%，并且「最小对立词听辨」≥ 70%". */
function passRuleText(test) {
  const parts = [`总分 ≥ ${pct(test.passTotal)}%`]
  for (const s of test.sections) if (s.passSub != null) parts.push(`「${s.titleZh}」≥ ${pct(s.passSub)}%`)
  return parts.join('，并且')
}

function typeLabel(q) {
  if (q.type === 'read-abc') return '看词选读音'
  if (q.type === 'spell') return '听音拼词'
  if (q.skill === 'letter-sound') return '听音选字母'
  if (q.skill === 'pairs') return '最小对立词'
  if (q.skill === 'chunk-meaning') return '听音选意思'
  return '听力'
}

/* ------------------------------------------------------------------ page */

export default function Test() {
  const { id } = useParams()
  const test = testsById[id]
  if (!test) {
    return (
      <PageHero eyebrow="GATE" title="找不到这个关卡" lead="链接里的关卡编号可能写错了。可以从拼读课列表进入 S0 关卡。">
        <div className="btn-row test-hero__actions">
          <Link to="/phonics" className="btn btn--primary">
            回到拼读课列表
          </Link>
          <Link to="/" className="btn">
            回到今日任务
          </Link>
        </div>
      </PageHero>
    )
  }
  return <Gate key={test.id} test={test} />
}

// A run in progress is kept in sessionStorage, so a mis-tap on a link, a reload or iOS reloading
// a background tab doesn't throw away the answers: the intro then offers to continue.
const runKey = (testId) => `efs:test-run:${testId}`

function loadRun(testId) {
  try {
    const raw = sessionStorage.getItem(runKey(testId))
    const run = raw ? JSON.parse(raw) : null
    if (!run || run.v !== 1 || !run.built?.sections?.length) return null
    const total = run.built.sections.reduce((n, s) => n + (s.questions?.length || 0), 0)
    if (!total || !(run.idx >= 0 && run.idx < total)) return null
    return { ...run, total }
  } catch {
    return null
  }
}

function saveRun(testId, run) {
  try {
    if (run) sessionStorage.setItem(runKey(testId), JSON.stringify({ v: 1, ...run }))
    else sessionStorage.removeItem(runKey(testId))
  } catch {
    /* private mode / quota: the run just won't survive leaving the page */
  }
}

function Gate({ test }) {
  const [phase, setPhase] = useState('intro') // 'intro' | 'run' | 'result'
  const [built, setBuilt] = useState(null)
  const [answers, setAnswers] = useState({})
  const [idx, setIdx] = useState(0)
  const [result, setResult] = useState(null)
  const [savedRun, setSavedRun] = useState(() => loadRun(test.id))
  const startedRef = useRef(0)
  const rootRef = useRef(null)
  const mountedRef = useRef(false)
  const [progress] = useStore((s) => s.progress)
  const status = testStatus(test.id, progress)

  const flat = useMemo(
    () =>
      built
        ? built.sections.flatMap((section, si) => section.questions.map((q, qi) => ({ q, si, qi, section })))
        : [],
    [built],
  )

  useEffect(() => () => stopAll(), [])

  // While running: keep the run, hide the tab bar (Layout CSS), and ask before closing the tab.
  useEffect(() => {
    if (phase === 'run' && built) saveRun(test.id, { built, answers, idx, startedAt: startedRef.current })
  }, [phase, built, answers, idx, test.id])

  useEffect(() => {
    if (phase !== 'run') return undefined
    document.body.classList.add('is-test-running')
    const onBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      document.body.classList.remove('is-test-running')
      window.removeEventListener('beforeunload', onBeforeUnload)
    }
  }, [phase])

  // The button that moved us on is gone: go to the top and focus the new heading.
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    window.scrollTo({ top: 0, behavior: scrollBehavior() })
    const root = rootRef.current
    const el = root?.querySelector('[data-focus-title]') || root?.querySelector('.page-hero__title')
    if (el && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
    focusQuietly(el)
  }, [phase, idx])

  function start() {
    stopAll()
    saveRun(test.id, null)
    setSavedRun(null)
    setBuilt(buildTest(test.id, getState()))
    setAnswers({})
    setIdx(0)
    setResult(null)
    startedRef.current = Date.now()
    setPhase('run')
  }

  function resume() {
    if (!savedRun) return
    stopAll()
    setBuilt(savedRun.built)
    setAnswers(savedRun.answers || {})
    setIdx(savedRun.idx)
    setResult(null)
    startedRef.current = savedRun.startedAt || Date.now()
    setSavedRun(null)
    setPhase('run')
  }

  function quit() {
    if (!window.confirm('退出后，这次的作答不会保存。确定退出吗？')) return
    stopAll()
    saveRun(test.id, null)
    setBuilt(null)
    setPhase('intro')
  }

  function finish(finalAnswers) {
    saveRun(test.id, null)
    const r = scoreTest(test.id, built, finalAnswers)
    recordAttempt(test.id, r)
    const minutes = Math.min(40, (Date.now() - startedRef.current) / 60000)
    logActivity({ minutes: Math.round(minutes * 10) / 10 })
    setResult(r)
    setPhase('result')
  }

  function next() {
    stopAll()
    if (idx < flat.length - 1) setIdx(idx + 1)
    else finish(answers)
  }

  return (
    <div ref={rootRef}>
      {phase === 'intro' && (
        <Intro test={test} status={status} progress={progress} onStart={start} savedRun={savedRun} onResume={resume} />
      )}
      {phase === 'run' && flat.length > 0 && (
        <Run
          built={built}
          flat={flat}
          idx={idx}
          answers={answers}
          onAnswer={(qid, value) =>
            setAnswers((a) => {
              const next = { ...a }
              // null: the answer was taken back (a spelling slot emptied again).
              if (value == null) delete next[qid]
              else next[qid] = { value }
              return next
            })
          }
          onSkip={(qid) => setAnswers((a) => ({ ...a, [qid]: { skipped: true } }))}
          onNext={next}
          onQuit={quit}
        />
      )}
      {phase === 'run' && flat.length === 0 && (
        <div className="container">
          <div className="reading test-run">
            <p className="muted">这次没能生成题目，可能是课程内容不完整。请稍后再试。</p>
            <button type="button" className="btn" onClick={() => setPhase('intro')}>
              返回
            </button>
          </div>
        </div>
      )}
      {phase === 'result' && result && <Result test={test} result={result} status={status} onAgain={start} />}
    </div>
  )
}

/* ------------------------------------------------------------------ intro */

function GateActions({ test, status, onStart, savedRun, onResume }) {
  const firstS1 = s1Lessons[0]
  const [unlockNote, setUnlockNote] = useState('')
  const rowRef = useRef(null)
  return (
    <>
      <div className="btn-row test-actions" ref={rowRef}>
        {savedRun && (
          <button type="button" className="btn btn--primary" onClick={onResume}>
            继续上次的测试（第 {savedRun.idx + 1} / {savedRun.total} 题）
            <IconArrow width={18} height={18} />
          </button>
        )}
        {status.canRetestAt ? (
          !savedRun && (
            <button type="button" className="btn btn--primary" disabled>
              {formatGateDate(status.canRetestAt)} 起可以重测
            </button>
          )
        ) : savedRun ? (
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (window.confirm('重新开始后，上次没做完的作答会丢掉。确定重新开始吗？')) onStart()
            }}
          >
            重新开始
          </button>
        ) : (
          <button type="button" className="btn btn--primary" onClick={onStart}>
            {status.passed ? '再测一次（练习）' : status.attempts ? '重测' : '开始测试'}
            <IconArrow width={18} height={18} />
          </button>
        )}
        {status.canSoftUnlock && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (!softUnlock(test.id)) return
              setUnlockNote('S1 已经打开。记得以后回来重测。')
              // The button is gone: focus the new 去 S1 link.
              setTimeout(() => focusQuietly(rowRef.current?.querySelector('a')), 0)
            }}
          >
            先继续学 S1（以后再来重测）
          </button>
        )}
        {(status.passed || status.softUnlocked) && firstS1 && (
          <Link to={`/lesson/${firstS1.id}`} className="btn">
            去 S1 第 1 课
          </Link>
        )}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {unlockNote}
      </p>
      {unlockNote && <p className="test-note">{unlockNote}</p>}
    </>
  )
}

function StatusLine({ status }) {
  if (!status.attempts) return <span className="chip">未参加</span>
  return (
    <span className="test-status">
      {status.passed ? (
        <span className="chip chip--ok">已通过 · {formatGateDate(status.passedAt)}</span>
      ) : status.softUnlocked ? (
        <span className="chip chip--accent">已先进入 S1</span>
      ) : (
        <span className="chip chip--accent">还没通过</span>
      )}
      <span className="muted">
        参加 <span className="mono">{status.attempts}</span> 次 · 最好成绩 <span className="mono">{pct(status.best)}%</span>
      </span>
    </span>
  )
}

function Intro({ test, status, progress, onStart, savedRun, onResume }) {
  const canSpeak = useCanSpeak()
  const totalQ = test.sections.reduce((n, s) => n + s.count, 0)
  const phonicsDone = lessons.every((l) => progress.lessons[l.id]?.status === 'done')
  const rule = test.softUnlock

  return (
    <>
      <PageHero
        eyebrow={`GATE · STAGE ${test.stage}`}
        title={test.titleZh}
        lead={`约 ${test.minutes} 分钟，共 ${totalQ} 题。看看字母音、拼读、最小对立词和问候语是不是已经稳了。通过后进入 S1。`}
      >
        <div className="test-hero__status">
          <StatusLine status={status} />
        </div>
        <GateActions test={test} status={status} onStart={onStart} savedRun={savedRun} onResume={onResume} />
      </PageHero>

      <div className="container">
        <div className="reading">
          {!phonicsDone && !status.attempts && (
            <div className="notice test-block">
              <p>建议先学完 12 节拼读课再来。你也可以现在就试一试，看看哪里还要加强。</p>
            </div>
          )}
          {canSpeak === false && (
            <div className="notice notice--warn test-block">
              <p>
                这台设备没有英语发音。有录音的题照常做；需要语音合成的题（比如问候语）会跳过，不计分。换到 iPhone 的
                Safari 或电脑上的 Edge 可以做全部题目。
              </p>
            </div>
          )}

          <section className="section test-intro">
            <div className="section__head">
              <h2 className="section__title">测试内容</h2>
              <span className="mono muted">{test.sections.length} 部分</span>
            </div>
            <ol className="test-intro__sections">
              {test.sections.map((s, i) => (
                <li key={s.id} className="test-intro__section">
                  <span className="mono test-intro__index">{i + 1}</span>
                  <span className="test-intro__name">{s.titleZh}</span>
                  <span className="muted test-intro__meta">
                    {s.count} 题{s.passSub != null ? ` · 需要 ≥ ${pct(s.passSub)}%` : ''}
                    {status.subs?.[s.id] != null ? ` · 上次 ${pct(status.subs[s.id])}%` : ''}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="section test-intro">
            <div className="section__head">
              <h2 className="section__title">规则</h2>
            </div>
            <ul className="test-intro__rules">
              <li>通过标准：{passRuleText(test)}。</li>
              <li>一题一题做。做题时不显示对错，只显示「已作答」。声音可以重听。</li>
              <li>这台设备放不出声音的题会跳过，不计分。</li>
              <li>
                没通过也没关系：没答对的字母、词和对立词会马上加入复习，{test.retestDays} 天后可以重测。
              </li>
              {rule && (
                <li>
                  参加满 {rule.fails} 次、并且离第一次满 {rule.days} 天还没通过，可以选择先继续学 S1，以后再来重测。
                </li>
              )}
              <li>成绩只保存在这台设备的浏览器里，不会上传。</li>
            </ul>
            {!status.passed && status.attempts > 0 && status.canRetestAt && (
              <p className="muted">
                上次没通过。先做做复习，{formatGateDate(status.canRetestAt)} 起可以重测。
              </p>
            )}
            {!status.passed && !status.softUnlocked && !status.canSoftUnlock && status.fails > 0 && status.softUnlockAt && rule && (
              <p className="muted">
                {status.fails >= rule.fails
                  ? `${formatGateDate(status.softUnlockAt)} 以后，如果还没通过，可以选择先继续学 S1。`
                  : `再参加 ${rule.fails - status.fails} 次、并且到 ${formatGateDate(status.softUnlockAt)} 以后，如果还没通过，可以选择先继续学 S1。`}
              </p>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ run */

function Run({ built, flat, idx, answers, onAnswer, onSkip, onNext, onQuit }) {
  const { q, si, qi, section } = flat[idx]
  const answer = answers[q.id]
  const nextRef = useRef(null)
  const last = idx === flat.length - 1
  const fraction = idx / flat.length
  const skippedCount = Object.values(answers).filter((a) => a.skipped).length

  return (
    <div className="container test-run">
      <div className="reading">
        <div className="test-run__top">
          <button type="button" className="btn btn--ghost btn--sm test-run__quit" onClick={onQuit}>
            <IconBack width={16} height={16} />
            退出测试
          </button>
          <span className="mono muted">
            {idx + 1} / {flat.length}
          </span>
        </div>
        <div
          className="progress test-run__progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(fraction * 100)}
          aria-label="测试进度"
        >
          <div className="progress__bar" style={{ width: `${Math.max(3, fraction * 100)}%` }} />
        </div>

        <ol className="test-run__sections" aria-label="测试部分">
          {built.sections.map((s, i) => (
            <li
              key={s.id}
              className={`test-run__section ${i === si ? 'is-current' : ''} ${i < si ? 'is-done' : ''}`}
              aria-current={i === si ? 'step' : undefined}
            >
              <span className="mono">{i + 1}</span>
              <span className="test-run__section-name">{s.titleZh}</span>
            </li>
          ))}
        </ol>

        <div className="test-run__head">
          <h2 className="test-run__title" tabIndex={-1} data-focus-title>
            第 {si + 1} 部分：{section.titleZh}
            {/* Focused on every question: say which question it is, not only the section. */}
            <span className="sr-only">
              ，第 {qi + 1} / {section.questions.length} 题
            </span>
          </h2>
          <span className="mono muted test-run__count" aria-hidden="true">
            第 {qi + 1} / {section.questions.length} 题
          </span>
        </div>

        <QuestionCard
          key={q.id}
          q={q}
          answer={answer}
          onAnswer={(value, moveFocus) => {
            onAnswer(q.id, value)
            if (moveFocus) setTimeout(() => focusQuietly(nextRef.current), 0)
          }}
          onSkip={() => {
            onSkip(q.id)
            setTimeout(() => focusQuietly(nextRef.current), 0)
          }}
        />

        <p className={`test-run__answered ${answer ? 'is-on' : ''}`} role="status" aria-live="polite">
          {answer ? (answer.skipped ? '这题已跳过，不计分。' : '已作答') : ''}
        </p>

        <div className="test-run__nav">
          <button
            type="button"
            className="btn btn--primary btn--block"
            onClick={onNext}
            disabled={!answer}
            ref={nextRef}
          >
            {last ? '交卷，看结果' : '下一题'}
            <IconArrow width={18} height={18} />
          </button>
          {skippedCount > 0 && (
            <p className="muted test-run__skipped">已跳过 {skippedCount} 题（不计分）</p>
          )}
        </div>
      </div>
    </div>
  )
}

function QuestionCard({ q, answer, onAnswer, onSkip }) {
  const canSpeak = useCanSpeak()
  const silent = q.sounds.some((s) => isSilent(s, canSpeak))
  const [playing, setPlaying] = useState(null)
  const [failedPlays, setFailedPlays] = useState(0)
  const tokenRef = useRef(0)

  /** Play a sound. A failed play the learner asked for (not cut off by another) offers a skip. */
  async function play(sound, rate, which, { count = true } = {}) {
    tokenRef.current += 1
    const token = tokenRef.current
    setPlaying(which)
    let used = 'none'
    try {
      used = await playAudio({ audio: sound.audio, fallbackText: sound.fallbackText, rate })
    } catch {
      used = 'none'
    }
    if (tokenRef.current !== token) return
    setPlaying(null)
    if (used === 'none' && count) setFailedPlays((n) => n + 1)
  }

  // Play the sound once when a listening question opens, after the screen reader has had time
  // to announce the newly focused heading (the big button replays it any time).
  useEffect(() => {
    if (q.type !== 'listen-pick' || silent) return undefined
    const t = setTimeout(() => play(q.listen, undefined, 'normal', { count: false }), 900)
    return () => {
      clearTimeout(t)
      tokenRef.current += 1
      stopAll()
    }
    // Only on open; `silent` can flip once voices load, which must not replay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.id])

  const picked = answer && !answer.skipped ? answer.value : null

  if (answer?.skipped) {
    return (
      <div className="card test-q">
        <span className="chip test-q__type">{typeLabel(q)}</span>
        <p className="muted">这题已跳过，不计分。</p>
      </div>
    )
  }

  if (silent && !answer) {
    return (
      <div className="card test-q">
        <span className="chip test-q__type">{typeLabel(q)}</span>
        <p className="test-q__prompt">{q.prompt}</p>
        <div className="notice notice--warn">
          <p>这台设备放不出这题的声音，只能靠猜。这题跳过，不计分。</p>
        </div>
        <div className="btn-row">
          <button type="button" className="btn" onClick={onSkip}>
            没有发音，跳过这题（不计分）
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="card test-q">
      <span className="chip test-q__type">{typeLabel(q)}</span>

      {q.type === 'listen-pick' && (
        <>
          <p className="test-q__prompt">{q.prompt}</p>
          <div className="test-q__play">
            <button
              type="button"
              className={`test-q__big ${playing === 'normal' ? 'is-playing' : ''}`}
              onClick={() => play(q.listen, undefined, 'normal')}
              aria-label="再听一遍"
            >
              <IconSpeaker />
            </button>
            <button
              type="button"
              className={`test-q__slow ${playing === 'slow' ? 'is-playing' : ''}`}
              onClick={() => play(q.listen, 0.6, 'slow')}
              aria-label="慢速再听"
            >
              <IconSnail />
              <span>慢速</span>
            </button>
          </div>
          <div className={`test-q__options ${q.skill === 'chunk-meaning' ? 'test-q__options--zh' : ''}`} role="group" aria-label="选项">
            {q.options.map((o) => (
              <button
                type="button"
                key={o.id}
                className={`test-q__option ${picked === o.id ? 'is-picked' : ''}`}
                onClick={() => onAnswer(o.id, false)}
                aria-pressed={picked === o.id}
                lang={q.skill === 'chunk-meaning' ? undefined : 'en'}
              >
                {o.label}
              </button>
            ))}
          </div>
        </>
      )}

      {q.type === 'read-abc' && (
        <>
          <p className="test-q__prompt">{q.prompt}</p>
          <p className="test-q__word" lang="en">
            {q.word.en}
          </p>
          <div className="test-q__abc" role="group" aria-label={`${q.word.en} 的三个读音`}>
            {q.options.map((o) => (
              <div key={o.id} className={`test-q__abc-item ${picked === o.id ? 'is-picked' : ''}`}>
                <button
                  type="button"
                  className={`test-q__abc-play ${playing === o.id ? 'is-playing' : ''}`}
                  onClick={() => play(o, undefined, o.id)}
                  aria-label={`播放读音 ${o.label}`}
                >
                  <IconSpeaker />
                  <span className="mono">{o.label}</span>
                </button>
                <button
                  type="button"
                  className="btn btn--sm test-q__abc-pick"
                  onClick={() => onAnswer(o.id, false)}
                  aria-pressed={picked === o.id}
                  aria-label={`选读音 ${o.label}`}
                >
                  {picked === o.id ? `已选 ${o.label}` : `选 ${o.label}`}
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {q.type === 'spell' && (
        // The test shows no right/wrong: testMode keeps the spelling editable until 下一题.
        <div className="test-spell">
          <SpellTiles
            word={q.word}
            distractors={q.distractors}
            showMeaning
            testMode
            onResult={(_correct, attempt, confirmed) => onAnswer(attempt, confirmed)}
          />
          {answer && (
            <p className="muted test-q__spelled">
              你拼的是 <strong lang="en">{answer.value}</strong>。
            </p>
          )}
        </div>
      )}

      {failedPlays > 0 && !answer && (
        <div className="btn-row test-q__skip">
          <button type="button" className="btn btn--ghost btn--sm" onClick={onSkip}>
            听不到声音？跳过这题（不计分）
          </button>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ result */

function itemLabel(itemId) {
  const { kind, item } = itemById(itemId)
  if (!item) return itemId
  if (kind === 'letter') return `${item.upper} ${item.lower}`
  if (kind === 'pair') return `${item.a.en} / ${item.b.en}`
  return item.en
}

function WeakItem({ itemId }) {
  const { kind, item } = itemById(itemId)
  if (!item) return null
  return (
    <li className="test-weak__item">
      {kind === 'letter' && (
        <AudioButton audio={item.audioSound} text={item.example?.en} ariaLabel={`播放字母 ${item.lower} 的音`} />
      )}
      {kind === 'word' && <AudioButton audio={item.audio} text={item.say || item.en} ariaLabel={`播放 ${item.en}`} />}
      {kind === 'chunk' && <AudioButton audio={item.audio} text={item.say || item.en} ariaLabel={`播放 ${item.en}`} />}
      {kind === 'pair' && (
        <span className="test-weak__pair">
          <AudioButton audio={item.a.audio} text={item.a.en} ariaLabel={`播放 ${item.a.en}`} />
          <AudioButton audio={item.b.audio} text={item.b.en} ariaLabel={`播放 ${item.b.en}`} />
        </span>
      )}
      <span className="test-weak__label" lang="en">
        {itemLabel(itemId)}
      </span>
      <span className="muted test-weak__zh">
        {kind === 'pair' ? item.focusZh : kind === 'letter' ? item.sound : item.zh}
      </span>
    </li>
  )
}

function Result({ test, result, status, onAgain }) {
  const firstS1 = s1Lessons[0]
  const passed = result.passed
  const markOf = (s) => (s.passSub != null ? s.passSub : test.passTotal)
  const weakest = [...result.sections]
    .filter((s) => s.score != null)
    .sort((a, b) => a.score - markOf(a) - (b.score - markOf(b)))
    .slice(0, 3)
  const wrongBySection = (sectionId) => [
    ...new Set(result.details.filter((d) => d.sectionId === sectionId && d.status === 'wrong').map((d) => d.itemId)),
  ]
  const reasons = []
  if (result.tooManySkipped) reasons.push('跳过的题太多，这次的成绩不能判定通过。')
  if (result.total < test.passTotal) reasons.push(`总分 ${pct(result.total)}%，需要 ${pct(test.passTotal)}%。`)
  for (const s of result.sections) {
    if (s.passSub == null) continue
    if (s.score == null) reasons.push(`「${s.titleZh}」没有计分的题，需要重测。`)
    else if (s.score < s.passSub) reasons.push(`「${s.titleZh}」${pct(s.score)}%，需要 ${pct(s.passSub)}%。`)
  }
  const [unlockNote, setUnlockNote] = useState('')
  const actionsRef = useRef(null)

  return (
    <div className="container test-result">
      <div className="reading">
        <div className="eyebrow">{test.titleZh}</div>
        <h1 className="test-result__title" tabIndex={-1} data-focus-title>
          {passed ? '你通过了 S0 关卡' : '这次还没通过'}
        </h1>

        <div className="card test-result__score">
          <div className="test-result__total">
            <span className="test-result__pct mono">{pct(result.total)}%</span>
            <span className="muted">总分 · 通过线 {pct(test.passTotal)}%</span>
          </div>
          <p className="test-result__count">
            答对 <span className="mono">{result.correct}</span> / <span className="mono">{result.scored}</span> 题
          </p>
          {result.skipped > 0 && (
            <p className="muted test-result__skipped">
              有 {result.skipped} 题因为这台设备放不出声音被跳过，不计分。
            </p>
          )}
        </div>

        <section className="section test-result__sections">
          <h2 className="section__title">各部分成绩</h2>
          <ul className="test-result__list">
            {result.sections.map((s) => {
              const mark = markOf(s)
              const ok = s.score != null && s.score >= mark
              return (
                <li key={s.id} className="test-result__row">
                  <div className="test-result__row-head">
                    <span className="test-result__name">{s.titleZh}</span>
                    <span className="mono">{s.score == null ? '全部跳过' : `${pct(s.score)}%`}</span>
                  </div>
                  <div className="test-meter" aria-hidden="true">
                    <div className={`test-meter__bar ${ok ? 'is-ok' : ''}`} style={{ width: `${pct(s.score)}%` }} />
                    <div className="test-meter__mark" style={{ left: `${pct(mark)}%` }} />
                  </div>
                  <div className="test-result__row-foot muted">
                    <span>
                      {s.passSub != null ? `通过线 ${pct(mark)}%` : `参考线 ${pct(mark)}%`}
                      {s.scored > 0 && ` · 答对 ${s.correct} / ${s.scored}`}
                      {s.skipped > 0 && ` · 跳过 ${s.skipped}`}
                    </span>
                    {s.passSub != null && s.score != null && (
                      <span className={`chip ${ok ? 'chip--ok' : 'chip--accent'}`}>{ok ? '达标' : '未达标'}</span>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        {passed ? (
          <section className="section">
            <div className="notice test-block">
              <p>
                字母音、拼读和最小对立词的地基已经打好。S1 课程已经打开：从认识新朋友开始，每课分三天学完。
              </p>
            </div>
            <div className="test-result__actions">
              {firstS1 && (
                <Link to={`/lesson/${firstS1.id}`} className="btn btn--primary btn--block">
                  开始 S1 第 1 课：{firstS1.titleZh}
                  <IconArrow width={18} height={18} />
                </Link>
              )}
              <Link to="/map" className="btn btn--block">
                看学习地图
              </Link>
            </div>
          </section>
        ) : (
          <>
            {status.passed && (
              <div className="notice test-block">
                <p>你之前已经通过了这个关卡，S1 照常开放。这次的结果只用来找出要复习的内容。</p>
              </div>
            )}
            <section className="section">
              <h2 className="section__title">差在哪里</h2>
              <ul className="test-result__reasons">
                {reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </section>

            {weakest.length > 0 && (
              <section className="section">
                <h2 className="section__title">最需要加强的 {weakest.length} 个部分</h2>
                {weakest.map((s) => {
                  const items = wrongBySection(s.id)
                  return (
                    <div key={s.id} className="card test-weak">
                      <div className="test-weak__head">
                        <h3 className="test-weak__title">{s.titleZh}</h3>
                        <span className="mono muted">{pct(s.score)}%</span>
                      </div>
                      {items.length ? (
                        <ul className="test-weak__list">
                          {items.slice(0, 6).map((id) => (
                            <WeakItem key={id} itemId={id} />
                          ))}
                        </ul>
                      ) : (
                        <p className="muted">这一部分全部答对了。</p>
                      )}
                      {items.length > 6 && <p className="muted test-weak__more">还有 {items.length - 6} 个，复习里都会出现。</p>}
                    </div>
                  )
                })}
              </section>
            )}

            <section className="section">
              <h2 className="section__title">接下来</h2>
              {result.weakItemIds.length > 0 && (
                <p>
                  没答对的 <span className="mono">{result.weakItemIds.length}</span> 项内容（字母、词、对立词、句子）已经加入复习，现在就可以练。
                </p>
              )}
              {status.canRetestAt && <p className="muted">{formatGateDate(status.canRetestAt)} 起可以重测。这几天每天做完复习就好。</p>}
              <div className="test-result__actions" ref={actionsRef}>
                <Link to="/review" className="btn btn--primary btn--block">
                  去复习
                  <IconArrow width={18} height={18} />
                </Link>
                {status.canRetestAt ? (
                  <button type="button" className="btn btn--block" disabled>
                    重测（{formatGateDate(status.canRetestAt)} 起）
                  </button>
                ) : (
                  !status.passed && (
                    <button type="button" className="btn btn--block" onClick={onAgain}>
                      重测
                    </button>
                  )
                )}
                {status.canSoftUnlock && (
                  <button
                    type="button"
                    className="btn btn--block"
                    onClick={() => {
                      if (!softUnlock(test.id)) return
                      setUnlockNote('S1 已经打开。以后记得回来重测。')
                      setTimeout(() => focusQuietly(actionsRef.current?.querySelector('a[href*="lesson"]')), 0)
                    }}
                  >
                    先继续学 S1（以后再来重测）
                  </button>
                )}
                {(status.softUnlocked || status.passed) && firstS1 && (
                  <Link to={`/lesson/${firstS1.id}`} className="btn btn--block">
                    去 S1 第 1 课：{firstS1.titleZh}
                  </Link>
                )}
                <Link to="/" className="btn btn--ghost btn--block">
                  回到今日任务
                </Link>
              </div>
              <p className="sr-only" role="status" aria-live="polite">
                {unlockNote}
              </p>
              {unlockNote && <p className="test-note">{unlockNote}</p>}
            </section>
          </>
        )}
      </div>
    </div>
  )
}
