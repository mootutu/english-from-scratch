import { useEffect, useRef, useState } from 'react'
import { isSilent, playAudio, stopAll } from '../../lib/audio'
import { useCanSpeak } from '../../lib/capability'
import { focusQuietly } from '../../lib/motion'
import AudioButton from '../AudioButton'
import { IconSnail, IconSpeaker } from '../Icons'
import NoVoiceNotice from '../NoVoiceNotice'
import './exercises.css'

/**
 * Hear a word, pick what you heard. Good for minimal pairs.
 * Props:
 *  - target: { en, say?, audio? } what is played
 *  - options: [{ id, label, sub?, audio?, say?, heard?, heardNote? }] (audio/say let the learner replay
 *    an option). heard: what the option sounds like when it differs from its label (irregular verbs:
 *    label "bring", heard "brought", heardNote "bring 的过去式"); the feedback and the compare
 *    buttons then name what was really played.
 *  - correctId
 *  - onResult(correct, pickedId)
 *  - autoPlay: play the target once on mount
 *  - prompt: instruction line (Chinese)
 *  - showSubBefore: show option `sub` before answering (default: only after)
 */
export default function ListenPick({
  target,
  options,
  correctId,
  onResult,
  autoPlay = true,
  prompt = '听一听，选出你听到的词。',
  showSubBefore = false,
}) {
  const [picked, setPicked] = useState(null)
  const [playing, setPlaying] = useState(null)
  const feedbackRef = useRef(null)
  const text = target.say || target.en
  // Nothing can be heard: don't let the learner guess (a guess would be graded).
  const silent = isSilent({ audio: target.audio, fallbackText: text }, useCanSpeak())

  async function play(rate, which) {
    setPlaying(which)
    try {
      await playAudio({ audio: target.audio, fallbackText: text, rate })
    } catch {
      /* autoplay blocked or no voice: the replay button still works */
    }
    setPlaying(null)
  }

  useEffect(() => {
    if (!autoPlay) return undefined
    let cancelled = false
    const t = setTimeout(() => {
      if (cancelled) return
      playAudio({ audio: target.audio, fallbackText: target.say || target.en }).catch(() => {})
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(t)
      stopAll()
    }
  }, [autoPlay, target.audio, target.say, target.en])

  // The options are disabled now: move focus to the feedback so it is read (callers may move it on).
  useEffect(() => {
    if (picked != null) focusQuietly(feedbackRef.current)
  }, [picked])

  function pick(id) {
    if (picked) return
    setPicked(id)
    onResult?.(id === correctId, id)
  }

  const correct = picked != null && picked === correctId
  const pickedOpt = options.find((o) => o.id === picked)
  const rightOpt = options.find((o) => o.id === correctId)
  // What an option sounds like: its label, or (heard set) the form that was played.
  const heardText = (o) => (!o ? '' : o.heard ? `${o.heard}${o.heardNote ? `（${o.heardNote}）` : ''}` : o.label)
  const soundLabel = (o) => o?.heard || o?.label || ''
  const verdict = !picked
    ? ''
    : correct
      ? `听对了：${heardText(rightOpt)}`
      : `不对。你选的是 ${pickedOpt?.label || ''}，听到的是 ${heardText(rightOpt)}。`

  if (silent && !picked) {
    return (
      <div className="ex ex-pick">
        <p className="ex__prompt">{prompt}</p>
        <NoVoiceNotice what="这道题" />
      </div>
    )
  }

  return (
    <div className="ex ex-pick">
      <p className="ex__prompt">{prompt}</p>
      <div className="ex-pick__play">
        <button
          type="button"
          className={`ex-pick__big ${playing === 'normal' ? 'is-playing' : ''}`}
          onClick={() => play(undefined, 'normal')}
          aria-label="再听一遍"
        >
          <IconSpeaker />
        </button>
        <button
          type="button"
          className={`ex-pick__slow ${playing === 'slow' ? 'is-playing' : ''}`}
          onClick={() => play(0.6, 'slow')}
          aria-label="慢速再听"
        >
          <IconSnail />
          <span>慢速</span>
        </button>
      </div>

      {/* Persistent live region: screen readers announce text added to it, not regions that appear already filled. */}
      <p className="sr-only" role="status" aria-live="polite">
        {verdict}
      </p>

      <div className="ex-pick__options" role="group" aria-label="选项">
        {options.map((o) => {
          let state = ''
          if (picked) {
            if (o.id === correctId) state = 'is-right'
            else if (o.id === picked) state = 'is-wrong'
            else state = 'is-dim'
          }
          return (
            <button
              type="button"
              key={o.id}
              className={`ex-pick__option ${state}`}
              onClick={() => pick(o.id)}
              disabled={Boolean(picked)}
              aria-pressed={picked === o.id}
            >
              <span className="ex-pick__label">{o.label}</span>
              {o.sub && (picked || showSubBefore) && <span className="ex-pick__sub">{o.sub}</span>}
            </button>
          )
        })}
      </div>

      {picked && correct && (
        <div className="feedback feedback--ok ex__feedback" ref={feedbackRef} tabIndex={-1}>
          <div className="ex__feedback-line">
            听对了：<strong className="ex__word">{soundLabel(rightOpt)}</strong>
            {rightOpt?.heard && rightOpt.heardNote && <span className="ex__hint">{rightOpt.heardNote}</span>}
            {rightOpt?.sub && <span className="ex__hint">{rightOpt.sub}</span>}
          </div>
        </div>
      )}

      {picked && !correct && (
        <div className="feedback feedback--bad ex__feedback" ref={feedbackRef} tabIndex={-1}>
          <p className="ex__feedback-text">
            你选的是 <strong>{pickedOpt?.label}</strong>，听到的是 <strong>{soundLabel(rightOpt)}</strong>
            {rightOpt?.heard && rightOpt.heardNote ? `（${rightOpt.heardNote}）` : ''}。两个都听一听，比较哪里不一样。
          </p>
          <div className="ex-pick__compare">
            <span className="ex-pick__compare-item">
              <AudioButton audio={target.audio} text={text} slow label={soundLabel(rightOpt) || '目标词'} />
            </span>
            {pickedOpt && (
              <span className="ex-pick__compare-item">
                <AudioButton
                  audio={pickedOpt.audio}
                  text={pickedOpt.say || pickedOpt.heard || pickedOpt.label}
                  slow
                  label={soundLabel(pickedOpt)}
                />
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
