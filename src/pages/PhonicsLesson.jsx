import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AudioButton from '../components/AudioButton'
import ListenPick from '../components/exercises/ListenPick'
import SpellTiles from '../components/exercises/SpellTiles'
import { IconArrow, IconBack } from '../components/Icons'
import IpaText from '../components/IpaText'
import PageHero from '../components/PageHero'
import { lessons, lessonsById, phonemesById, wordsById } from '../content'
import { hasRecording, isSilent, playAudio, stopAll } from '../lib/audio'
import { useCanSpeak } from '../lib/capability'
import { completeLesson, isLessonUnlocked, nextLesson, startLesson } from '../lib/learning'
import { focusQuietly, scrollBehavior } from '../lib/motion'
import { logActivity, recordMistake, useStore } from '../lib/storage'
import './Phonics.css'

const STEPS = [
  { id: 'rule', zh: '规则' },
  { id: 'blend', zh: '拼读' },
  { id: 'family', zh: '词族' },
  { id: 'practice', zh: '练习' },
  { id: 'summary', zh: '小结' },
]
const PRACTICE = 3
const SUMMARY = 4
const SEGMENT_MS = 600

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const pad = (n) => String(n).padStart(2, '0')
const wordText = (w) => w.say || w.en

/**
 * Only vowel samples are a single clean sound. The consonant IPA samples present the sound in
 * several syllables (about 2 s, see docs/audio-credits.md), which would garble c → a → t,
 * so consonants are highlighted silently during blending.
 */
const canBlendWith = (ph) => Boolean(ph) && ph.type === 'vowel' && hasRecording(ph.audio)

function starsFor(score) {
  return score >= 0.9 ? 3 : score >= 0.7 ? 2 : 1
}

function starText(stars = 0) {
  return '★'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars))
}

/** Deterministic shuffle (seeded by a string) so options don't always start with the answer. */
function seededShuffle(list, seed) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
  const out = [...list]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/* ------------------------------------------------------------------ */

export default function PhonicsLesson() {
  const { id } = useParams()
  const lesson = lessonsById[id]
  const [progress] = useStore((s) => s.progress)

  if (!lesson) {
    return (
      <PageHero eyebrow="PHONICS" title="找不到这节课" lead="链接里的课号可能写错了。回到课程列表，从那里进入。">
        <div className="btn-row phonics-lesson__hero-actions">
          <Link to="/phonics" className="btn btn--primary">
            回到拼读课列表
          </Link>
        </div>
      </PageHero>
    )
  }

  if (!isLessonUnlocked(lesson.id, progress)) {
    const open = nextLesson(progress)
    return (
      <PageHero
        eyebrow={`PHONICS · ${pad(lesson.order)}`}
        title="这一课还没解锁"
        titleZh={lesson.titleZh}
        lead="拼读课要按顺序学，后面的课会用到前面的音。先学完前一课，这一课就会打开。"
      >
        <div className="btn-row phonics-lesson__hero-actions">
          {open && (
            <Link to={`/phonics/${open.id}`} className="btn btn--primary">
              去第 {open.order} 课：{open.titleZh}
            </Link>
          )}
          <Link to="/phonics" className="btn">
            回到拼读课列表
          </Link>
        </div>
      </PageHero>
    )
  }

  return <LessonFlow key={lesson.id} lesson={lesson} />
}

/* ------------------------------------------------------------------ */

