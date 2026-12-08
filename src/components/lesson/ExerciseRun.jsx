import { useEffect, useRef } from 'react'
import { itemById } from '../../content'
import { isSilent, stopAll } from '../../lib/audio'
import { useCanSpeak } from '../../lib/capability'
import { focusQuietly } from '../../lib/motion'
import ExerciseRenderer from '../exercises/ExerciseRenderer'
import NextButton from './NextButton'

const TYPE_ZH = {
  choice: '选择',
  cloze: '填空',
  builder: '句子积木',
  matching: '配对',
  dictation: '听写',
  listenPick: '听音选意',
  transform: '句子变形',
  combine: '句子合并',
  appropriate: '怎么说更得体',
}

/** What the learner has to hear to answer, or null when the exercise doesn't depend on sound. */
function listeningSource(ex) {
  if (!ex) return null
  if (ex.type === 'listenPick') {
    const item = itemById(ex.itemId || '').item
    return item ? { audio: item.audio, fallbackText: item.say || item.en } : null
  }
  if (ex.type === 'dictation') return { audio: ex.audio, fallbackText: ex.say || ex.text }
  if (ex.type === 'choice' && ex.promptAudio) {
    const pa = ex.promptAudio
    return { audio: pa.audio, fallbackText: pa.say || pa.text }
  }
  return null
}

/**
 * One day's exercises, one at a time.
 * Props:
 *  - exercises: lesson exercise JSON list (already filtered to the day)
 *  - idx: current index (owned by the parent so it survives step changes)
 *  - results: { [exerciseId]: true | false | 'skipped' } first-attempt results
 *  - onResult(exercise, value)  value: true | false | 'skipped'
 *  - onIndex(i)                 move to exercise i
 *  - onDone()                   after the last exercise
 *  - doneLabel                  label of the button after the last exercise
 *  - run                        bump to remount every exercise (practice again)
 */
export default function ExerciseRun({ exercises, idx, results, onResult, onIndex, onDone, doneLabel, run = 0 }) {
  const ex = exercises[idx]
  const navRef = useRef(null)
  const answeredAtRef = useRef(0)
  const canSpeak = useCanSpeak()
  const answered = ex ? results[ex.id] !== undefined : false
  const source = listeningSource(ex)
  const silent = source ? isSilent(source, canSpeak) : false
  const last = idx >= exercises.length - 1

  // After an answer each exercise moves focus to its own feedback (verdict, explanation, diff),
  // and 下一题 comes right after the card, so the next Tab reaches it. A skipped exercise shows
  // no feedback (its skip button is gone), so focus goes to 下一题 then.
  const skipped = ex ? results[ex.id] === 'skipped' : false
  useEffect(() => {
    if (answered) answeredAtRef.current = Date.now()
    if (skipped) focusQuietly(navRef.current)
  }, [answered, skipped])

  if (!exercises.length) {
    return (
      <div className="lesson-practice">
        <p className="muted">这一天没有练习题。</p>
        <NextButton label={doneLabel} onClick={onDone} />
      </div>
    )
  }

  function handleResult(correct) {
    if (results[ex.id] !== undefined) return
    onResult(ex, Boolean(correct))
  }

  function handleSkip() {
    if (results[ex.id] !== undefined) return
    stopAll()
    onResult(ex, 'skipped')
  }

  function next() {
    // A held or double-pressed key right after answering must not skip past the feedback.
    if (Date.now() - answeredAtRef.current < 300) return
    stopAll()
    if (last) onDone()
    else onIndex(idx + 1)
  }

  return (
    <div className="lesson-practice">
      <div className="lesson-practice__meta">
        <span className="chip chip--accent">{TYPE_ZH[ex.type] || '练习'}</span>
        <span className="mono muted">
          第 {idx + 1} / {exercises.length} 题
        </span>
      </div>
      <div className="lesson-practice__dots" aria-hidden="true">
        {exercises.map((e, i) => {
          const r = results[e.id]
          const state = r === true ? 'is-ok' : r === false ? 'is-bad' : r === 'skipped' ? 'is-skip' : ''
          return <span key={e.id} className={`lesson-practice__dot ${state} ${i === idx ? 'is-on' : ''}`} />
        })}
      </div>

      <div className="card lesson-practice__card">
        <ExerciseRenderer key={`${ex.id}:${run}`} exercise={ex} onResult={handleResult} onSkip={handleSkip} />
      </div>

      {answered && <NextButton label={last ? doneLabel : '下一题'} onClick={next} buttonRef={navRef} />}

      {results[ex.id] === 'skipped' && (
        <p className="muted lesson-practice__skipped">这题跳过了，不计分。</p>
      )}

      {silent && !answered && (
        <div className="btn-row lesson-practice__skip">
          <button type="button" className="btn" onClick={handleSkip}>
            没有发音，跳过这题（不计分）
          </button>
        </div>
      )}
    </div>
  )
}
