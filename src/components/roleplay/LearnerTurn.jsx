import { useEffect, useMemo, useRef, useState } from 'react'
import { canRecord } from '../../lib/capability'
import { seededShuffle } from '../../lib/compare'
import { focusQuietly } from '../../lib/motion'
import { lineOptions, matchSpoken } from '../../lib/roleplay'
import AudioButton from '../AudioButton'
import DiffView from '../exercises/DiffView'
import { IconSpeaker } from '../Icons'
import RecordCompare from '../RecordCompare'
import useRecognition from './useRecognition'
import '../exercises/exercises.css'

const LETTERS = 'ABC'
const LEVEL_ZH = { good: '得体', blunt: '生硬', wrong: '不合适' }

const RECORD_CHECKS = [
  '句子里重要的词（名词、动词、数字）读得重一点了吗？',
  '整句是连着说的，还是一个词一个词蹦出来的？',
  '句子结尾的声调对吗？问句和陈述句不一样。',
  '速度和原音差不多吗？不用快，清楚更重要。',
]

// matchSpoken() reasons: the words are there, but the meaning is not the line's.
const MEANING_ZH = {
  negation: '词差不多都对，可是「不」对不上：要说的句子和听到的话，一个有 not 或 never，一个没有，意思就反了。',
  person: '词差不多都对，可是「你」「我」这样的人称换了，意思就变了。',
  avoid: '听起来像上面那个不太得体的说法。看着句子，再说一次。',
}

const SPEECH_ERROR_ZH = {
  'no-speech': '没听到声音。靠近麦克风一点，按「开始说」再说一次。',
  denied: '没有拿到麦克风权限，没法听你说。可以在浏览器设置里允许这个网站使用麦克风，或者改用选句子。',
  network: '这次没连上语音识别服务。可以再试一次，或者改用选句子。',
  unsupported: '这个浏览器这次没能识别英语。可以改用选句子。',
  failed: '语音识别没能开始。可以再试一次，或者改用选句子。',
}

/**
 * One learner line in a role-play.
 * Props:
 *  - lessonId, side, item: an entry of lib/roleplay learnerLines()
 *  - lesson: the lesson (for the choose-the-line options)
 *  - mode: 'speech' | 'choose'
 *  - speechOk: speech recognition passed its probe (the 改用说的 switch is offered)
 *  - onMode(mode): switch the answer mode (for this and the next lines)
 *  - seed: run number (changes the option order between runs)
 *  - onReplay(): replay the partner's last line, or null when there is none
 *  - headingRef: the turn heading (focused when the turn starts)
 *  - stopListeningRef?: a ref this turn fills with a function that drops the recognition session
 *    (the run calls it before playing a partner line, so that voice is never heard as the answer)
 *  - onDone({ firstTry, accepted, via, choiceGood })
 */
