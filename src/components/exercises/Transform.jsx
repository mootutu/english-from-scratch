import { useEffect, useId, useRef, useState } from 'react'
import { diffSummaryZh, transformMatch } from '../../lib/compare'
import { focusQuietly } from '../../lib/motion'
import AnswerInput from '../AnswerInput'
import AudioButton from '../AudioButton'
import DiffView from './DiffView'
import './exercises.css'

/**
 * Transform a sentence (改写): see `from` and a Chinese instruction, type the new full sentence.
 * Compared with lib/compare.js transformMatch (content/README.md, "Exercise type transform").
 * A wrong answer shows a word diff against the closest accepted sentence and explainZh; the learner
 * can then try again (only the first check counts).
 * Props:
 *  - from: the sentence to change
 *  - instructionZh: what to change, in Chinese
 *  - answers: accepted full sentences (the first is the model answer)
 *  - hintZh?: shown before the first check
 *  - explainZh?: shown after a check
 *  - onResult(correct, given): once, on the first check
 */
export default function Transform({ from, instructionZh, answers = [], hintZh, explainZh, onResult }) {
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState(null) // transformMatch() + { given, attempt }
  const [attempts, setAttempts] = useState(0)
  const [firstCorrect, setFirstCorrect] = useState(null)
  const feedbackRef = useRef(null)
  const inputRef = useRef(null)
  const inputId = useId()
  const instructionId = useId()

  useEffect(() => {
    if (result) focusQuietly(feedbackRef.current)
  }, [result])

  function check(e) {
    e.preventDefault()
    if (result || !typed.trim()) return
    const r = transformMatch(typed, answers)
    const given = typed.trim()
    setResult({ ...r, given })
    setAttempts((n) => n + 1)
    if (attempts === 0) {
      setFirstCorrect(r.correct)
      onResult?.(r.correct, given)
    }
  }

  function retry() {
    setResult(null)
    // Focus after the input is enabled again.
    setTimeout(() => {
      const el = inputRef.current
      if (!el) return
      el.focus()
      const end = el.value.length
      el.setSelectionRange?.(end, end)
    }, 0)
  }

  const correct = Boolean(result?.correct)
  const others = correct ? answers.filter((a, i) => i !== result.matchIndex) : []
  const wrongLead = !result || correct ? '' : wrongLeadZh(result)
  const verdict = !result
    ? ''
    : correct
      ? `改对了：${result.closest}`
      : `${wrongLead} 参考答案：${result.closest}`

  return (
    <div className="ex ex-trans">
      <p className="ex__prompt" id={instructionId}>
        {instructionZh || '按要求改写这句话。'}
      </p>
      <div className="ex-trans__from">
        <AudioButton text={from} ariaLabel={`播放 ${from}`} />
        <span className="ex-trans__from-text" lang="en">
          {from}
        </span>
      </div>
      {hintZh && !result && attempts === 0 && <p className="ex__hint">提示：{hintZh}</p>}

      <form className="ex-trans__form" onSubmit={check}>
        <label className="sr-only" htmlFor={inputId}>
          改写后的句子
        </label>
        <AnswerInput
          ref={inputRef}
          id={inputId}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={Boolean(result)}
          placeholder="写出完整的句子"
          aria-describedby={instructionId}
        />
        {!result && (
          <button type="submit" className="btn btn--primary" disabled={!typed.trim()}>
            {attempts > 0 ? '再检查' : '检查'}
          </button>
        )}
      </form>

      <p className="sr-only" role="status" aria-live="polite">
        {verdict}
      </p>

      {result && (
        <div
          ref={feedbackRef}
          tabIndex={-1}
          className={`feedback ${correct ? 'feedback--ok' : 'feedback--bad'} ex__feedback`}
        >
          {correct ? (
            <>
              <p className="ex__feedback-text">
                {attempts > 1 && firstCorrect === false ? '这次改对了。' : '改对了。'}
              </p>
              {result.capitalMissed && <p className="ex__feedback-text">注意句首字母要大写。</p>}
              {result.markMissing && (
                <p className="ex__feedback-text">
                  句末记得加上 <strong lang="en">{markOf(result.closest)}</strong>
                </p>
              )}
            </>
          ) : (
            <>
              <p className="ex__feedback-text">{wrongLead}对照一下：</p>
              <DiffView diff={result.diff} />
            </>
          )}
          <div className="ex__listen">
            <AudioButton text={result.closest} ariaLabel={`播放 ${result.closest}`} />
            <span className="ex-trans__answer" lang="en">
              {result.closest}
            </span>
          </div>
          {others.length > 0 && (
            <p className="ex__feedback-text ex-trans__others">
              也可以写：
              {others.map((a, i) => (
                <span key={a}>
                  {i > 0 && '；'}
                  <span lang="en">{a}</span>
                </span>
              ))}
            </p>
          )}
          {explainZh && <p className="ex__feedback-text">{explainZh}</p>}
          {!correct && (
            <div className="btn-row">
              <button type="button" className="btn btn--sm" onClick={retry}>
                改一改，再试一次
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const MARK_ZH = { '.': '句号', '?': '问号', '!': '感叹号' }

function markOf(sentence) {
  const m = String(sentence).trim().match(/[.?!]$/)
  return m ? m[0] : '.'
}

/** Chinese lead for a wrong answer: what kind of difference it is. */
function wrongLeadZh(r) {
  const mark = markOf(r.closest)
  if (r.wordsOk && r.markWrong) return `单词都对了，句末应该用${MARK_ZH[mark] || '句号'}（${mark}）。`
  if (r.wordsOk) return '单词都对了，差在标点或大小写。'
  const summary = diffSummaryZh(r.diff)
  return summary ? `${summary}。` : '和参考答案不一样。'
}
