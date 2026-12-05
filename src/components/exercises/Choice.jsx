import { useEffect, useRef, useState } from 'react'
import { isSilent } from '../../lib/audio'
import { useCanSpeak } from '../../lib/capability'
import { langOf } from '../../lib/compare'
import { focusQuietly } from '../../lib/motion'
import AudioButton from '../AudioButton'
import NoVoiceNotice from '../NoVoiceNotice'
import { useAutoPlay } from './useAutoPlay'
import './exercises.css'

const LETTERS = 'ABCDEFGH'

/**
 * Multiple choice (one tap, no retry).
 * Props:
 *  - prompt: question text (English or Chinese; may contain ___)
 *  - promptAudio?: { text, say?, audio? } something to hear first (listening question)
 *  - options: string[]
 *  - answer: index of the right option
 *  - explainZh?: shown after answering
 *  - onResult(correct, pickedIndex): once, on the first pick
 */
export default function Choice({ prompt, promptAudio, options = [], answer, explainZh, onResult }) {
  const [picked, setPicked] = useState(null)
  const feedbackRef = useRef(null)
  const canSpeak = useCanSpeak()
  const paText = promptAudio ? promptAudio.say || promptAudio.text : ''
  const silent = promptAudio ? isSilent({ audio: promptAudio.audio, fallbackText: paText }, canSpeak) : false
  useAutoPlay({ audio: promptAudio?.audio, text: paText, enabled: Boolean(promptAudio) && !silent })

  useEffect(() => {
    if (picked != null) focusQuietly(feedbackRef.current)
  }, [picked])

  function pick(i) {
    if (picked != null) return
    setPicked(i)
    onResult?.(i === answer, i)
  }

  const answered = picked != null
  const correct = answered && picked === answer
  const right = options[answer]
  const verdict = !answered ? '' : correct ? `答对了：${right}` : `你选的是 ${options[picked]}，正确答案是 ${right}。`

  return (
    <div className="ex ex-choice">
      {prompt && (
        <p className="ex-choice__prompt" lang={langOf(prompt)}>
          {prompt}
        </p>
      )}

      {promptAudio && silent && !answered ? (
        <NoVoiceNotice what="这道题" then="所以先不作答，也不会记成绩" />
      ) : (
        <>
          {promptAudio && (
            <div className="ex__listen">
              <AudioButton audio={promptAudio.audio} text={paText} slow label="播放" />
            </div>
          )}

          <div className="ex-choice__options" role="group" aria-label="选项">
            {options.map((o, i) => {
              let state = ''
              if (answered) {
                if (i === answer) state = 'is-right'
                else if (i === picked) state = 'is-wrong'
                else state = 'is-dim'
              }
              return (
                <button
                  type="button"
                  key={i}
                  className={`ex-choice__option ${state}`}
                  onClick={() => pick(i)}
                  disabled={answered}
                  aria-pressed={picked === i}
                >
                  <span className="ex-choice__letter" aria-hidden="true">
                    {LETTERS[i] || i + 1}
                  </span>
                  <span className="ex-choice__text" lang={langOf(o)}>
                    {o}
                  </span>
                </button>
              )
            })}
          </div>
        </>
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
          <p className="ex__feedback-text">
            {correct ? (
              <>答对了。</>
            ) : (
              <>
                正确答案是 <strong lang={langOf(right)}>{right}</strong>
                {/[.?!。？！]$/.test(String(right ?? '').trim()) ? '' : '。'}
              </>
            )}
            {explainZh && <> {explainZh}</>}
          </p>
          {promptAudio && !correct && (
            <div className="ex__listen">
              <AudioButton audio={promptAudio.audio} text={paText} slow label="再听一遍" />
              <span className="ex__hint" lang="en">
                {promptAudio.text}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