export default function LearnerTurn({ lesson, side, item, mode, speechOk, onMode, seed, onReplay, headingRef, stopListeningRef, onDone }) {
  const line = item.line
  const choices = item.choices
  const [step, setStep] = useState(choices ? 'appropriate' : 'answer')
  const [choicePick, setChoicePick] = useState(null) // index in the shuffled choices
  // Answer by choosing
  const [pick, setPick] = useState(null)
  // Answer by speaking
  const [attempts, setAttempts] = useState(0)
  const [heard, setHeard] = useState(null) // matchSpoken() result of the last attempt
  const [firstOk, setFirstOk] = useState(null) // first attempt accepted?
  const [accepted, setAccepted] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [speechError, setSpeechError] = useState(null)
  const [recordOpen, setRecordOpen] = useState(false)
  const [usedSpeech, setUsedSpeech] = useState(false)
  const feedbackRef = useRef(null)
  const rec = useRecognition()

  const shuffledChoices = useMemo(
    () => (choices ? seededShuffle(choices, `${lesson.id}:${item.index}:choices:${seed}`) : []),
    [choices, lesson.id, item.index, seed],
  )
  const options = useMemo(() => lineOptions(lesson, side, item.index, seed), [lesson, side, item.index, seed])
  const expected = useMemo(() => [item.en, ...item.alts], [item])
  // The line's blunt / wrong appropriateness choices: saying one of them is not the line.
  const avoid = useMemo(() => (choices || []).filter((c) => c.level !== 'good').map((c) => c.en), [choices])

  const choiceDone = choicePick != null
  const choiceGood = choiceDone ? shuffledChoices[choicePick]?.level === 'good' : null
  const goodChoice = shuffledChoices.find((c) => c.level === 'good')

  // Choose mode on a line with an appropriateness choice: that choice is the answer.
  const chooseByChoice = mode === 'choose' && Boolean(choices)
  // Speaking: accepted, or the line was shown (显示这句, or a line with choices after one try or a
  // recognition error) so the learner can move on when recognition keeps mishearing.
  const answered =
    step === 'answer' &&
    (mode === 'choose' ? pick != null : accepted || revealed || (Boolean(choices) && (attempts > 0 || Boolean(speechError))))
  const canFinish = chooseByChoice ? choiceDone : answered

  useEffect(() => {
    if (choicePick != null || pick != null || heard) focusQuietly(feedbackRef.current)
  }, [choicePick, pick, heard])

  // Any playback stops the microphone first: a played line must never be heard as the answer.
  const abortListening = rec.abort
  useEffect(() => {
    if (!stopListeningRef) return undefined
    stopListeningRef.current = abortListening
    return () => {
      if (stopListeningRef.current === abortListening) stopListeningRef.current = null
    }
  }, [stopListeningRef, abortListening])

  function chooseAppropriate(i) {
    if (choiceDone) return
    setChoicePick(i)
  }

  function toAnswer() {
    setStep('answer')
    // The heading stays; move focus to the answer area's first control.
    setTimeout(() => focusQuietly(headingRef?.current), 0)
  }

  function choose(i) {
    if (pick != null) return
    setPick(i)
  }

  function listen() {
    if (rec.state !== 'idle') {
      rec.stop()
      return
    }
    setSpeechError(null)
    rec.start({
      onResult: (transcripts) => {
        const r = matchSpoken(transcripts, expected, { avoid })
        setUsedSpeech(true)
        setHeard(r)
        setAttempts((n) => n + 1)
        setFirstOk((v) => (v == null ? r.ok : v))
        if (r.ok) setAccepted(true)
      },
      onError: (code) => setSpeechError(code),
    })
  }

  function reveal() {
    rec.abort()
    setRevealed(true)
    if (firstOk == null) setFirstOk(false)
  }

  function switchMode(m) {
    rec.abort()
    setSpeechError(null)
    onMode(m)
  }

  function finish() {
    rec.abort()
    let firstTry
    let via = mode
    // A failed spoken attempt (or 显示这句) before switching to choosing still counts as not first try.
    if (chooseByChoice) firstTry = Boolean(choiceGood) && firstOk !== false
    else if (mode === 'choose') firstTry = Boolean(options[pick]?.right) && firstOk !== false
    else firstTry = firstOk === true
    if (mode === 'speech' && !usedSpeech) via = 'choose'
    onDone({
      firstTry,
      accepted: chooseByChoice ? true : mode === 'choose' ? true : accepted,
      via,
      choiceGood: choices ? Boolean(choiceGood) : null,
    })
  }

  const listening = rec.state !== 'idle'
  const listenLabel = rec.state === 'starting' ? '正在打开麦克风……' : listening ? '说完了' : attempts ? '再说一次' : '开始说'

  return (
    <div className="rp-turn__body">
      <p className="rp-turn__task">
        <span className="rp-turn__task-label">你要说：</span>
        {item.zh}
      </p>
      {onReplay && (
        <div className="btn-row rp-turn__replay">
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => {
              rec.abort() // never let the partner's voice be heard as the answer
              onReplay()
            }}
          >
            <IconSpeaker width={16} height={16} />
            再听一遍对方的话
          </button>
        </div>
      )}

      {/* ---- Appropriateness choice ---- */}
      {choices && (
        <div className="rp-appr" role="group" aria-labelledby={`rp-appr-${item.index}`}>
          <p className="rp-appr__title" id={`rp-appr-${item.index}`}>
            先想一想：下面哪一句说得最得体？
          </p>
          <div className="ex-choice__options">
            {shuffledChoices.map((c, i) => {
              const state = !choiceDone ? '' : c.level === 'good' ? 'is-right' : i === choicePick ? 'is-wrong' : 'is-dim'
              return (
                <button
                  key={c.en}
                  type="button"
                  className={`ex-choice__option rp-appr__option ${state}`}
                  onClick={() => chooseAppropriate(i)}
                  disabled={choiceDone}
                  aria-pressed={choicePick === i}
                >
                  <span className="ex-choice__letter" aria-hidden="true">
                    {LETTERS[i]}
                  </span>
                  <span className="rp-appr__body">
                    <span className="ex-choice__text" lang="en">
                      {c.en}
                    </span>
                    {choiceDone && (
                      <span className="rp-appr__note">
                        <span className={`chip ${c.level === 'good' ? 'chip--ok' : 'chip--accent'}`}>{LEVEL_ZH[c.level]}</span>
                        {c.noteZh}
                      </span>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
          {choiceDone && (
            <div
              ref={step === 'appropriate' ? feedbackRef : undefined}
              tabIndex={-1}
              className={`feedback ${choiceGood ? 'feedback--ok' : 'feedback--bad'} ex__feedback rp-feedback`}
            >
              <p className="ex__feedback-text">
                {choiceGood ? (
                  '选得好，这样说对方听着舒服。'
                ) : (
                  <>
                    你选的这句{LEVEL_ZH[shuffledChoices[choicePick].level]}。这里更好的说法是{' '}
                    <strong lang="en">{goodChoice?.en}</strong>
                  </>
                )}
              </p>
              <p className="ex__feedback-text muted">每一句后面都写了原因，可以都看一看。</p>
            </div>
          )}
          {choiceDone && step === 'appropriate' && !chooseByChoice && (
            <div className="rp-next rp-turn__next">
              <button type="button" className="btn btn--primary btn--block" onClick={toAnswer}>
                {mode === 'speech' ? '下一步：把这句说出来' : '下一步：选出这句'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ---- Choose mode with an appropriateness choice: say the good line, optional recording ---- */}
      {chooseByChoice && choiceDone && <SayIt line={line} recordOpen={recordOpen} setRecordOpen={setRecordOpen} />}

      {/* ---- Answer by choosing ---- */}
      {step === 'answer' && mode === 'choose' && !chooseByChoice && (
        <div className="rp-choose">
          <p className="rp-turn__how">从下面 3 句里，选出这时候要说的话：</p>
          <div className="ex-choice__options" role="group" aria-label="选出要说的话">
            {options.map((o, i) => {
              const state = pick == null ? '' : o.right ? 'is-right' : i === pick ? 'is-wrong' : 'is-dim'
              return (
                <button
                  key={o.en}
                  type="button"
                  className={`ex-choice__option ${state}`}
                  onClick={() => choose(i)}
                  disabled={pick != null}
                  aria-pressed={pick === i}
                >
                  <span className="ex-choice__letter" aria-hidden="true">
                    {LETTERS[i]}
                  </span>
                  <span className="ex-choice__text" lang="en">
                    {o.en}
                  </span>
                </button>
              )
            })}
          </div>
          {pick != null && (
            <div
              ref={feedbackRef}
              tabIndex={-1}
              className={`feedback ${options[pick].right ? 'feedback--ok' : 'feedback--bad'} ex__feedback rp-feedback`}
            >
              <p className="ex__feedback-text">
                {options[pick].right ? '选对了。' : wrongPickZh(options[pick])}
              </p>
            </div>
          )}
          {pick != null && <SayIt line={line} recordOpen={recordOpen} setRecordOpen={setRecordOpen} />}
        </div>
      )}

      {/* ---- Answer by speaking ---- */}
      {step === 'answer' && mode === 'speech' && (
        <div className="rp-speak">
          <p className="rp-turn__how">
            {revealed || choices ? '看着句子，用英语说出来。' : '按「开始说」，用英语说出来，说完按「说完了」。'}
          </p>
          {(revealed || choices) && (
            <div className="rp-model" onClickCapture={() => rec.abort()}>
              <AudioButton audio={line.audio} text={line.say || line.en} ariaLabel={`播放 ${line.en}`} />
              <span className="rp-model__en" lang="en">
                {line.en}
              </span>
            </div>
          )}
          {!accepted && (
            <div className="btn-row rp-speak__controls">
              <button
                type="button"
                className={`btn ${listening ? 'rp-speak__btn--live' : 'btn--primary'}`}
                onClick={listen}
                aria-disabled={rec.state === 'starting' || undefined}
              >
                <span className={`rp-dot ${listening ? 'is-live' : ''}`} aria-hidden="true" />
                {listenLabel}
              </button>
              {!revealed && !choices && (
                <button type="button" className="btn btn--sm btn--ghost" onClick={reveal}>
                  显示这句
                </button>
              )}
            </div>
          )}
          <p className="rp-speak__live" role="status" aria-live="polite">
            {rec.state === 'listening' ? (rec.interim ? `听到：${rec.interim}` : '在听……') : ''}
          </p>
          {speechError && !listening && (
            <div className="notice notice--warn rp-speak__error" role="alert">
              <p>{SPEECH_ERROR_ZH[speechError] || SPEECH_ERROR_ZH.failed}</p>
            </div>
          )}
          {heard && !listening && (
            <div
              ref={feedbackRef}
              tabIndex={-1}
              className={`feedback ${heard.ok ? 'feedback--ok' : 'feedback--bad'} ex__feedback rp-feedback`}
            >
              {heard.ok ? (
                <>
                  <p className="ex__feedback-text">
                    {attempts > 1 || revealed ? '这次说清楚了。' : '说得对，对方听懂了。'}
                    {heard.bestIndex > 0 && ' 你用的是另一种说法，也很自然。'}
                  </p>
                  {!heard.diff.correct && (
                    <p className="ex__feedback-text muted">
                      听到的是：<span lang="en">{heard.heard}</span>
                    </p>
                  )}
                  {/* The line is already shown above after 显示这句 or an appropriateness choice. */}
                  {!(revealed || choices) && (
                    <div className="rp-model" onClickCapture={() => rec.abort()}>
                      <AudioButton audio={line.audio} text={line.say || line.en} ariaLabel={`播放 ${line.en}`} />
                      <span className="rp-model__en" lang="en">
                        {line.en}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p className="ex__feedback-text">
                    {heard.reason
                      ? `${MEANING_ZH[heard.reason]}下面是听到的话和这句的对照：`
                      : `${heard.score >= 0.5 ? '已经很接近了，' : '和要说的句子差得有点多，'}下面是听到的话和这句的对照：`}
                  </p>
                  <DiffView diff={heard.diff} />
                  <p className="ex__feedback-text muted">
                    划掉的是多出来或听错的词，下划线的是漏掉的词。识别也会听错，说慢一点、清楚一点再试。
                  </p>
                </>
              )}
            </div>
          )}
          {accepted && <RecordToggle line={line} recordOpen={recordOpen} setRecordOpen={setRecordOpen} optional />}
          {!accepted && (
            <div className="rp-turn__switch">
              <button type="button" className="text-link rp-link-btn" onClick={() => switchMode('choose')}>
                改用选句子
              </button>
            </div>
          )}
        </div>
      )}

      {step === 'answer' && mode === 'choose' && speechOk && !canFinish && (
        <div className="rp-turn__switch">
          <button type="button" className="text-link rp-link-btn" onClick={() => switchMode('speech')}>
            改用说的
          </button>
        </div>
      )}

      {canFinish && (
        <div className="rp-next rp-turn__next">
          <button type="button" className="btn btn--primary btn--block" onClick={finish}>
            {mode === 'speech' && !accepted && !chooseByChoice ? '先到这里，下一句' : '下一句'}
          </button>
        </div>
      )}
    </div>
  )
}

function wrongPickZh(o) {
  if (o.noteZh) return `这句不太合适：${o.noteZh}`
  if (o.zh) return `你选的这句意思是「${String(o.zh).replace(/[。.！!]+$/, '')}」，接不上对方刚才的话。`
  return '这句接不上对方刚才的话。'
}

/** After choosing: the line to say aloud, with an optional recording. */
function SayIt({ line, recordOpen, setRecordOpen }) {
  return (
    <div className="rp-say">
      <p className="rp-turn__how">现在看着句子，大声说一遍：</p>
      <div className="rp-model">
        <AudioButton audio={line.audio} text={line.say || line.en} ariaLabel={`播放 ${line.en}`} />
        <span className="rp-model__en" lang="en">
          {line.en}
        </span>
      </div>
      <RecordToggle line={line} recordOpen={recordOpen} setRecordOpen={setRecordOpen} />
    </div>
  )
}

/** Optional recording (RecordCompare). Without recording support: a short note, nothing else. */
function RecordToggle({ line, recordOpen, setRecordOpen, optional = false }) {
  const [supported] = useState(canRecord)
  if (!supported) {
    return optional ? null : <p className="muted rp-record__none">这台设备不能录音。跟着原音大声说一遍就好。</p>
  }
  return (
    <div className="rp-record">
      {!recordOpen ? (
        <button type="button" className="btn btn--sm" onClick={() => setRecordOpen(true)} aria-expanded={false}>
          录下自己说一遍（可选）
        </button>
      ) : (
        <>
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => setRecordOpen(false)} aria-expanded>
            收起录音
          </button>
          <RecordCompare text={line.en} say={line.say || undefined} audio={line.audio} checks={RECORD_CHECKS} />
        </>
      )}
    </div>
  )
}
