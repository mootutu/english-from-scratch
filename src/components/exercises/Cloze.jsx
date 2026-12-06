import { useEffect, useId, useRef, useState } from 'react'
import { splitGap } from '../../lib/compare'
import { focusQuietly } from '../../lib/motion'
import { answersMatch, normalizeAnswer } from '../../lib/normalize'
import AnswerInput from '../AnswerInput'
import AudioButton from '../AudioButton'
import './exercises.css'

/**
 * Fill the gap (___) in a sentence. With `options` the learner taps one; otherwise types it.
 * Props:
 *  - sentence: contains one ___
 *  - answers: accepted fillers (first one is shown as the answer)
 *  - options?: tap choices
 *  - hintZh?: shown before answering
 *  - explainZh?: shown after answering
 *  - onResult(correct, given): once, on the first check
 */
export default function Cloze({ sentence, answers = [], options, hintZh, explainZh, onResult }) {
  const [typed, setTyped] = useState('')
  const [given, setGiven] = useState(null) // null until checked
  const feedbackRef = useRef(null)
  const inputId = useId()
  const [before, after] = splitGap(sentence)
  const tapMode = Array.isArray(options) && options.length > 0
  const answered = given != null
  const correct = answered && answersMatch(given, answers)
  const main = answers[0] || ''
  const full = after == null ? `${before} ${main}` : `${before}${main}${after}`
  // Accepted regardless of case, but say so when the capitals were missed (Canadian, Her …).
  const caseFix =
    correct && !tapMode && !answers.includes(given)
      ? answers.find((a) => /[A-Z]/.test(a) && a.toLowerCase() === given.toLowerCase()) || null
      : null

  useEffect(() => {
    if (answered) focusQuietly(feedbackRef.current)
  }, [answered])

  function submit(value) {
    if (answered) return
    const v = normalizeAnswer(value, { keepCase: true })
    if (!v) return
    setGiven(v)
    onResult?.(answersMatch(v, answers), v)
  }

  const fill = answered ? given : tapMode ? '' : typed.trim()
  const verdict = !answered
    ? ''
    : correct
      ? `填对了：${full}${caseFix ? `。注意大小写：应该写 ${caseFix}。` : ''}`
      : `这里应该填 ${main}。`

  return (
    <div className="ex ex-cloze">
      <p className="ex__prompt">{tapMode ? '选一个词填进空格。' : '把空格里的词打出来。'}</p>
      <p className="ex-cloze__sentence" lang="en">
        {before}
        <span className={`ex-cloze__gap ${answered ? (correct ? 'is-right' : 'is-wrong') : ''}`}>
          {fill || <span className="sr-only">空格</span>}
        </span>
        {after}
      </p>
      {hintZh && !answered && <p className="ex__hint">提示：{hintZh}</p>}

      {tapMode ? (
        <div className="ex-cloze__options" role="group" aria-label="选项">
          {options.map((o, i) => {
            let state = ''
            if (answered) {
              if (answersMatch(o, answers)) state = 'is-right'
              else if (normalizeAnswer(o) === normalizeAnswer(given)) state = 'is-wrong'
              else state = 'is-dim'
            }
            return (
              <button
                type="button"
                key={i}
                lang="en"
                className={`ex-choice__option ex-cloze__option ${state}`}
                onClick={() => submit(o)}
                disabled={answered}
              >
                {o}
              </button>
            )
          })}
        </div>
      ) : (
        <form
          className="ex-cloze__form"
          onSubmit={(e) => {
            e.preventDefault()
            submit(typed)
          }}
        >
          <label className="sr-only" htmlFor={inputId}>
            填空
          </label>
          <AnswerInput
            id={inputId}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={answered}
            placeholder="在这里输入"
          />
          {!answered && (
            <button type="submit" className="btn btn--primary" disabled={!typed.trim()}>
              检查
            </button>
          )}
        </form>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        {verdict}
      </p>

      {answered && (
        <div
          ref={feedbackRef}
          tabIndex={-1}
          className={`feedback ${correct ? 'feedback--ok' : 'feedback--bad'} ex__feedback`}
        >
          {correct && <p className="ex__feedback-text">填对了。</p>}
          {caseFix && (
            <p className="ex__feedback-text">
              注意大小写：应该写 <strong lang="en">{caseFix}</strong>。
            </p>
          )}
          {!correct && (
            <p className="ex__feedback-text">
              你填的是 <strong lang="en">{given}</strong>，这里应该填 <strong lang="en">{main}</strong>。
            </p>
          )}
          <div className="ex__listen">
            <AudioButton text={full} ariaLabel={`播放 ${full}`} />
            <span className="ex-cloze__full" lang="en">
              {full}
            </span>
          </div>
          {explainZh && <p className="ex__feedback-text">{explainZh}</p>}
        </div>
      )}
    </div>
  )
}
