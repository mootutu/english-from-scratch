// S2 gate question bodies (lib/gates.js types irregular, dialogue-choice, dialogue-cloze).
// Like the rest of the gate they show no right/wrong while answering. onAnswer(value, moveFocus).
//
// Dialogues: each one may be played up to MAX_PLAYS times (the count is shared by its questions and
// kept in the run's answers as "plays:<dialogueId>" = { plays, revealed }), at 0.85 (S3 quizzes: the
// dialogue's `rate`, 0.9), one TTS voice per speaker when the device has two
// (components/lesson/dialogueSpeech). On the dialogue's last question,
// once all of its questions are answered, the learner may read the transcript; that locks the answers.
// A device that can play nothing gets a way out of the whole listening section (skipped, not scored).
import { useEffect, useRef, useState } from 'react'
import { isSilent, stopAll } from '../../lib/audio'
import { useCanSpeak } from '../../lib/capability'
import { langOf, splitGap } from '../../lib/compare'
import { focusQuietly } from '../../lib/motion'
import { IconSpeaker } from '../Icons'
import { dialogueVoices, playLine, speakerIndexMap } from '../lesson/dialogueSpeech'
import { ClozeQuestion, TestOptions, TypedAnswer } from './S1Questions'
import { DIALOGUE_RATE, MAX_PLAYS, playsKey } from './s2Shared'

const LINE_PAUSE_MS = 450

/* ------------------------------------------------------------------ irregular */

/** 不规则动词：type the past form, either alone (base + 中文) or in the example sentence. */
export function IrregularQuestion({ q, answer, onAnswer }) {
  const value = answer && !answer.skipped ? answer.value : null
  if (q.kind === 'cloze') {
    return (
      <>
        <ClozeQuestion q={{ ...q, options: null, hintZh: null }} answer={answer} onAnswer={onAnswer} />
        {q.sentenceZh && <p className="muted test-q__hint">意思：{q.sentenceZh}</p>}
      </>
    )
  }
  return (
    <div className="test-type">
      <p className="test-q__prompt">{q.prompt}</p>
      <p className="test-irr">
        <span className="test-irr__base" lang="en">
          {q.base}
        </span>
        <span className="muted">{q.zh}</span>
        <span className="test-irr__arrow" aria-hidden="true">
          →
        </span>
        <span className="test-irr__blank" aria-hidden="true">
          ？
        </span>
      </p>
      <TypedAnswer initial={value} onAnswer={onAnswer} label={`${q.base} 的过去式`} placeholder="过去式" />
    </div>
  )
}

/* ------------------------------------------------------------------ dialogue */

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * The play button with its count. Counts a play when it starts (onPlayDelta(+1)); a play that produced
 * no sound is given back (onPlayDelta(-1)). stopRef.current stops a play for good (the transcript
 * was opened): its cut-off line must not end the loop as "nothing could be heard".
 */
