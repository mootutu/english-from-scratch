// S2 gate speaking (lib/gates.js type 'speaking', README "M3b additions"): tell last weekend in
// `count` sentences → record it (MediaRecorder, up to 2 minutes, kept on this device) or, without a
// microphone, say it aloud → play it back → compare with the sample, tick the checklist and pick a
// level. Saved with the attempt, never scored. While unfinished it is a draft (answers[id] = { draft });
// it becomes an answer once a level is picked, or when the learner chooses to skip speaking.
import { useEffect, useId, useRef, useState } from 'react'
import { claimPlayback, playAudio, stopAll } from '../../lib/audio'
import { canRecord, isIOS, isWeChat, useCanSpeak } from '../../lib/capability'
import { WRITING_LEVELS } from '../../lib/gates'
import { focusQuietly } from '../../lib/motion'
import { del, getTake, put } from '../../lib/recordings'
import { IconSpeaker } from '../Icons'
import { DIALOGUE_RATE, speakingTakeKey } from './s2Shared'

const MAX_MS = 120000
/** Wall-clock ms (event handlers only). */
const nowMs = () => Date.now()
const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/ogg;codecs=opus']

function pickMime() {
  try {
    if (typeof MediaRecorder.isTypeSupported !== 'function') return ''
    return MIME_CANDIDATES.find((t) => MediaRecorder.isTypeSupported(t)) || ''
  } catch {
    return ''
  }
}

function micError(err) {
  const name = err?.name || ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return isIOS()
      ? '你没有允许使用麦克风。可以在 iPhone 的「设置 → Safari → 麦克风」里改成「允许」；也可以不录音，直接大声说。'
      : '你没有允许使用麦克风。可以点地址栏左边的图标允许麦克风；也可以不录音，直接大声说。'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    return '没有找到麦克风。可以不录音，直接大声说出来。'
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return '麦克风正被别的应用占用。关掉它们再试，或者不录音，直接大声说。'
  }
  return '录音没能开始。可以再试一次，或者不录音，直接大声说。'
}

const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Why this device can't record, in Chinese (null when it can). */
function noRecordReason() {
  if (canRecord()) return null
  if (isWeChat()) return '微信里不能录音。'
  if (typeof window !== 'undefined' && window.isSecureContext === false) return '要用 https 地址打开网站才能录音。'
  return '这个浏览器不能录音。'
}

/**
 * Record / stop / play back / delete one take. onTake({ seconds }) after a take, onTake(null) after
 * deleting. onBusy(true) while the microphone is opening or recording (leaving then loses the take).
 */
