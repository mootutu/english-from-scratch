import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero'
import AudioButton from '../components/AudioButton'
import IpaText from '../components/IpaText'
import { IconArrow, IconCheck } from '../components/Icons'
import { sightWords } from '../content'
import { playAudio, stopAll } from '../lib/audio'
import { enrollItem } from '../lib/learning'
import { focusQuietly, scrollBehavior } from '../lib/motion'
import { isEnrolled } from '../lib/srs'
import { logActivity, recordMistake, useStore } from '../lib/storage'
import './SightWords.css'

const ROUNDS = 10
const MAX_SESSION_MINUTES = 15

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Text TTS speaks for a sight word (no recordings yet). */
const sayText = (w) => w.say || w.en

function EnrollButton({ enrolled, onClick, label = '加入复习', doneLabel = '已加入', className = '' }) {
  return (
    <button
      type="button"
      className={`btn btn--sm ${className} ${enrolled ? 'is-enrolled' : ''}`}
      // aria-disabled (not disabled) keeps keyboard focus on the button after it is used.
      onClick={() => !enrolled && onClick()}
      aria-disabled={enrolled}
    >
      {enrolled ? (
        <>
          <IconCheck /> {doneLabel}
        </>
      ) : (
        label
      )}
    </button>
  )
}

function WordCard({ word }) {
  const enrolled = isEnrolled(word.id)
  return (
    <li className="card sightwords-card">
      <div className="sightwords-card__top">
        <span className="sightwords-card__en" lang="en">
          {word.en}
        </span>
        <AudioButton audio={word.audio} text={sayText(word)} slow ariaLabel={`播放 ${word.en}`} />
      </div>
      <p className="sightwords-card__meta">
        <IpaText ipa={word.ipa} ipaAlt={word.ipaAlt} className="sightwords-card__ipa" />
        <span className="sightwords-card__zh">{word.zh}</span>
      </p>
      {word.example && (
        <div className="sightwords-card__example">
          <AudioButton text={word.example.en} ariaLabel={`播放例句 ${word.example.en}`} />
          <p>
            <span className="sightwords-card__example-en" lang="en">
              {word.example.en}
            </span>
            <span className="sightwords-card__example-zh muted">{word.example.zh}</span>
          </p>
        </div>
      )}
      {word.noteZh && <p className="sightwords-card__note muted">{word.noteZh}</p>}
      <EnrollButton
        enrolled={enrolled}
        onClick={() => enrollItem(word.id, 'sight')}
        className="sightwords-card__enroll"
      />
    </li>
  )
}

/* ---------- 闪读 ---------- */