function DialoguePlayer({ dialogue, plays, onPlayDelta, onFailed, locked, stopRef }) {
  const [voices, setVoices] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [line, setLine] = useState(-1)
  const tokenRef = useRef(0)
  const speakers = speakerIndexMap(dialogue.lines)
  const names = Object.keys(speakers).filter(Boolean)
  const left = Math.max(0, MAX_PLAYS - plays)
  // S3 unit quizzes set the dialogue's own rate (0.9); the S2 gate plays at DIALOGUE_RATE.
  const rate = dialogue.rate || DIALOGUE_RATE

  useEffect(() => {
    let alive = true
    dialogueVoices()
      .then((v) => alive && setVoices(v))
      .catch(() => alive && setVoices([]))
    return () => {
      alive = false
      tokenRef.current += 1
      stopAll()
    }
  }, [])

  async function play() {
    if (playing || left <= 0 || locked) return
    tokenRef.current += 1
    const token = tokenRef.current
    const v = voices || (await dialogueVoices().catch(() => []))
    if (tokenRef.current !== token) return
    onPlayDelta(1)
    setPlaying(true)
    let heard = 0
    for (let i = 0; i < dialogue.lines.length; i += 1) {
      setLine(i)
      const l = dialogue.lines[i]
      let used = 'none'
      try {
        used = await playLine(l, v, speakers[l.speaker] || 0, rate)
      } catch {
        used = 'none'
      }
      if (tokenRef.current !== token) return
      if (used !== 'none') heard += 1
      else if (!heard) break // nothing comes out: don't read the rest into silence
      if (i < dialogue.lines.length - 1) await wait(LINE_PAUSE_MS)
      if (tokenRef.current !== token) return
    }
    setPlaying(false)
    setLine(-1)
    if (!heard) {
      onPlayDelta(-1) // give the play back
      onFailed()
    }
  }

  function stop() {
    tokenRef.current += 1
    stopAll()
    setPlaying(false)
    setLine(-1)
  }

  // A handle for the parent (the transcript button), kept current like a ref callback.
  useEffect(() => {
    if (!stopRef) return undefined
    stopRef.current = stop
    return () => {
      if (stopRef.current === stop) stopRef.current = null
    }
  })

  return (
    <div className="test-dlg__player">
      <div className="test-q__play">
        <button
          type="button"
          className={`test-q__big ${playing ? 'is-playing' : ''}`}
          onClick={playing ? stop : play}
          disabled={!playing && (left <= 0 || locked)}
          aria-label={
            playing ? '停止播放' : locked ? '看过原文，不能再播放' : left > 0 ? `播放对话，还能播 ${left} 次` : '播放次数已用完'
          }
        >
          <IconSpeaker />
        </button>
        <div className="test-dlg__meta">
          <p className="test-dlg__left">
            {playing ? (
              <>
                正在播放第 <span className="mono">{line + 1}</span> / <span className="mono">{dialogue.lines.length}</span> 句
              </>
            ) : locked ? (
              '看过原文，不能再播放'
            ) : left > 0 ? (
              <>
                {plays ? '再听一遍' : '播放对话'} · 还能播 <span className="mono">{left}</span> 次
              </>
            ) : (
              `${MAX_PLAYS} 次已经播完了`
            )}
          </p>
          <p className="muted test-dlg__who">
            {names.length >= 2 ? `${names.join(' 和 ')} 在对话` : '两个人在对话'}
            {voices?.length >= 2 ? '，两个人的声音不一样' : ''}。{rate < 0.9 ? '语速稍慢。' : '语速接近正常。'}
          </p>
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {playing ? '正在播放对话' : ''}
      </p>
    </div>
  )
}

/** Read-only answer once the transcript has been opened. */
function LockedAnswer({ q, value }) {
  const label = q.type === 'dialogue-choice' ? q.options.find((o) => o.id === value)?.label : value
  return (
    <p className="test-dlg__locked">
      你的答案：
      {label ? (
        <strong lang={langOf(label) === 'en' ? 'en' : undefined}>{label}</strong>
      ) : (
        <span className="muted">（没有作答）</span>
      )}
      <span className="muted">（看过原文，不能再改）</span>
    </p>
  )
}

/** The transcript, speaker by speaker. */
export function DialogueTranscript({ dialogue }) {
  return (
    <ol className="test-dlg__lines" aria-label="对话原文">
      {dialogue.lines.map((l, i) => (
        <li key={`${i}-${l.en}`} className="test-dlg__line">
          {l.speaker && <span className="test-dlg__speaker">{l.speaker}</span>}
          <span lang="en">{l.en}</span>
        </li>
      ))}
    </ol>
  )
}

/**
 * 听力对话: the dialogue's player, its questions (the current one to answer), and, once they are all
 * answered, the transcript. `section` has `dialogues` and `questions`; `answers` is the whole run.
 * `nextZh`: what comes after the listening section (said when a silent device skips it).
 */