function Recorder({ storageKey, text, hadTake, onTake, onBusy }) {
  const [state, setState] = useState('idle') // idle | asking | recording
  const [url, setUrl] = useState(null)
  const [ms, setMs] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const recRef = useRef(null)
  const streamRef = useRef(null)
  const timers = useRef({})
  const urlRef = useRef(null)
  const audioRef = useRef(null)
  const mounted = useRef(true)
  const mineRef = useRef(null)
  const releaseRef = useRef(null)

  useEffect(() => {
    onBusy?.(state !== 'idle')
  }, [state, onBusy])

  const show = (blob) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = URL.createObjectURL(blob)
    setUrl(urlRef.current)
  }

  // After a reload in the middle of the gate, show the take that was made in this run.
  useEffect(() => {
    if (!hadTake) return undefined
    let alive = true
    getTake(storageKey).then((t) => {
      if (alive && t?.blob && !urlRef.current) show(t.blob)
    })
    return () => {
      alive = false
    }
    // Only on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    mounted.current = true
    const t = timers.current
    return () => {
      mounted.current = false
      clearTimeout(t.stop)
      clearInterval(t.tick)
      const rec = recRef.current
      if (rec) {
        rec.onstop = null
        try {
          if (rec.state !== 'inactive') rec.stop()
        } catch {
          /* ignore */
        }
      }
      streamRef.current?.getTracks().forEach((t) => t.stop())
      audioRef.current?.pause()
      releaseRef.current?.()
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  /** Stop playing the take back (by the learner, or because something else starts). */
  function pauseMine() {
    audioRef.current?.pause()
    releaseRef.current?.()
    releaseRef.current = null
    setPlaying(false)
  }

  function stopTracks() {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  async function startRecording() {
    pauseMine()
    stopAll()
    setError('')
    setState('asking')
    setStatus('正在打开麦克风……')
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    } catch (err) {
      if (!mounted.current) return
      setState('idle')
      setStatus('')
      setError(micError(err))
      return
    }
    if (!mounted.current) {
      stream.getTracks().forEach((t) => t.stop())
      return
    }
    streamRef.current = stream
    const mime = pickMime()
    let rec
    try {
      rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream)
    } catch (err) {
      stopTracks()
      setState('idle')
      setStatus('')
      setError(micError(err))
      return
    }
    recRef.current = rec
    const chunks = []
    const startedAt = nowMs()
    rec.ondataavailable = (e) => {
      if (e.data?.size) chunks.push(e.data)
    }
    rec.onerror = () => {
      rec.onstop = null
      recRef.current = null
      clearTimeout(timers.current.stop)
      clearInterval(timers.current.tick)
      stopTracks()
      if (!mounted.current) return
      setState('idle')
      setStatus('')
      setError('录音中断了。可以再点一次「录音」。')
    }
    rec.onstop = async () => {
      clearTimeout(timers.current.stop)
      clearInterval(timers.current.tick)
      stopTracks()
      recRef.current = null
      if (!mounted.current) return
      const took = nowMs() - startedAt
      const blob = new Blob(chunks, { type: rec.mimeType || mime || chunks[0]?.type || 'audio/webm' })
      setState('idle')
      setElapsed(0)
      if (!blob.size) {
        setStatus('')
        setError('没有录到声音。检查一下麦克风，再试一次。')
        return
      }
      show(blob)
      setMs(took)
      onTake({ seconds: Math.round(took / 1000) })
      const saved = await put(storageKey, blob, text)
      if (!mounted.current) return
      setStatus(`录好了，${Math.round(took / 1000)} 秒。点「听我的录音」听一听。${saved ? '' : '这台设备不能保存录音，离开页面后会消失。'}`)
      setTimeout(() => focusQuietly(mineRef.current), 0)
    }
    try {
      rec.start(1000)
    } catch (err) {
      stopTracks()
      recRef.current = null
      setState('idle')
      setStatus('')
      setError(micError(err))
      return
    }
    setState('recording')
    setStatus(`正在录音，最长 ${MAX_MS / 60000} 分钟。说完点「停止」。`)
    timers.current.tick = setInterval(() => setElapsed(nowMs() - startedAt), 250)
    timers.current.stop = setTimeout(stop, MAX_MS)
  }

  function stop() {
    const rec = recRef.current
    try {
      if (rec && rec.state !== 'inactive') rec.stop()
    } catch {
      /* already stopped */
    }
  }

  function playMine() {
    if (playing) {
      pauseMine()
      return
    }
    if (!urlRef.current) return
    const a = new Audio(urlRef.current)
    // Through lib/audio, so the sample (听范文) or any other sound starting stops the take.
    releaseRef.current = claimPlayback(() => {
      a.pause()
      if (audioRef.current === a) setPlaying(false)
    })
    audioRef.current = a
    setPlaying(true)
    const ended = () => {
      if (audioRef.current !== a) return
      releaseRef.current?.()
      releaseRef.current = null
      setPlaying(false)
    }
    a.onended = ended
    a.onerror = () => {
      ended()
      setStatus('这段录音放不出来。再录一次试试。')
    }
    a.play().catch(ended)
  }

  async function remove() {
    pauseMine()
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
    setUrl(null)
    setMs(null)
    onTake(null)
    await del(storageKey)
    if (mounted.current) setStatus('录音已删除。')
  }

  const recording = state === 'recording'
  return (
    <div className="test-speak__rec">
      <div className="btn-row">
        <button
          type="button"
          className={`btn ${recording ? 'test-speak__stop' : 'btn--primary'}`}
          onClick={() => (state === 'asking' ? null : recording ? stop() : startRecording())}
          aria-disabled={state === 'asking' || undefined}
        >
          <span className={`test-speak__dot ${recording ? 'is-live' : ''}`} aria-hidden="true" />
          {state === 'asking' ? '正在打开麦克风……' : recording ? '停止' : url ? '重新录音' : '录音'}
        </button>
        {url && !recording && (
          <>
            <button type="button" className={`btn ${playing ? 'is-playing' : ''}`} onClick={playMine} ref={mineRef}>
              {playing ? '停止播放' : '听我的录音'}
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={remove}>
              删除录音
            </button>
          </>
        )}
      </div>
      {recording && (
        <p className="mono test-speak__clock" aria-hidden="true">
          {clock(elapsed)} / {clock(MAX_MS)}
        </p>
      )}
      {url && ms != null && !recording && <p className="muted test-speak__len">录音 {Math.round(ms / 1000)} 秒，只保存在这台设备上。</p>}
      <p className="test-speak__status" role="status" aria-live="polite">
        {status}
      </p>
      <div aria-live="assertive">{error && <p className="notice notice--warn">{error}</p>}</div>
    </div>
  )
}

export default function SpeakingQuestion({ q, testId, answer, onAnswer, onDraft }) {
  const canSpeak = useCanSpeak()
  const ids = useId()
  const final = answer?.value || null
  const draft = answer?.draft || {}
  const saved = final || draft
  const [stage, setStage] = useState(final ? 'assess' : draft.stage || 'speak')
  const [checks, setChecks] = useState(Array.isArray(saved.checks) ? saved.checks : [])
  const [self, setSelf] = useState(final?.self || null)
  const [rec, setRec] = useState({ recorded: Boolean(saved.recorded), seconds: saved.seconds ?? null })
  const [showZh, setShowZh] = useState(false)
  const [samplePlaying, setSamplePlaying] = useState(false)
  // The microphone is opening or recording: moving on now would unmount the Recorder and lose the take.
  const [recBusy, setRecBusy] = useState(false)
  const assessRef = useRef(null)
  const reason = noRecordReason()
  const key = speakingTakeKey(testId)
  const sample = q.sample || null
  const sampleText = sample?.en?.join(' ') || ''

  // Keep the state in the run: an answer once a level is picked, a draft before.
  function save(next) {
    const v = {
      self: next.self ?? self,
      checks: next.checks ?? checks,
      recorded: (next.rec ?? rec).recorded,
      seconds: (next.rec ?? rec).seconds,
      mode: (next.rec ?? rec).recorded ? 'record' : 'aloud',
    }
    if (v.self) onAnswer(v, false)
    else onDraft({ ...v, stage: next.stage ?? stage })
  }

  useEffect(() => () => stopAll(), [])

  async function playSample() {
    if (samplePlaying) {
      stopAll()
      setSamplePlaying(false)
      return
    }
    setSamplePlaying(true)
    await playAudio({ audio: null, fallbackText: sampleText, rate: DIALOGUE_RATE })
    setSamplePlaying(false)
  }

  function toAssess() {
    setStage('assess')
    save({ stage: 'assess' })
    setTimeout(() => focusQuietly(assessRef.current), 0)
  }

  return (
    <div className="test-speak">
      <p className="test-q__prompt">{q.prompt}</p>
      {q.hintsZh?.length > 0 && (
        <ul className="test-write__checklist">
          {q.hintsZh.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      )}
      <p className="muted test-write__rule">
        说 {q.count} 句左右。这一部分不计分：录下来听一听，再对照范文给自己评一级，结果会记下来，方便以后对比进步。
      </p>

      {stage === 'speak' ? (
        <>
          {reason ? (
            <div className="notice test-speak__aloud">
              <p>{reason}没关系：对着屏幕大声说出来，说完点下面的按钮，对照范文自评。</p>
            </div>
          ) : (
            <Recorder
              storageKey={key}
              text={q.prompt}
              hadTake={rec.recorded}
              onBusy={setRecBusy}
              onTake={(t) => {
                const next = t ? { recorded: true, seconds: t.seconds } : { recorded: false, seconds: null }
                setRec(next)
                save({ rec: next })
              }}
            />
          )}
          <div className="btn-row test-speak__actions">
            <button type="button" className="btn btn--primary" onClick={toAssess} disabled={recBusy}>
              {recBusy
                ? '正在录音，先点「停止」'
                : rec.recorded
                  ? '说好了，对照范文自评'
                  : reason
                    ? '说完了，对照范文自评'
                    : '不录音，大声说完了，去自评'}
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={recBusy}
              onClick={() => {
                if (!window.confirm('这次不做口语自评吗？不影响分数。')) return
                onAnswer({ self: null, checks: [], recorded: rec.recorded, seconds: rec.seconds, mode: 'none' }, true)
              }}
            >
              这次跳过口语
            </button>
          </div>
        </>
      ) : (
        <div className="test-write__assess">
          <h3 className="test-write__subtitle" tabIndex={-1} ref={assessRef}>
            和范文比一比
          </h3>
          {!reason && rec.recorded && (
            <Recorder
              storageKey={key}
              text={q.prompt}
              hadTake
              onTake={(t) => {
                const next = t ? { recorded: true, seconds: t.seconds } : { recorded: false, seconds: null }
                setRec(next)
                save({ rec: next })
              }}
            />
          )}
          {sample?.en?.length > 0 && (
            <div className="card test-speak__sample">
              <div className="test-write__mine-head">
                <span className="chip">范文</span>
                {canSpeak !== false && (
                  <button type="button" className={`btn btn--sm ${samplePlaying ? 'is-playing' : ''}`} onClick={playSample}>
                    <IconSpeaker width={16} height={16} aria-hidden="true" />
                    {samplePlaying ? '停止' : '听范文'}
                  </button>
                )}
                {sample.zh?.length > 0 && (
                  <button type="button" className="btn btn--sm btn--ghost" onClick={() => setShowZh((x) => !x)} aria-pressed={showZh}>
                    {showZh ? '隐藏中文' : '显示中文'}
                  </button>
                )}
              </div>
              <ol className="test-speak__lines">
                {sample.en.map((s, i) => (
                  <li key={`${i}-${s}`}>
                    <span lang="en">{s}</span>
                    {showZh && sample.zh?.[i] && <span className="muted test-speak__zh">{sample.zh[i]}</span>}
                  </li>
                ))}
              </ol>
              {sample.noteZh && <p className="test-write__anchor-note">{sample.noteZh}</p>}
            </div>
          )}
          {q.checklistZh?.length > 0 && (
            <fieldset className="test-speak__checks">
              <legend className="test-write__legend">你做到了哪几条？</legend>
              {q.checklistZh.map((c, i) => (
                <label key={c} className="test-speak__check">
                  <input
                    type="checkbox"
                    checked={checks.includes(i)}
                    onChange={(e) => {
                      const next = e.target.checked ? [...checks, i].sort((a, b) => a - b) : checks.filter((x) => x !== i)
                      setChecks(next)
                      save({ checks: next })
                    }}
                  />
                  <span>{c}</span>
                </label>
              ))}
            </fieldset>
          )}
          <fieldset className="test-write__self">
            <legend className="test-write__legend">和范文比，你说得怎么样？</legend>
            <div className="test-write__self-options">
              {WRITING_LEVELS.map((a) => (
                <label key={a.key} className={`test-write__self-option ${self === a.key ? 'is-picked' : ''}`}>
                  <input
                    type="radio"
                    name={`${ids}-self`}
                    value={a.key}
                    checked={self === a.key}
                    onChange={() => {
                      setSelf(a.key)
                      save({ self: a.key })
                    }}
                  />
                  <span>{a.zh}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className="muted test-write__note">
            达标：{q.count} 句左右都用了过去式，别人听得懂。优秀：还用了 first / then / after that 把事情串起来，说得比较流利。自评不影响分数。
          </p>
        </div>
      )}
    </div>
  )
}
