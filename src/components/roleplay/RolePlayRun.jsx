import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { stopAll } from '../../lib/audio'
import { focusQuietly, scrollBehavior } from '../../lib/motion'
import { learnerLines } from '../../lib/roleplay'
import { IconCheck, IconSpeaker } from '../Icons'
import { playLine, speakerIndexMap } from '../lesson/dialogueSpeech'
import LearnerTurn from './LearnerTurn'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * One run through the dialogue: partner lines are spoken (their own voice) and shown, learner lines
 * are answered in LearnerTurn. Calls onFinish({ results, mode }) after the last line, where
 * results[index] = { firstTry, accepted, via, choiceGood } for every learner line.
 */
export default function RolePlayRun({ lesson, side, names, mode, speechOk, onMode, voices, rate, silent, zhMode, seed, onFinish, headingLevel = 3 }) {
  const H = `h${Math.min(6, Math.max(2, headingLevel))}`
  const lines = useMemo(() => lesson.dialogue.lines, [lesson])
  const turns = useMemo(() => Object.fromEntries(learnerLines(lesson, side).map((t) => [t.index, t])), [lesson, side])
  const speakers = useMemo(() => speakerIndexMap(lines), [lines])
  const [pos, setPos] = useState(0)
  const [playing, setPlaying] = useState(null)
  const [results, setResults] = useState({})
  const [zhOpen, setZhOpen] = useState(() => new Set())
  const rateRef = useRef(rate)
  const tokenRef = useRef(0)
  const lineRefs = useRef([])
  const turnHeadingRef = useRef(null)
  // Filled by the current LearnerTurn: drops its recognition session before a line is replayed.
  const stopListeningRef = useRef(null)
  const finishedRef = useRef(false)
  const voicesRef = useRef(voices)
  const resultsRef = useRef(results)
  const onFinishRef = useRef(onFinish)

  useLayoutEffect(() => {
    rateRef.current = rate
    voicesRef.current = voices
    resultsRef.current = results
    onFinishRef.current = onFinish
  })

  const say = useCallback(
    async (i) => {
      const token = ++tokenRef.current
      setPlaying(i)
      const used = silent
        ? 'none'
        : await playLine(lines[i], voicesRef.current, speakers[lines[i].speaker] || 0, rateRef.current)
      if (token === tokenRef.current) setPlaying(null)
      return used
    },
    [lines, speakers, silent],
  )

  // Partner lines play one after another; the run waits at each learner line.
  useEffect(() => {
    if (pos >= lines.length) {
      if (!finishedRef.current) {
        finishedRef.current = true
        onFinishRef.current({ results: resultsRef.current })
      }
      return undefined
    }
    const line = lines[pos]
    if (line.speaker === side) return undefined
    let alive = true
    ;(async () => {
      if (silent) await wait(700)
      else {
        await say(pos)
        await wait(350)
      }
      if (alive) setPos((p) => (p === pos ? p + 1 : p))
    })()
    return () => {
      alive = false
    }
  }, [pos, lines, side, silent, say])

  // Keep the newest line in view; at the learner's turn, focus its heading.
  useEffect(() => {
    const el = lineRefs.current[Math.min(pos, lines.length - 1)]
    el?.scrollIntoView?.({ block: 'nearest', behavior: scrollBehavior() })
    if (lines[pos]?.speaker === side) {
      setTimeout(() => {
        focusQuietly(turnHeadingRef.current)
        turnHeadingRef.current?.scrollIntoView?.({ block: 'nearest', behavior: scrollBehavior() })
      }, 0)
    }
  }, [pos, lines, side])

  // Leaving the run (unmount): silence.
  useEffect(
    () => () => {
      tokenRef.current += 1
      stopAll()
    },
    [],
  )

  const lastPartnerBefore = (i) => {
    for (let k = i - 1; k >= 0; k -= 1) if (lines[k].speaker !== side) return k
    return -1
  }

  function turnDone(index, result) {
    setResults((r) => ({ ...r, [index]: result }))
    setPos((p) => (p === index ? p + 1 : p))
  }

  function toggleZh(i) {
    setZhOpen((s) => {
      const n = new Set(s)
      if (n.has(i)) n.delete(i)
      else n.add(i)
      return n
    })
  }

  const visible = lines.slice(0, Math.min(pos + 1, lines.length))
  const current = lines[pos]
  const myTurn = current && current.speaker === side
  const replayIdx = myTurn ? lastPartnerBefore(pos) : -1
  // Screen readers hear each partner line as it comes in.
  const announce = current && !myTurn ? `${names[current.speaker] || current.speaker}：${current.en}` : ''
  const learnerCount = Object.keys(turns).length
  const doneCount = Object.keys(results).length

  return (
    <div className="rp-run">
      <div className="rp-run__meta">
        <span className="mono muted">
          你的第 {Math.min(doneCount + (myTurn ? 1 : 0), learnerCount)} / {learnerCount} 句
        </span>
        <div className="progress rp-run__progress" aria-hidden="true">
          <div className="progress__bar" style={{ width: `${Math.max(4, (doneCount / Math.max(1, learnerCount)) * 100)}%` }} />
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>

      <ol className="rp-lines" aria-label="对话">
        {visible.map((line, i) => {
          const mine = line.speaker === side
          const isCurrent = i === pos
          const res = results[i]
          const zhShown = zhMode === 'zh' || zhOpen.has(i)
          return (
            <li
              key={i}
              ref={(el) => {
                lineRefs.current[i] = el
              }}
              className={`rp-line ${mine ? 'is-mine' : ''} ${isCurrent ? 'is-current' : ''} ${playing === i ? 'is-playing' : ''}`}
            >
              <span className="rp-line__who">
                {names[line.speaker] || line.speaker}
                {mine && '（你）'}
              </span>
              {mine ? (
                isCurrent ? (
                  <span className="rp-line__bubble rp-line__bubble--turn">
                    <span className="rp-line__dots">轮到你说</span>
                  </span>
                ) : (
                  <span className="rp-line__bubble">
                    <span className="rp-line__en" lang="en">
                      {line.en}
                    </span>
                    <span className="rp-line__zh">{line.zh}</span>
                    {res && (
                      <span className={`rp-line__mark ${res.firstTry ? 'is-ok' : ''}`}>
                        {res.firstTry ? (
                          <>
                            <IconCheck width={14} height={14} aria-hidden="true" /> 一次过关
                          </>
                        ) : (
                          '再练练'
                        )}
                      </span>
                    )}
                  </span>
                )
              ) : (
                <span className="rp-line__bubble rp-line__bubble--partner">
                  <button
                    type="button"
                    className="rp-line__play"
                    onClick={() => {
                      stopListeningRef.current?.() // the partner's voice must not be heard as the answer
                      say(i)
                    }}
                    disabled={silent}
                    aria-label={silent ? undefined : `再听一遍：${line.en}`}
                  >
                    <span className="rp-line__en" lang="en">
                      {line.en}
                    </span>
                    {!silent && (
                      <span className="rp-line__icon" aria-hidden="true">
                        <IconSpeaker width={16} height={16} />
                      </span>
                    )}
                  </button>
                  {zhShown ? (
                    <span className="rp-line__zh">{line.zh}</span>
                  ) : (
                    <button type="button" className="rp-line__zh-btn" onClick={() => toggleZh(i)}>
                      看中文
                    </button>
                  )}
                </span>
              )}
            </li>
          )
        })}
      </ol>

      {myTurn && turns[pos] && (
        <section className="rp-turn" aria-labelledby="rp-turn-title">
          <H className="rp-turn__title" id="rp-turn-title" ref={turnHeadingRef} tabIndex={-1}>
            轮到你
          </H>
          <LearnerTurn
            key={`${seed}:${pos}`}
            lesson={lesson}
            side={side}
            item={turns[pos]}
            mode={mode}
            speechOk={speechOk}
            onMode={onMode}
            seed={seed}
            onReplay={replayIdx >= 0 && !silent ? () => say(replayIdx) : null}
            headingRef={turnHeadingRef}
            stopListeningRef={stopListeningRef}
            onDone={(r) => turnDone(pos, r)}
          />
        </section>
      )}
    </div>
  )
}
