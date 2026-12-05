import { useEffect, useRef, useState } from 'react'
import PageHero from '../components/PageHero'
import AudioButton from '../components/AudioButton'
import IpaText from '../components/IpaText'
import { IconCheck } from '../components/Icons'
import NoVoiceNotice from '../components/NoVoiceNotice'
import PairsIllo from '../illustrations/PairsIllo'
import { pairs, pairsById } from '../content'
import { hasRecording, playAudio, stopAll } from '../lib/audio'
import { useCanSpeak } from '../lib/capability'
import { enrollItem, pairErrorRate, recordPairAnswer } from '../lib/learning'
import { focusQuietly, scrollBehavior } from '../lib/motion'
import { isEnrolled } from '../lib/srs'
import { logActivity, recordMistake, useStore } from '../lib/storage'
import './Pairs.css'

const ROUNDS = 20
/** Answers needed before a session counts as today's 听辨 step (an early finish can still count). */
const ROUNDS_FOR_DONE = 10
const MAX_SESSION_MINUTES = 30
const allRecorded = pairs.every((p) => hasRecording(p.a.audio) && hasRecording(p.b.audio))

/** Pick a pair weighted by its error rate (weaker pairs come up more), never the same pair twice in a row. */
function pickRound(stats, prevId) {
  const pool = pairs.length > 1 ? pairs.filter((p) => p.id !== prevId) : pairs
  const weights = pool.map((p) => Math.max(0.05, pairErrorRate(stats[p.id])))
  const total = weights.reduce((a, b) => a + b, 0)
  let r = Math.random() * total
  let pair = pool[pool.length - 1]
  for (let i = 0; i < pool.length; i += 1) {
    r -= weights[i]
    if (r <= 0) {
      pair = pool[i]
      break
    }
  }
  return { pairId: pair.id, target: Math.random() < 0.5 ? 'a' : 'b' }
}

function playWord(word) {
  return playAudio({ audio: word.audio, fallbackText: word.en })
}

/** Raw error rate for display, or null if never practised. */
function displayRate(stat) {
  if (!stat || !stat.seen) return null
  return Math.round((stat.wrong / stat.seen) * 100)
}

function RateLabel({ stat }) {
  const rate = displayRate(stat)
  if (rate === null) return <span className="muted">未练习</span>
  return (
    <span>
      错误率 <strong className={rate >= 30 ? 'pairs-rate--high' : ''}>{rate}%</strong>
      <span className="muted"> · 练过 {stat.seen} 次</span>
    </span>
  )
}

function WordLine({ word }) {
  return (
    <div className="pairs-word">
      <AudioButton audio={word.audio} text={word.en} label={word.en} ariaLabel={`播放 ${word.en}`} />
      <IpaText ipa={word.ipa} />
      <span className="muted pairs-word__zh">{word.zh}</span>
    </div>
  )
}