export function DialogueQuestion({ q, section, answer, answers, onAnswer, onMeta, onSkipSection, nextZh = '阅读' }) {
  const canSpeak = useCanSpeak()
  const dialogues = section.dialogues || []
  const di = dialogues.findIndex((d) => d.id === q.dialogueId)
  const dialogue = dialogues[di]
  const own = section.questions.filter((x) => x.dialogueId === q.dialogueId)
  const k = own.findIndex((x) => x.id === q.id)
  const meta = answers[playsKey(q.dialogueId)] || {}
  const plays = meta.plays || 0
  const revealed = Boolean(meta.revealed)
  const [failed, setFailed] = useState(0)
  const transcriptRef = useRef(null)
  const stopPlayerRef = useRef(null)
  const value = answer && !answer.skipped ? answer.value : null
  const isDone = (x) => answers[x.id] && (answers[x.id].skipped || answers[x.id].value != null)
  const allDone = own.every(isDone)
  const last = k === own.length - 1
  const leftInSection = section.questions.filter((x) => !isDone(x)).length

  if (!dialogue) return <p className="muted">这段对话没有找到。</p>
  const silent = q.sounds.length > 0 && q.sounds.every((s) => isSilent(s, canSpeak))

  const skipSection = (
    <button type="button" className="btn" onClick={onSkipSection}>
      跳过整个听力部分（{leftInSection} 题，不计分）
    </button>
  )

  if (silent) {
    return (
      <>
        <p className="test-q__prompt">
          对话 {di + 1} / {dialogues.length}
          {dialogue.titleZh ? `：${dialogue.titleZh}` : ''}
        </p>
        <div className="notice notice--warn">
          <p>
            这台设备没有英语发音，放不出对话，听力题只能靠猜。可以跳过整个听力部分，这部分不计分，接着做{nextZh}。换到 iPhone
            的 Safari 或电脑上的 Edge 可以做全部题目。
          </p>
        </div>
        <div className="btn-row">{skipSection}</div>
      </>
    )
  }

  return (
    <div className="test-dlg">
      <p className="test-dlg__title">
        对话 <span className="mono">{di + 1}</span> / <span className="mono">{dialogues.length}</span>
        {dialogue.titleZh ? `：${dialogue.titleZh}` : ''}
      </p>
      {k === 0 && plays === 0 && <p className="muted test-dlg__tip">先看下面的题，再播放。每段对话最多播 {MAX_PLAYS} 次。可以边听边答，换到下一题对话也不会停。</p>}

      <DialoguePlayer
        key={dialogue.id}
        dialogue={dialogue}
        plays={plays}
        locked={revealed}
        stopRef={stopPlayerRef}
        onPlayDelta={(d) =>
          onMeta(playsKey(dialogue.id), (m = {}) => ({ ...m, plays: Math.max(0, (m.plays || 0) + d) }))
        }
        onFailed={() => setFailed((n) => n + 1)}
      />

      {own.length > 1 && (
        <ol className="test-dlg__qs" aria-label="这段对话的题">
          {own.map((x, i) => (
            <li key={x.id} className={`test-dlg__q ${i === k ? 'is-current' : ''} ${isDone(x) ? 'is-done' : ''}`}>
              <span className="mono">{i + 1}</span>
              <span lang={x.type === 'dialogue-cloze' ? 'en' : undefined}>{x.type === 'dialogue-cloze' ? x.sentence : x.prompt}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="test-dlg__body" key={q.id}>
        <p className="muted test-dlg__now">
          第 {k + 1} 题{own.length > 1 ? ` / 共 ${own.length} 题` : ''}
        </p>
        {revealed ? (
          <>
            {q.type === 'dialogue-cloze' && (
              <p className="test-q__sentence" lang="en">
                {splitGap(q.sentence)[0]}
                <span className="test-cloze__gap is-filled">{value || ' '}</span>
                {splitGap(q.sentence)[1]}
              </p>
            )}
            {q.type === 'dialogue-choice' && <p className="test-q__prompt">{q.prompt}</p>}
            <LockedAnswer q={q} value={value} />
          </>
        ) : q.type === 'dialogue-cloze' ? (
          <ClozeQuestion q={{ ...q, options: null, hintZh: null }} answer={answer} onAnswer={onAnswer} />
        ) : (
          <>
            <p className="test-q__sentence">{q.prompt}</p>
            <TestOptions options={q.options} picked={value} onPick={(id) => onAnswer(id, false)} zh={q.optionsZh} />
          </>
        )}
      </div>

      {last && allDone && (
        <div className="test-dlg__reveal">
          {revealed ? (
            <>
              <h3 className="test-dlg__reveal-title" tabIndex={-1} ref={transcriptRef}>
                对话原文
              </h3>
              <DialogueTranscript dialogue={dialogue} />
            </>
          ) : (
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => {
                if (stopPlayerRef.current) stopPlayerRef.current()
                else stopAll()
                onMeta(playsKey(dialogue.id), (m = {}) => ({ ...m, revealed: true }))
                setTimeout(() => focusQuietly(transcriptRef.current), 0)
              }}
            >
              看对话原文（看了以后这段的答案不能再改）
            </button>
          )}
        </div>
      )}

      {failed > 0 && (
        <div className="notice notice--warn test-dlg__failed">
          <p>没有放出声音。可以检查一下音量再试；还是听不到的话，可以跳过整个听力部分，不计分。</p>
          <div className="btn-row">{skipSection}</div>
        </div>
      )}
    </div>
  )
}
