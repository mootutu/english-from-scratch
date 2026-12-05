import { useEffect, useId, useRef, useState } from 'react'
import { isSilent } from '../../lib/audio'
import { useCanSpeak } from '../../lib/capability'
import { diffSummaryZh, wordDiff } from '../../lib/compare'
import { focusQuietly } from '../../lib/motion'
import AnswerInput from '../AnswerInput'
import AudioButton from '../AudioButton'
import NoVoiceNotice from '../NoVoiceNotice'
import DiffView from './DiffView'
import { useAutoPlay } from './useAutoPlay'
import './exercises.css'

/**
 * Listen and type the sentence; compared word by word (case and punctuation don't count).
 * Props:
 *  - text: the sentence
 *  - say?: what TTS should say instead of text
 *  - audio?: recording path
 *  - hintZh?: shown before checking
 *  - onResult(correct, given): once, on the first check
 */
export default function Dictation({ text, say, audio, hintZh, onResult }) {
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState(null) // { correct, given, diff }
  const feedbackRef = useRef(null)
  const inputId = useId()
  const spoken = say || text
  const silent = isSilent({ audio, fallbackText: spoken }, useCanSpeak())
  useAutoPlay({ audio, text: spoken, enabled: !silent })

  useEffect(() => {
    if (result) focusQuietly(feedbackRef.current)
  }, [result])

  function check(e) {
    e.preventDefault()
    if (result || !typed.trim()) return
    const diff = wordDiff(typed, text)
    setResult({ correct: diff.correct, given: typed.trim(), diff })
    onResult?.(diff.correct, typed.trim())
  }

  const verdict = !result ? '' : result.correct ? `听写正确：${text}` : `${diffSummaryZh(result.diff)}。原句是：${text}`

  if (silent && !result) {
    return (
      <div className="ex ex-dict">
        <p className="ex__prompt">听一听，把这句话打出来。</p>
        <NoVoiceNotice what="这道听写题" then="所以先不作答，也不会记成绩" />
      </div>
    )
  }

  return (
    <div className="ex ex-dict">
      <p className="ex__prompt">听一听，把这句话打出来。大小写和标点不计分。</p>
      <div className="ex__listen">
        <AudioButton audio={audio} text={spoken} slow label="播放" />
        {hintZh && !result && <span className="ex__hint">提示：{hintZh}</span>}
      </div>

      <form className="ex-dict__form" onSubmit={check}>
        <label className="sr-only" htmlFor={inputId}>
          你听到的句子
        </label>
        <AnswerInput
          id={inputId}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={Boolean(result)}
          placeholder="在这里输入你听到的句子"
        />
        {!result && (
          <button type="submit" className="btn btn--primary" disabled={!typed.trim()}>
            检查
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
          className={`feedback ${result.correct ? 'feedback--ok' : 'feedback--bad'} ex__feedback`}
        >
          {result.correct ? (
            <p className="ex__feedback-text">全部写对了。</p>
          ) : (
            <>
              <p className="ex__feedback-text">{diffSummaryZh(result.diff)}。对照一下：</p>
              <DiffView diff={result.diff} />
            </>
          )}
          <div className="ex__listen">
            <AudioButton audio={audio} text={spoken} slow ariaLabel="再听一遍" />
            <span className="ex-dict__answer" lang="en">
              {text}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
