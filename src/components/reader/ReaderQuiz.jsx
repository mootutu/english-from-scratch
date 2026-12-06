import { useEffect, useRef, useState } from 'react'
import { stopAll } from '../../lib/audio'
import { focusQuietly } from '../../lib/motion'
import Choice from '../exercises/Choice'
import NextButton from '../lesson/NextButton'

/**
 * A reader's comprehension questions, one after another (existing Choice component).
 * Props:
 *  - questions: [{ id, prompt, options, answer, explainZh? }]
 *  - onFinish({ correct, total }) after the last question
 *  - headingRef: the section heading, focused when the next question appears
 *  - onStopSounds?: stops every sound on the page when moving on (default: the global stopAll)
 */
export default function ReaderQuiz({ questions = [], onFinish, headingRef, onStopSounds = stopAll }) {
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState({}) // { [questionId]: true | false }
  const answeredAtRef = useRef(0)
  const mountedRef = useRef(false)
  const q = questions[idx]
  const answered = q ? results[q.id] !== undefined : false
  const last = idx >= questions.length - 1

  // The 下一题 button that moved us on is gone: put focus back on the heading.
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    focusQuietly(headingRef?.current)
  }, [idx, headingRef])

  useEffect(() => {
    if (answered) answeredAtRef.current = Date.now()
  }, [answered])

  if (!q) return null

  function handleResult(correct) {
    if (results[q.id] !== undefined) return
    setResults((r) => ({ ...r, [q.id]: Boolean(correct) }))
  }

  function next() {
    // A held or double-pressed key right after answering must not skip past the feedback.
    if (Date.now() - answeredAtRef.current < 300) return
    onStopSounds()
    if (last) {
      const correct = questions.filter((x) => results[x.id] === true).length
      onFinish?.({ correct, total: questions.length })
    } else {
      setIdx(idx + 1)
    }
  }

  return (
    <div className="reader-quiz">
      <div className="reader-quiz__meta">
        <span className="mono muted">
          第 {idx + 1} / {questions.length} 题
        </span>
        <span className="reader-quiz__dots" aria-hidden="true">
          {questions.map((x, i) => {
            const r = results[x.id]
            const state = r === true ? 'is-ok' : r === false ? 'is-bad' : ''
            return <span key={x.id} className={`reader-quiz__dot ${state} ${i === idx ? 'is-on' : ''}`} />
          })}
        </span>
      </div>
      <div className="card reader-quiz__card">
        <Choice
          key={q.id}
          prompt={q.prompt}
          options={q.options}
          answer={q.answer}
          explainZh={q.explainZh}
          onResult={handleResult}
        />
      </div>
      {answered && <NextButton label={last ? '看结果' : '下一题'} onClick={next} />}
    </div>
  )
}