function FlashPractice({ startRef }) {
  const [phase, setPhase] = useState('intro') // 'intro' | 'run' | 'done'
  const [deck, setDeck] = useState([])
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [results, setResults] = useState([]) // [{ id, known }]
  const [status, setStatus] = useState('')
  const startedAt = useRef(0)
  const wordRef = useRef(null)
  const backRef = useRef(null)
  const doneRef = useRef(null)
  const panelRef = useRef(null)

  useEffect(() => () => stopAll(), [])

  // Move focus to whatever replaced the button that was just pressed.
  useEffect(() => {
    if (phase === 'run' && !revealed) focusQuietly(wordRef.current)
    if (phase === 'run' && revealed) focusQuietly(backRef.current)
    if (phase === 'done') focusQuietly(doneRef.current)
  }, [phase, index, revealed])

  function keepInView() {
    requestAnimationFrame(() => {
      const el = panelRef.current
      if (!el) return
      const top = el.getBoundingClientRect().top
      if (top < 0 || top > window.innerHeight * 0.5) el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
    })
  }

  function start() {
    stopAll()
    startedAt.current = Date.now()
    setDeck(shuffle(sightWords).slice(0, ROUNDS))
    setIndex(0)
    setRevealed(false)
    setResults([])
    setStatus(`第 1 轮，共 ${Math.min(ROUNDS, sightWords.length)} 轮。`)
    setPhase('run')
    keepInView()
  }

  function reveal() {
    const w = deck[index]
    setRevealed(true)
    setStatus(`${w.en}：${w.zh}`)
    // Inside the click handler so mobile browsers allow speech.
    playAudio({ audio: w.audio, fallbackText: sayText(w) }).catch(() => {})
  }

  function answer(known) {
    const w = deck[index]
    stopAll()
    if (!known) recordMistake({ itemId: w.id, tag: 'sight-flash' })
    const next = [...results, { id: w.id, known }]
    setResults(next)
    if (index + 1 >= deck.length) {
      const minutes = Math.min((Date.now() - startedAt.current) / 60000, MAX_SESSION_MINUTES)
      logActivity({ minutes: Math.round(minutes * 10) / 10 })
      const right = next.filter((r) => r.known).length
      setStatus(`闪读结束，认出 ${right} 个，共 ${next.length} 个。`)
      setPhase('done')
    } else {
      setIndex(index + 1)
      setRevealed(false)
      setStatus(`第 ${index + 2} 轮，共 ${deck.length} 轮。`)
    }
    keepInView()
  }

  function stop() {
    stopAll()
    if (results.length) {
      const minutes = Math.min((Date.now() - startedAt.current) / 60000, MAX_SESSION_MINUTES)
      logActivity({ minutes: Math.round(minutes * 10) / 10 })
      setPhase('done')
    } else setPhase('intro')
    setStatus('')
  }

  const w = deck[index]
  const missed = results.filter((r) => !r.known).map((r) => sightWords.find((s) => s.id === r.id))
  const allMissedIn = missed.length > 0 && missed.every((m) => isEnrolled(m.id))
  const known = results.length - missed.length

  return (
    <div className="sightwords-flash" ref={panelRef}>
      <div className="section__head">
        <h2 className="section__title" id="sightwords-flash-title">
          闪读
        </h2>
      </div>

      {/* Persistent live region: exists before its text changes so it is announced. */}
      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>

      {phase === 'intro' && (
        <div className="card sightwords-flash__card">
          <p className="sightwords-flash__text">
            每次出现一个词。一眼认出它，心里读出来，再点「显示答案」听发音、看意思，最后诚实地选认没认出来。一共 {ROUNDS} 个词，大约 2 分钟。
          </p>
          <div className="btn-row">
            <button type="button" className="btn btn--primary" onClick={start} ref={startRef}>
              开始闪读
              <IconArrow width={16} height={16} />
            </button>
          </div>
        </div>
      )}

      {phase === 'run' && w && (
        <div className="card sightwords-flash__card">
          <div className="sightwords-flash__top">
            <span className="mono sightwords-flash__count">
              {index + 1} / {deck.length}
            </span>
            <button type="button" className="btn btn--ghost btn--sm sightwords-flash__stop" onClick={stop}>
              结束
            </button>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={deck.length}
            aria-valuenow={index}
            aria-label="闪读进度"
          >
            <div className="progress__bar" style={{ width: `${Math.round((index / deck.length) * 100)}%` }} />
          </div>
          <p className="sightwords-flash__prompt">这个词是什么？一眼认出来，心里读一遍。</p>
          <div
            key={w.id}
            className="sightwords-flash__word"
            lang="en"
            ref={wordRef}
            tabIndex={-1}
            aria-label={`第 ${index + 1} 个词：${w.en}`}
          >
            {w.en}
          </div>
          {!revealed ? (
            <button type="button" className="btn btn--primary btn--block" onClick={reveal}>
              显示答案
            </button>
          ) : (
            <>
              <div className="sightwords-flash__back" ref={backRef} tabIndex={-1}>
                <div className="sightwords-flash__answer">
                  <AudioButton audio={w.audio} text={sayText(w)} slow label="再听一遍" />
                  <IpaText ipa={w.ipa} ipaAlt={w.ipaAlt} />
                  <span className="sightwords-flash__zh">{w.zh}</span>
                </div>
                {w.example && (
                  <p className="sightwords-flash__example">
                    <span lang="en">{w.example.en}</span>
                    <span className="muted">{w.example.zh}</span>
                  </p>
                )}
              </div>
              <div className="sightwords-flash__grades" role="group" aria-label="你认出来了吗？">
                <button
                  type="button"
                  className="sightwords-flash__grade sightwords-flash__grade--miss"
                  onClick={() => answer(false)}
                >
                  没认出
                </button>
                <button
                  type="button"
                  className="sightwords-flash__grade sightwords-flash__grade--ok"
                  onClick={() => answer(true)}
                >
                  认出来了
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {phase === 'done' && (
        <div className="card sightwords-flash__card">
          <div className="eyebrow">闪读结束</div>
          <h3 className="sightwords-flash__done-title" ref={doneRef} tabIndex={-1}>
            认出 {known} 个，共 {results.length} 个
          </h3>
          <p className="sightwords-flash__text muted">
            {missed.length === 0
              ? '全都一眼认出来了。把它们加入复习，过几天再看看还记不记得。'
              : '没认出来的词很正常，它们不按拼读规则走，多见几次就熟了。'}
          </p>
          {missed.length > 0 && (
            <>
              <ul className="sightwords-flash__missed">
                {missed.map((m) => (
                  <li key={m.id}>
                    <span className="sightwords-flash__missed-en" lang="en">
                      {m.en}
                    </span>
                    <span className="muted">{m.zh}</span>
                    <AudioButton audio={m.audio} text={sayText(m)} ariaLabel={`播放 ${m.en}`} />
                  </li>
                ))}
              </ul>
              <EnrollButton
                enrolled={allMissedIn}
                onClick={() => missed.forEach((m) => enrollItem(m.id, 'sight'))}
                label="把没认出的加入复习"
                doneLabel="已加入复习"
                className="sightwords-flash__enroll"
              />
            </>
          )}
          <div className="btn-row sightwords-flash__actions">
            <button type="button" className="btn btn--primary" onClick={start}>
              再来一轮
            </button>
            <Link to="/review" className="btn">
              去复习
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------- page ---------- */

export default function SightWords() {
  // Subscribe to SRS changes so the 已加入 states re-render.
  useStore((s) => s.srs)
  const flashSectionRef = useRef(null)
  const flashStartRef = useRef(null)
  const enrolledCount = sightWords.filter((w) => isEnrolled(w.id)).length
  const allIn = sightWords.length > 0 && enrolledCount === sightWords.length

  useEffect(() => () => stopAll(), [])

  function goToFlash() {
    flashSectionRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
    focusQuietly(flashStartRef.current)
  }

  return (
    <>
      <PageHero
        eyebrow="STAGE 0 · SIGHT WORDS"
        title="Sight words"
        titleZh="视觉词"
        lead="这些词在英语里出现得最多，可它们大多不守你目前学过的拼读规则：said 不读 /seɪd/，one 开头其实是 /w/。所以不去拼，而是整个词一眼认出来，就像认一个汉字。先听、看例句，再用闪读练到不用想。"
      >
        <div className="btn-row sightwords-hero__actions">
          <button type="button" className="btn btn--primary" onClick={goToFlash}>
            闪读练习
            <IconArrow width={16} height={16} />
          </button>
          <EnrollButton
            enrolled={allIn}
            onClick={() => sightWords.forEach((w) => enrollItem(w.id, 'sight'))}
            label="全部加入复习"
            doneLabel="已全部加入复习"
            className="sightwords-hero__enroll"
          />
        </div>
        <p className="muted sightwords-hero__meta">
          共 {sightWords.length} 个 · 已加入复习 {enrolledCount} 个
        </p>
      </PageHero>

      <section
        className="section container sightwords-flash-section"
        ref={flashSectionRef}
        aria-labelledby="sightwords-flash-title"
      >
        <FlashPractice startRef={flashStartRef} />
      </section>

      <section className="section container" aria-labelledby="sightwords-list-title">
        <div className="section__head">
          <h2 className="section__title" id="sightwords-list-title">
            全部 {sightWords.length} 个
          </h2>
        </div>
        <ul className="sightwords-grid">
          {sightWords.map((w) => (
            <WordCard key={w.id} word={w} />
          ))}
        </ul>
      </section>
    </>
  )
}