export default function Pairs() {
  const [stats] = useStore((s) => s.pairs)
  const [phase, setPhase] = useState('intro') // 'intro' | 'session' | 'done'
  const [round, setRound] = useState(null) // { pairId, target }
  const [chosen, setChosen] = useState(null) // 'a' | 'b' | null
  const [results, setResults] = useState([]) // [{ pairId, correct }]
  const startedAt = useRef(0)
  const panelRef = useRef(null)
  const promptRef = useRef(null)
  const nextRef = useRef(null)
  const silent = useCanSpeak() === false && !allRecorded

  useEffect(() => () => stopAll(), [])

  // Keep keyboard / screen-reader focus with the exercise: the button just used is disabled or gone.
  useEffect(() => {
    if (phase === 'session' && round && !chosen) focusQuietly(promptRef.current)
  }, [phase, round, chosen])
  useEffect(() => {
    if (chosen) focusQuietly(nextRef.current)
  }, [chosen])

  const pair = round ? pairsById[round.pairId] : null
  const targetWord = pair ? pair[round.target] : null

  function beginRound(prevId) {
    const next = pickRound(stats, prevId)
    setRound(next)
    setChosen(null)
    // Play inside the click handler so mobile browsers allow speech.
    playWord(pairsById[next.pairId][next.target])
  }

  function start() {
    startedAt.current = Date.now()
    setResults([])
    setPhase('session')
    beginRound(null)
    panelRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
  }

  function choose(side) {
    if (!round || chosen) return
    const correct = side === round.target
    setChosen(side)
    setResults((r) => [...r, { pairId: round.pairId, correct }])
    recordPairAnswer(round.pairId, correct)
    if (!isEnrolled(round.pairId)) enrollItem(round.pairId, 'pair')
    if (!correct) recordMistake({ itemId: round.pairId, tag: 'pair' })
  }

  function finish() {
    stopAll()
    const minutes = Math.min((Date.now() - startedAt.current) / 60000, MAX_SESSION_MINUTES)
    if (results.length) logActivity({ minutes, pairsRounds: results.length >= ROUNDS_FOR_DONE ? 1 : 0 })
    setPhase(results.length ? 'done' : 'intro')
    setRound(null)
    setChosen(null)
  }

  function next() {
    if (results.length >= ROUNDS) finish()
    else beginRound(round?.pairId)
  }

  return (
    <>
      <PageHero
        eyebrow="STAGE 0 · LISTENING"
        title="Minimal pairs"
        titleZh="最小对立词听辨"
        lead="ship 和 sheep、think 和 sink，只差一个音，意思完全不同。这些区别中文里没有，所以耳朵一开始会把它们听成同一个词。每次听一个词，选出你听到的是哪一个。先听得出来，才说得准。"
        art={<PairsIllo />}
      />

      <section className="container section pairs-practice" ref={panelRef} aria-labelledby="pairs-practice-title">
        <div className="section__head">
          <h2 id="pairs-practice-title" className="section__title">
            听辨练习
          </h2>
          {phase === 'session' && (
            <button type="button" className="btn btn--ghost btn--sm pairs-tap" onClick={finish}>
              提前结束
            </button>
          )}
        </div>

        {phase === 'intro' && (
          <div className="card pairs-intro">
            <p>
              一组 {ROUNDS} 题，每题播放一个词，你选听到的是哪一个。错得多的组会更常出现。建议戴耳机。
            </p>
            {silent ? (
              <NoVoiceNotice what="听辨练习" />
            ) : (
              <div className="btn-row">
                <button type="button" className="btn btn--primary" onClick={start}>
                  开始练习
                </button>
              </div>
            )}
            {!allRecorded && (
              <div className="notice pairs-notice">
                <p>部分词还没有真人录音，会用设备的语音合成朗读，个别设备可能读不出细微差别。</p>
              </div>
            )}
          </div>
        )}

        {phase === 'session' && pair && (
          <div className="card pairs-round">
            <div className="pairs-round__top">
              <span className="mono pairs-round__count">
                {String(Math.min(results.length + (chosen ? 0 : 1), ROUNDS)).padStart(2, '0')} / {ROUNDS}
              </span>
              <span className="muted pairs-round__score">
                答对 {results.filter((r) => r.correct).length}
              </span>
            </div>
            <div
              className="progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={ROUNDS}
              aria-valuenow={results.length}
              aria-label="本组进度"
            >
              <div className="progress__bar" style={{ width: `${(results.length / ROUNDS) * 100}%` }} />
            </div>

            <div className="pairs-round__prompt">
              <p className="muted" ref={promptRef} tabIndex={-1}>
                {chosen ? pair.focusZh : '你听到的是哪一个？'}
              </p>
              <AudioButton
                audio={targetWord.audio}
                text={targetWord.en}
                label="再听一遍"
                slow
                key={`${results.length}-${round.target}`}
              />
            </div>

            <div className="pairs-options" role="group" aria-label="选项">
              {['a', 'b'].map((side) => {
                const w = pair[side]
                const state = !chosen
                  ? ''
                  : side === round.target
                    ? 'is-correct'
                    : side === chosen
                      ? 'is-wrong'
                      : 'is-dim'
                return (
                  <button
                    key={side}
                    type="button"
                    className={`pairs-option ${state}`}
                    onClick={() => choose(side)}
                    disabled={Boolean(chosen)}
                  >
                    <span className="pairs-option__en">{w.en}</span>
                    <IpaText ipa={w.ipa} className="pairs-option__ipa" />
                    {chosen && <span className="pairs-option__zh">{w.zh}</span>}
                    {chosen && side === round.target && (
                      <span className="pairs-option__mark">
                        <IconCheck />
                        <span className="sr-only">（播放的是这个）</span>
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {chosen && (
              <div className="pairs-feedback">
                <div className={`feedback ${chosen === round.target ? 'feedback--ok' : 'feedback--bad'}`}>
                  <p className="pairs-feedback__head">
                    {chosen === round.target ? (
                      <>
                        对，播放的是 <strong>{targetWord.en}</strong>。
                      </>
                    ) : (
                      <>
                        刚才播放的是 <strong>{targetWord.en}</strong>，不是 {pair[chosen].en}。再听一遍对比一下。
                      </>
                    )}
                  </p>
                  <p className="pairs-feedback__contrast">{pair.contrastZh}</p>
                </div>
                <div className="pairs-feedback__replay">
                  <WordLine word={pair.a} />
                  <WordLine word={pair.b} />
                </div>
                <div className="btn-row">
                  <button type="button" className="btn btn--primary pairs-next" onClick={next} ref={nextRef}>
                    {results.length >= ROUNDS ? '看结果' : '下一题'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Persistent live region: announces each verdict and the final score. */}
        <p className="sr-only" role="status" aria-live="polite">
          {phase === 'session' && chosen && targetWord
            ? chosen === round.target
              ? `对，播放的是 ${targetWord.en}。`
              : `不对，播放的是 ${targetWord.en}，不是 ${pair[chosen].en}。`
            : phase === 'done' && results.length
              ? `本组结束，答对 ${results.filter((x) => x.correct).length} / ${results.length}。`
              : ''}
        </p>

        {phase === 'done' && <Summary results={results} stats={stats} onAgain={start} />}
      </section>

      <section className="container section" aria-labelledby="pairs-list-title">
        <div className="section__head">
          <h2 id="pairs-list-title" className="section__title">
            全部 {pairs.length} 组
          </h2>
        </div>
        <ul className="card-grid pairs-list">
          {pairs.map((p, i) => (
            <li key={p.id}>
              <article className="topic-card pairs-card">
                <span className="topic-card__index">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="topic-card__title">
                  {p.a.en} <span className="muted">·</span> {p.b.en}
                </h3>
                <p className="topic-card__desc">{p.focusZh}</p>
                <div className="pairs-card__words">
                  <WordLine word={p.a} />
                  <WordLine word={p.b} />
                </div>
                <div className="topic-card__foot">
                  <RateLabel stat={stats[p.id]} />
                </div>
              </article>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

function Summary({ results, stats, onAgain }) {
  const correct = results.filter((r) => r.correct).length
  const accuracy = Math.round((correct / results.length) * 100)
  const practisedIds = [...new Set(results.map((r) => r.pairId))]
  const weakest = practisedIds
    .map((id) => pairsById[id])
    .sort((x, y) => pairErrorRate(stats[y.id]) - pairErrorRate(stats[x.id]))
    .slice(0, 3)

  const scoreRef = useRef(null)
  useEffect(() => focusQuietly(scoreRef.current), [])

  let verdict = '大部分都听出来了。下面几组再多听几遍。'
  if (accuracy >= 90) verdict = '耳朵已经分得很清楚了。隔几天再来一组巩固。'
  else if (accuracy < 60) verdict = '这些区别对中文母语者本来就难，多听几次就会慢慢分开。先把下面几组反复对比着听。'

  return (
    <div className="card pairs-summary">
      <div className="pairs-summary__score" ref={scoreRef} tabIndex={-1}>
        <span className="pairs-summary__num">{accuracy}%</span>
        <span className="muted">
          答对 {correct} / {results.length}
        </span>
      </div>
      <p>{verdict}</p>

      <h3 className="pairs-summary__title">最需要练的 {weakest.length} 组</h3>
      <ol className="entry-list pairs-summary__list">
        {weakest.map((p, i) => (
          <li key={p.id} className="entry pairs-summary__entry">
            <span className="entry__index">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <div className="entry__title">
                {p.a.en} <span className="muted">·</span> {p.b.en}
              </div>
              <div className="entry__meta">{p.contrastZh}</div>
              <div className="entry__meta pairs-summary__rate">
                <RateLabel stat={stats[p.id]} />
              </div>
              <div className="pairs-summary__words">
                <WordLine word={p.a} />
                <WordLine word={p.b} />
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="btn-row">
        <button type="button" className="btn btn--primary" onClick={onAgain}>
          再练一组
        </button>
      </div>
    </div>
  )
}