function LessonFlow({ lesson }) {
  const [step, setStep] = useState(0)
  const [maxStep, setMaxStep] = useState(0)
  const [exIdx, setExIdx] = useState(0)
  // first-attempt result per exercise: true | false | 'skipped' (no voice on this device)
  const [results, setResults] = useState([])
  const [run, setRun] = useState(0) // bumps when practice restarts, to remount exercises
  const [final, setFinal] = useState(null) // { score, correct, total, missed: wordId[] }
  const [startedAt] = useState(() => Date.now())
  const lastLogRef = useRef(null)
  const rootRef = useRef(null)
  const mountedRef = useRef(false)

  // The button that moved us on (下一步 / 下一题) is gone: focus the new step's heading.
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    focusQuietly(rootRef.current?.querySelector('.phonics-step__title'))
  }, [step, exIdx])

  useEffect(() => {
    startLesson(lesson.id)
  }, [lesson.id])

  const exercises = lesson.exercises || []
  const total = exercises.length

  function goStep(i) {
    stopAll()
    setStep(i)
    setMaxStep((m) => Math.max(m, i))
    window.scrollTo({ top: 0, behavior: scrollBehavior() })
  }

  function handleResult(correct) {
    if (results[exIdx] !== undefined) return
    const next = [...results]
    next[exIdx] = correct
    setResults(next)
    if (!correct) {
      recordMistake({ itemId: exercises[exIdx].wordId, tag: 'phonics', lessonId: lesson.id })
    }
  }

  /** No English voice and no recording: the learner can't hear the question. Not scored. */
  function handleSkip() {
    if (results[exIdx] !== undefined) return
    const next = [...results]
    next[exIdx] = 'skipped'
    setResults(next)
  }

  function nextExercise() {
    stopAll()
    if (exIdx < total - 1) {
      setExIdx(exIdx + 1)
      return
    }
    finish()
  }

  function finish() {
    if (final) {
      // Already scored this run (learner came back to the practice step): just show it.
      goStep(SUMMARY)
      return
    }
    const correct = results.filter((r) => r === true).length
    const skipped = results.filter((r) => r === 'skipped').length
    const scored = total - skipped
    // All skipped (no voice): finish the lesson with 2 stars; redoing it with sound can raise them.
    const score = scored ? correct / scored : total ? 0.7 : 1
    completeLesson(lesson.id, { score })
    const now = Date.now()
    const from = lastLogRef.current ?? startedAt
    lastLogRef.current = now
    const minutes = Math.min(30, (now - from) / 60000)
    logActivity({ minutes: Math.round(minutes * 10) / 10 })
    const missed = [...new Set(exercises.filter((_, i) => results[i] === false).map((e) => e.wordId))]
    setFinal({ score, correct, total: scored, skipped, missed })
    goStep(SUMMARY)
  }

  function restartPractice() {
    setResults([])
    setExIdx(0)
    setRun((r) => r + 1)
    setFinal(null)
    setMaxStep(PRACTICE)
    goStep(PRACTICE)
  }

  const fraction =
    step === PRACTICE && total ? (step + exIdx / total) / SUMMARY : Math.min(1, step / SUMMARY)

  return (
    <div className="container phonics-lesson">
      <div className="reading" ref={rootRef}>
        <div className="phonics-lesson__top">
          <Link to="/phonics" className="phonics-lesson__back">
            <IconBack width={18} height={18} />
            <span>拼读课</span>
          </Link>
          <span className="mono muted phonics-lesson__count">
            {step + 1} / {STEPS.length}
          </span>
        </div>
        <div
          className="progress phonics-lesson__progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(fraction * 100)}
          aria-label="本课进度"
        >
          <div className="progress__bar" style={{ width: `${Math.max(4, fraction * 100)}%` }} />
        </div>

        <ol className="phonics-steps" aria-label="步骤">
          {STEPS.map((s, i) => {
            const reachable = i <= maxStep && (i !== SUMMARY || Boolean(final))
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className={`phonics-steps__item ${i === step ? 'is-current' : ''} ${
                    i < maxStep || (i === SUMMARY && final) ? 'is-done' : ''
                  }`}
                  onClick={() => goStep(i)}
                  disabled={!reachable || i === step}
                  aria-current={i === step ? 'step' : undefined}
                >
                  <span className="mono">{i + 1}</span>
                  <span>{s.zh}</span>
                </button>
              </li>
            )
          })}
        </ol>

        <header className="phonics-lesson__head">
          <div className="eyebrow">PHONICS · {pad(lesson.order)}</div>
          <h1 className="phonics-lesson__title">{lesson.titleZh}</h1>
          <p className="muted phonics-lesson__en">{lesson.titleEn}</p>
        </header>

        {step === 0 && <RuleStep lesson={lesson} onNext={() => goStep(1)} />}
        {step === 1 && <BlendStep lesson={lesson} onNext={() => goStep(2)} />}
        {step === 2 && <FamilyStep lesson={lesson} onNext={() => goStep(PRACTICE)} />}
        {step === PRACTICE && (
          <PracticeStep
            key={run}
            lesson={lesson}
            exIdx={exIdx}
            answered={results[exIdx] !== undefined}
            onResult={handleResult}
            onSkip={handleSkip}
            onNext={nextExercise}
          />
        )}
        {step === SUMMARY && final && (
          <SummaryStep lesson={lesson} final={final} onRestart={restartPractice} />
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function StepNav({ label, onClick, buttonRef }) {
  return (
    <div className="phonics-lesson__nav">
      <button type="button" className="btn btn--primary btn--block" onClick={onClick} ref={buttonRef}>
        {label}
        <IconArrow width={18} height={18} />
      </button>
    </div>
  )
}

function RuleStep({ lesson, onNext }) {
  return (
    <section className="phonics-step">
      <h2 className="phonics-step__title" tabIndex={-1}>规则</h2>
      <p className="phonics-rule__text">{lesson.ruleZh}</p>

      <ul className="phonics-graphemes">
        {lesson.graphemes.map((g, i) => {
          const ph = phonemesById[g.phonemeId]
          return (
            <li key={`${g.g}-${i}`} className="card phonics-grapheme">
              <div className="phonics-grapheme__top">
                <span className="phonics-grapheme__g">{g.g}</span>
                <span className="phonics-grapheme__arrow" aria-hidden="true">
                  →
                </span>
                <IpaText ipa={ph?.ipa} ipaAlt={ph?.ipaAlt} className="phonics-grapheme__ipa" />
              </div>
              {ph && (
                <>
                  <AudioButton
                    audio={ph.audio}
                    text={ph.example}
                    label="听这个音"
                    fallbackNote="例词代读"
                  />
                  <p className="phonics-grapheme__example">
                    例词 <strong>{ph.example}</strong>
                    {ph.exampleIpa && <span className="ipa"> {ph.exampleIpa}</span>}
                    {ph.exampleZh && <span className="muted"> {ph.exampleZh}</span>}
                  </p>
                  {ph.mouthTip && <p className="phonics-grapheme__tip">口型：{ph.mouthTip}</p>}
                  {ph.chineseTrap && (
                    <p className="phonics-grapheme__trap muted">注意：{ph.chineseTrap}</p>
                  )}
                </>
              )}
            </li>
          )
        })}
      </ul>

      {lesson.tipZh && (
        <div className="notice phonics-rule__tip">
          <p>{lesson.tipZh}</p>
        </div>
      )}

      <StepNav label="下一步：拼读" onClick={onNext} />
    </section>
  )
}

/* ------------------------------------------------------------------ */

function BlendStep({ lesson, onNext }) {
  const words = lesson.words
  const [idx, setIdx] = useState(0)
  const [active, setActive] = useState(null) // segment index | 'all' | null
  const [running, setRunning] = useState(false)
  const runRef = useRef(0)
  const word = words[idx]

  useEffect(
    () => () => {
      runRef.current += 1
      stopAll()
    },
    [],
  )

  const anyPhonemeRecording = word.segments.some((s) => canBlendWith(phonemesById[s.phonemeId]))

  /** Stop a running blend sequence (e.g. the learner taps 整词 while it plays). */
  function cancelBlend() {
    runRef.current += 1
    setActive(null)
    setRunning(false)
  }

  async function blend() {
    if (running) return
    runRef.current += 1
    const token = runRef.current
    const alive = () => runRef.current === token
    setRunning(true)
    for (let i = 0; i < word.segments.length; i += 1) {
      if (!alive()) return
      setActive(i)
      const ph = phonemesById[word.segments[i].phonemeId]
      const t0 = Date.now()
      // Isolated sounds only from recordings; TTS cannot say them, so otherwise just highlight.
      if (canBlendWith(ph)) await playAudio({ audio: ph.audio })
      const rest = SEGMENT_MS - (Date.now() - t0)
      if (rest > 0) await wait(rest)
    }
    if (!alive()) return
    setActive('all')
    const slow = hasRecording(word.blendAudio)
      ? await playAudio({ audio: word.blendAudio })
      : await playAudio({ audio: word.audio, fallbackText: wordText(word), rate: 0.6 })
    // 'none' also means the playback was cut off by another button: don't talk over it.
    if (!alive() || slow === 'none') {
      if (alive()) cancelBlend()
      return
    }
    await wait(300)
    if (!alive()) return
    await playAudio({ audio: word.audio, fallbackText: wordText(word), rate: 0.8 })
    if (!alive()) return
    setActive(null)
    setRunning(false)
  }

  function go(i) {
    runRef.current += 1
    stopAll()
    setActive(null)
    setRunning(false)
    setIdx(i)
  }

  const last = idx === words.length - 1

  return (
    <section className="phonics-step">
      <div className="phonics-step__row">
        <h2 className="phonics-step__title" tabIndex={-1}>拼读</h2>
        <span className="mono muted">
          {idx + 1} / {words.length}
        </span>
      </div>
      <p className="muted phonics-step__lead">点「拼读」，跟着高亮一个个读出字母音，再连成整个词。</p>

      <div className="card phonics-blend">
        <div className={`phonics-blend__segs ${active === 'all' ? 'is-all' : ''}`} aria-live="polite">
          {word.segments.map((s, i) => {
            const ph = phonemesById[s.phonemeId]
            const on = active === i || active === 'all'
            return (
              <span key={i} className={`phonics-blend__seg ${on ? 'is-active' : ''}`}>
                <span className="phonics-blend__g">{s.g}</span>
                <IpaText ipa={ph?.ipa} ipaAlt={ph?.ipaAlt} className="phonics-blend__ipa" />
              </span>
            )
          })}
        </div>

        <div className="phonics-blend__word">
          <span className="phonics-blend__en">{word.en}</span>
          <IpaText ipa={word.ipa} ipaAlt={word.ipaAlt} />
          <span className="phonics-blend__zh">{word.zh}</span>
        </div>

        <div className="btn-row phonics-blend__actions">
          {/* aria-disabled keeps focus on the button while the sequence runs */}
          <button type="button" className="btn btn--primary" onClick={blend} aria-disabled={running}>
            {running ? '拼读中…' : '拼读'}
          </button>
          <AudioButton audio={word.audio} text={wordText(word)} slow label="整词" onPlay={cancelBlend} />
        </div>
        {!anyPhonemeRecording && (
          <p className="phonics-blend__note muted">
            单个音的录音还在制作中。现在拼读时只逐个高亮字母和音标，最后用语音合成先慢后快读整个词。
          </p>
        )}
      </div>

      <div className="phonics-blend__pager">
        <button type="button" className="btn" onClick={() => go(idx - 1)} disabled={idx === 0}>
          <IconBack width={16} height={16} />
          上一个
        </button>
        <div className="phonics-blend__dots" aria-hidden="true">
          {words.map((w, i) => (
            <span key={w.id} className={`phonics-blend__dot ${i === idx ? 'is-on' : ''}`} />
          ))}
        </div>
        {last ? (
          <button type="button" className="btn btn--primary" onClick={onNext}>
            词族
            <IconArrow width={16} height={16} />
          </button>
        ) : (
          <button type="button" className="btn" onClick={() => go(idx + 1)}>
            下一个
            <IconArrow width={16} height={16} />
          </button>
        )}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */

function RimeWord({ en, rime }) {
  const r = rime.replace(/^-/, '')
  if (r && en.toLowerCase().endsWith(r.toLowerCase()) && en.length > r.length) {
    return (
      <>
        {en.slice(0, en.length - r.length)}
        <span className="phonics-family__rime">{en.slice(en.length - r.length)}</span>
      </>
    )
  }
  return en
}

function FamilyStep({ lesson, onNext }) {
  return (
    <section className="phonics-step">
      <h2 className="phonics-step__title" tabIndex={-1}>词族</h2>
      <p className="muted phonics-step__lead">同一个词族结尾相同，只换开头的音。听一遍，再自己读一遍。</p>

      <div className="phonics-families">
        {(lesson.families || []).map((f) => (
          <div key={f.rime} className="card phonics-family">
            <div className="phonics-family__head">
              <span className="phonics-family__label">{f.rime}</span>
              <span className="muted mono">{f.wordIds.length} 个词</span>
            </div>
            <ul className="phonics-family__list">
              {f.wordIds.map((wid) => {
                const w = wordsById[wid]
                if (!w) return null
                return (
                  <li key={wid} className="phonics-family__item">
                    <AudioButton audio={w.audio} text={wordText(w)} ariaLabel={`播放 ${w.en}`} />
                    <span className="phonics-family__en">
                      <RimeWord en={w.en} rime={f.rime} />
                    </span>
                    <span className="phonics-family__meta">
                      <IpaText ipa={w.ipa} ipaAlt={w.ipaAlt} />
                      <span className="muted">{w.zh}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>

      <StepNav label="下一步：练习" onClick={onNext} />
    </section>
  )
}

/* ------------------------------------------------------------------ */

function PracticeStep({ lesson, exIdx, answered, onResult, onSkip, onNext }) {
  const exercises = lesson.exercises || []
  const ex = exercises[exIdx]
  const word = ex ? wordsById[ex.wordId] : null
  const last = exIdx === exercises.length - 1
  const navRef = useRef(null)
  const canSpeak = useCanSpeak()
  const silent = word ? isSilent({ audio: word.audio, fallbackText: wordText(word) }, canSpeak) : false

  // The answer controls are now disabled: move focus to 下一题 / 看小结.
  useEffect(() => {
    if (answered) focusQuietly(navRef.current)
  }, [answered])

  const options = useMemo(() => {
    if (!ex || ex.type !== 'listenPick') return []
    const opts = (ex.optionIds || [])
      .map((oid) => wordsById[oid])
      .filter(Boolean)
      .map((w) => ({ id: w.id, label: w.en, sub: w.zh, audio: w.audio, say: w.say }))
    return seededShuffle(opts, `${lesson.id}:${exIdx}`)
  }, [ex, lesson.id, exIdx])

  if (!ex) {
    return (
      <section className="phonics-step">
        <p className="muted">这一课还没有练习题。</p>
        <StepNav label="看小结" onClick={onNext} />
      </section>
    )
  }

  return (
    <section className="phonics-step">
      <div className="phonics-step__row">
        <h2 className="phonics-step__title" tabIndex={-1}>练习</h2>
        <span className="mono muted">
          第 {exIdx + 1} / {exercises.length} 题
        </span>
      </div>
      <div className="card phonics-practice">
        <span className="chip phonics-practice__type">
          {ex.type === 'spellTiles' ? '听音拼词' : '听音选词'}
        </span>
        {!word && <p className="muted">这道题的数据缺失，可以直接跳过。</p>}
        {word && ex.type === 'spellTiles' && (
          <SpellTiles key={exIdx} word={word} distractors={ex.distractors || []} onResult={onResult} />
        )}
        {word && ex.type === 'listenPick' && (
          <ListenPick
            key={exIdx}
            target={{ en: word.en, say: word.say, audio: word.audio }}
            options={options}
            correctId={word.id}
            onResult={onResult}
          />
        )}
      </div>

      {silent && !answered && (
        <div className="btn-row" style={{ marginTop: 16 }}>
          <button type="button" className="btn" onClick={onSkip}>
            没有发音，跳过这题（不计分）
          </button>
        </div>
      )}

      {(answered || !word) && <StepNav label={last ? '看小结' : '下一题'} onClick={onNext} buttonRef={navRef} />}
    </section>
  )
}

/* ------------------------------------------------------------------ */

function SummaryStep({ lesson, final, onRestart }) {
  const stars = starsFor(final.score)
  const idx = lessons.findIndex((l) => l.id === lesson.id)
  const after = lessons[idx + 1]
  const pct = Math.round(final.score * 100)

  return (
    <section className="phonics-step">
      <h2 className="phonics-step__title" tabIndex={-1}>小结</h2>
      <div className="card phonics-summary">
        <div className="phonics-stars phonics-summary__stars" role="img" aria-label={`${stars} 颗星`}>
          {starText(stars)}
        </div>
        {final.total > 0 && (
          <p className="phonics-summary__score">
            一次答对 <span className="mono">{final.correct}</span> / <span className="mono">{final.total}</span> 题
            <span className="mono muted">（{pct}%）</span>
          </p>
        )}
        {final.skipped > 0 && (
          <p className="muted">
            有 {final.skipped} 题因为这台设备没有英语发音被跳过，不计分。换到有发音的浏览器后可以重做本课。
          </p>
        )}
        <p className="muted">
          本课 {lesson.words.length} 个词已经加入复习。之后它们会按记忆曲线出现在每天的复习里。
        </p>
      </div>

      {final.missed.length > 0 && (
        <div className="phonics-summary__missed">
          <h3 className="phonics-summary__subtitle">再听一听这几个词</h3>
          <ul className="phonics-family__list">
            {final.missed.map((wid) => {
              const w = wordsById[wid]
              if (!w) return null
              return (
                <li key={wid} className="phonics-family__item">
                  <AudioButton audio={w.audio} text={wordText(w)} ariaLabel={`播放 ${w.en}`} />
                  <span className="phonics-family__en">{w.en}</span>
                  <span className="phonics-family__meta">
                    <IpaText ipa={w.ipa} ipaAlt={w.ipaAlt} />
                    <span className="muted">{w.zh}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <div className="phonics-summary__actions">
        <Link to="/" className="btn btn--primary btn--block">
          回到今日任务
        </Link>
        {after ? (
          <Link to={`/phonics/${after.id}`} className="btn btn--block">
            下一课：{after.titleZh}
          </Link>
        ) : (
          <Link to="/phonics" className="btn btn--block">
            回到拼读课列表
          </Link>
        )}
        <button type="button" className="btn btn--ghost btn--block" onClick={onRestart}>
          再练一遍
        </button>
      </div>
    </section>
  )
}
