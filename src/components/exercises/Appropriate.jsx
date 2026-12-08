import { useEffect, useMemo, useRef, useState } from 'react'
import { isSilent } from '../../lib/audio'
import { useCanSpeak } from '../../lib/capability'
import { focusQuietly } from '../../lib/motion'
import AudioButton from '../AudioButton'
import { LEVEL_ZH, orderAppropriate, verdictZh } from '../../lib/appropriate'
import { useAutoPlay } from './useAutoPlay'
import './exercises.css'

const LETTERS = 'ABC'

/**
 * Which reply is appropriate (怎么说更得体, content/README.md "Exercise type appropriate").
 * A situation in Chinese, optionally the other person's line (shown, and spoken first), and 3 replies
 * in a stable shuffled order. One tap, no retry; afterwards all three are shown with their level
 * (得体 / 生硬 / 不合适) and why. Only the good option counts as right.
 * Props:
 *  - situationZh: 你……, the situation
 *  - prompt?: the other person's line (English) or null
 *  - promptAudio?: a recording of the prompt: a path under public/audio, or { audio?, say? } like
 *    choice's promptAudio (TTS of `prompt` otherwise)
 *  - options: [{ en, level: 'good'|'blunt'|'wrong', noteZh }] × 3, exactly one good
 *  - seed: stable shuffle seed (the exercise id)
 *  - onResult(correct, pickedLevel): once, on the pick
 */
export default function Appropriate({ situationZh, prompt, promptAudio, options = [], seed, onResult }) {
  const ordered = useMemo(() => orderAppropriate(options, seed), [options, seed])
  const [picked, setPicked] = useState(null) // position in `ordered`
  const feedbackRef = useRef(null)
  const canSpeak = useCanSpeak()
  const promptText = typeof prompt === 'string' ? prompt.trim() : ''
  const pa = promptAudio && typeof promptAudio === 'object' ? promptAudio : { audio: promptAudio }
  const audio = typeof pa.audio === 'string' && pa.audio ? pa.audio : undefined
  const sayText = (typeof pa.say === 'string' && pa.say.trim()) || promptText
  const silent = promptText ? isSilent({ audio, fallbackText: sayText }, canSpeak) : true
  useAutoPlay({ audio, text: sayText, enabled: Boolean(promptText) && !silent })

  useEffect(() => {
    if (picked != null) focusQuietly(feedbackRef.current)
  }, [picked])

  function pick(i) {
    if (picked != null) return
    setPicked(i)
    onResult?.(ordered[i].level === 'good', ordered[i].level)
  }

  const answered = picked != null
  const choice = answered ? ordered[picked] : null
  const good = ordered.find((o) => o.level === 'good')
  const correct = choice?.level === 'good'

  return (
    <div className="ex ex-appr">
      {situationZh && <p className="ex-appr__situation">{situationZh}</p>}

      {promptText && (
        <div className="ex-appr__prompt">
          <span className="ex-appr__who">对方说</span>
          <div className="ex-appr__line">
            <AudioButton audio={audio} text={sayText} ariaLabel={`播放对方的话：${promptText}`} />
            <span className="ex-appr__prompt-text" lang="en">
              {promptText}
            </span>
          </div>
        </div>
      )}

      <p className="ex__prompt">{promptText ? '你怎么回答最得体？' : '你怎么说最得体？'}</p>

      {!answered && (
        <div className="ex-choice__options" role="group" aria-label="三种说法">
          {ordered.map((o, i) => (
            <button type="button" key={o.index} className="ex-choice__option" onClick={() => pick(i)}>
              <span className="ex-choice__letter" aria-hidden="true">
                {LETTERS[i]}
              </span>
              <span className="ex-choice__text" lang="en">
                {o.en}
              </span>
            </button>
          ))}
        </div>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        {verdictZh(choice, good)}
      </p>

      {answered && (
        <div
          ref={feedbackRef}
          tabIndex={-1}
          className={`feedback ${correct ? 'feedback--ok' : 'feedback--bad'} ex__feedback ex-appr__feedback`}
        >
          <p className="ex__feedback-text">
            {correct ? (
              '选对了，这样说最得体。'
            ) : (
              <>
                {choice.level === 'blunt' ? '意思能懂，但听起来生硬。' : '这样说不合适。'}更得体的说法是{' '}
                <strong lang="en">{good?.en}</strong>
              </>
            )}
          </p>
          <ul className="ex-appr__list" aria-label="三种说法对比">
            {ordered.map((o, i) => (
              <li key={o.index} className={`ex-appr__item is-${o.level} ${i === picked ? 'is-picked' : ''}`}>
                <div className="ex-appr__item-head">
                  <span className={`ex-appr__level is-${o.level}`}>{LEVEL_ZH[o.level]}</span>
                  {i === picked && <span className="ex-appr__mine">你选的</span>}
                </div>
                <div className="ex-appr__line">
                  <AudioButton text={o.en} ariaLabel={`播放 ${o.en}`} />
                  <span className="ex-appr__en" lang="en">
                    {o.en}
                  </span>
                </div>
                {o.noteZh && <p className="ex-appr__note">{o.noteZh}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
