import { useCallback, useEffect, useRef, useState } from 'react'
import { isSilent, playAudio, stopAll } from '../lib/audio'
import { canRecord, isIOS, isWeChat, useCanSpeak } from '../lib/capability'
import { focusQuietly } from '../lib/motion'
import { del, getTake, put } from '../lib/recordings'
import { IconSpeaker } from './Icons'
import './RecordCompare.css'

/**
 * Record yourself and compare with the model (docs/ROADMAP.md, 可复用组件 → RecordCompare).
 * Props:
 *  - text: the sentence(s) to read; also what TTS says when there is no recording
 *  - say: TTS override for numbers, prices, abbreviations (optional)
 *  - audio: path under public/audio for a model recording (optional)
 *  - storageKey: keep the last take in IndexedDB under this key (optional); a saved take is only
 *    shown again while `text` is the same as when it was recorded
 *  - checks: self-check questions shown after a take (optional; generic ones by default)
 * Recording stays on this device. Without MediaRecorder / microphone it explains why in Chinese
 * and still lets the learner listen to the model.
 */

const MAX_MS = 15000
const PAUSE_MS = 450 // between the model and your take in 交替播放

const DEFAULT_CHECKS = [
  '每个词最后的辅音读出来了吗？比如 name 的 m、like 的 k。',
  '词尾有没有多加一个「呃」音？比如把 like 读成 like-a。',
  '句子结尾的声调是往下走的吗？',
  '速度和原音差不多吗？不用快，清楚更重要。',
]

// Chrome / Firefox / Android record Opus in WebM; Safari records AAC in MP4.
const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/ogg;codecs=opus']

function pickMime() {
  try {
    if (typeof MediaRecorder.isTypeSupported !== 'function') return ''
    return MIME_CANDIDATES.find((t) => MediaRecorder.isTypeSupported(t)) || ''
  } catch {
    return ''
  }
}

function explainError(err) {
  const name = err?.name || ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return isIOS()
      ? '你没有允许使用麦克风，所以录不了音。可以在 iPhone 的「设置 → Safari → 麦克风」里改成「允许」，回到这里再点「录音」。'
      : '你没有允许使用麦克风，所以录不了音。可以点地址栏左边的图标，允许这个网站使用麦克风，再点「录音」。'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    return '没有找到麦克风。接上带麦克风的耳机，或者换一台设备再试。'
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return '麦克风正被别的应用占用，比如通话或录音软件。关掉它们再试。'
  }
  return '录音没能开始。可以刷新页面再试，或者换用 iPhone 的 Safari、电脑上的 Edge。'
}

const secs = (ms) => Math.max(0, Math.round(ms / 1000))
const clock = (ms) => `0:${String(Math.min(99, Math.floor(ms / 1000))).padStart(2, '0')}`

export default function RecordCompare({ text, say, audio, storageKey, checks = DEFAULT_CHECKS }) {
  const canSpeak = useCanSpeak()
  const [supported] = useState(canRecord)
  const [wechat] = useState(isWeChat)
  const [recState, setRecState] = useState('idle') // idle | asking | recording
  const [take, setTake] = useState(null) // { url, ms }
  const [playing, setPlaying] = useState(null) // null | mine | model | both
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState(null)
  const [status, setStatus] = useState('')

  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const timersRef = useRef({ stop: null, tick: null })
  const urlRef = useRef(null)
  const mineRef = useRef(null) // { audio, settle }
  const tokenRef = useRef(0)
  const mountedRef = useRef(true)
  const mineBtnRef = useRef(null)
  const focusMineRef = useRef(false)

  const modelText = say || text
  const modelSilent = isSilent({ audio, fallbackText: modelText }, canSpeak)

  const showTake = useCallback((blob, ms = null) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    const url = URL.createObjectURL(blob)
    urlRef.current = url
    setTake({ url, ms })
  }, [])

  function clearTimers() {
    clearTimeout(timersRef.current.stop)
    clearInterval(timersRef.current.tick)
    timersRef.current = { stop: null, tick: null }
  }

  function stopTracks() {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  function stopMine() {
    const m = mineRef.current
    mineRef.current = null
    if (m) {
      m.audio.pause()
      m.settle(false)
    }
  }

  function stopPlayback() {
    tokenRef.current += 1
    stopMine()
    stopAll()
    setPlaying(null)
  }

  // Load the last saved take for this key, if it was recorded for this text.
  useEffect(() => {
    if (!storageKey) return undefined
    let alive = true
    getTake(storageKey).then((saved) => {
      if (!alive || !saved || urlRef.current) return
      if (saved.text != null && saved.text !== text) return
      showTake(saved.blob)
    })
    return () => {
      alive = false
    }
  }, [storageKey, text, showTake])

  // Clean up everything when leaving the page.
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      tokenRef.current += 1
      clearTimers()
      const rec = recorderRef.current
      if (rec) {
        rec.onstop = null
        try {
          if (rec.state !== 'inactive') rec.stop()
        } catch {
          /* ignore */
        }
      }
      stopTracks()
      stopMine()
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
  }, [])

  // After a take is ready, move focus to 播放我的 (the button exists only from then on).
  useEffect(() => {
    if (focusMineRef.current && take && recState === 'idle') {
      focusMineRef.current = false
      focusQuietly(mineBtnRef.current)
    }
  }, [take, recState])

  async function startRecording() {
    stopPlayback()
    setError(null)
    setRecState('asking')
    setStatus('正在打开麦克风……')
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      })
    } catch (err) {
      if (!mountedRef.current) return
      setRecState('idle')
      setStatus('')
      setError(explainError(err))
      return
    }
    if (!mountedRef.current) {
      stream.getTracks().forEach((t) => t.stop())
      return
    }
    streamRef.current = stream

    const mime = pickMime()
    let rec
    try {
      rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream)
    } catch {
      try {
        rec = new MediaRecorder(stream)
      } catch (err) {
        stopTracks()
        setRecState('idle')
        setStatus('')
        setError(explainError(err))
        return
      }
    }
    recorderRef.current = rec
    const chunks = []
    const startedAt = Date.now()
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data)
    }
    rec.onerror = () => {
      // A stop event follows the error: don't turn the partial recording into a take
      // (or save it over the last good one).
      rec.onstop = null
      recorderRef.current = null
      clearTimers()
      stopTracks()
      if (!mountedRef.current) return
      setRecState('idle')
      setStatus('')
      setError('录音中断了。可以再点一次「录音」。')
    }
    rec.onstop = async () => {
      clearTimers()
      stopTracks()
      recorderRef.current = null
      if (!mountedRef.current) return
      const ms = Date.now() - startedAt
      const blob = new Blob(chunks, { type: rec.mimeType || mime || chunks[0]?.type || 'audio/webm' })
      setRecState('idle')
      setElapsed(0)
      if (!blob.size) {
        setStatus('')
        setError('没有录到声音。检查一下麦克风，再试一次。')
        return
      }
      focusMineRef.current = true
      showTake(blob, ms)
      const saved = storageKey ? await put(storageKey, blob, text) : false
      if (!mountedRef.current) return
      const keep = storageKey && !saved ? '这台设备不能保存录音，离开页面后会消失。' : ''
      const next = modelSilent ? '点「播放我的」听一听。' : '点「交替播放」，先听原音，再听你自己。'
      setStatus(`录好了，${secs(ms)} 秒。${next}${keep}`)
    }

    try {
      rec.start(1000)
    } catch (err) {
      stopTracks()
      recorderRef.current = null
      setRecState('idle')
      setStatus('')
      setError(explainError(err))
      return
    }
    setElapsed(0)
    setRecState('recording')
    setStatus(`正在录音，最长 ${secs(MAX_MS)} 秒。读完点「停止」。`)
    timersRef.current.tick = setInterval(() => setElapsed(Date.now() - startedAt), 250)
    timersRef.current.stop = setTimeout(stopRecording, MAX_MS)
  }

  function stopRecording() {
    const rec = recorderRef.current
    if (!rec) return
    try {
      if (rec.state !== 'inactive') rec.stop()
    } catch {
      /* already stopped */
    }
  }

  function playMineAudio() {
    return new Promise((resolve) => {
      if (!urlRef.current) {
        resolve(false)
        return
      }
      const a = new Audio(urlRef.current)
      let settled = false
      const settle = (ok) => {
        if (settled) return
        settled = true
        if (mineRef.current?.audio === a) mineRef.current = null
        resolve(ok)
      }
      mineRef.current = { audio: a, settle }
      a.onended = () => settle(true)
      a.onerror = () => settle(false)
      a.play().catch(() => settle(false))
    })
  }

  async function play(which) {
    if (playing === which) {
      stopPlayback()
      return
    }
    stopPlayback()
    const token = tokenRef.current
    setPlaying(which)
    if (which === 'model' || which === 'both') {
      await playAudio({ audio, fallbackText: modelText })
      if (token !== tokenRef.current) return
      if (which === 'both') await new Promise((r) => setTimeout(r, PAUSE_MS))
      if (token !== tokenRef.current) return
    }
    if (which === 'mine' || which === 'both') {
      const ok = await playMineAudio()
      if (token !== tokenRef.current) return
      if (!ok) setStatus('这段录音放不出来。再录一次试试。')
    }
    setPlaying(null)
  }

  async function removeTake() {
    stopPlayback()
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
    setTake(null)
    if (storageKey) await del(storageKey)
    if (mountedRef.current) setStatus('录音已删除。')
  }

  const modelButton = (
    <button
      type="button"
      className={`btn btn--sm record-compare__btn ${playing === 'model' ? 'is-playing' : ''}`}
      onClick={() => play('model')}
      disabled={modelSilent || recState !== 'idle'}
    >
      <IconSpeaker aria-hidden="true" />
      {playing === 'model' ? '停止播放' : '播放原音'}
    </button>
  )

  if (!supported) {
    return (
      <div className="record-compare">
        <p className="record-compare__title">跟读对比</p>
        <div className="notice notice--warn">
          <p>
            {wechat
              ? '微信里不能录音。点右上角「···」，选「在浏览器中打开」，就能录下自己的声音和原音对比。'
              : typeof window !== 'undefined' && window.isSecureContext === false
                ? '要用 https 地址打开网站才能录音。'
                : '这个浏览器不能录音。推荐用 iPhone 的 Safari，或电脑上的 Edge、Chrome。'}
            你仍然可以先听原音，再自己大声跟读。
          </p>
        </div>
        <div className="btn-row record-compare__row">{modelButton}</div>
      </div>
    )
  }

  const recording = recState === 'recording'
  const recLabel = recState === 'asking' ? '正在打开麦克风……' : recording ? '停止' : take ? '重新录音' : '录音'

  return (
    <div className="record-compare">
      <p className="record-compare__title">跟读对比</p>
      <p className="record-compare__hint muted">
        先听原音，再点「录音」读一遍（最长 {secs(MAX_MS)} 秒）。录音只保存在这台设备上。
      </p>
      {wechat && (
        <p className="record-compare__hint muted">微信里录音常常用不了。不行的话，点右上角「···」在浏览器中打开。</p>
      )}

      <div className="btn-row record-compare__row">
        {modelButton}
        <button
          type="button"
          className={`btn btn--sm record-compare__btn ${recording ? 'record-compare__btn--rec' : 'btn--primary'}`}
          onClick={() => {
            if (recState === 'asking') return
            if (recording) stopRecording()
            else startRecording()
          }}
          aria-disabled={recState === 'asking' || undefined}
        >
          <span className={`record-compare__dot ${recording ? 'is-live' : ''}`} aria-hidden="true" />
          {recLabel}
        </button>
      </div>

      {recording && (
        <div className="record-compare__meter" aria-hidden="true">
          <div className="progress record-compare__progress">
            <div className="progress__bar" style={{ width: `${Math.min(100, (elapsed / MAX_MS) * 100)}%` }} />
          </div>
          <span className="mono record-compare__clock">
            {clock(elapsed)} / {clock(MAX_MS)}
          </span>
        </div>
      )}

      {take && recState === 'idle' && (
        <>
          <div className="btn-row record-compare__row">
            <button
              ref={mineBtnRef}
              type="button"
              className={`btn btn--sm record-compare__btn ${playing === 'mine' ? 'is-playing' : ''}`}
              onClick={() => play('mine')}
            >
              {playing === 'mine' ? '停止播放' : '播放我的'}
            </button>
            <button
              type="button"
              className={`btn btn--sm record-compare__btn ${playing === 'both' ? 'is-playing' : ''}`}
              onClick={() => play('both')}
              disabled={modelSilent}
            >
              {playing === 'both' ? '停止播放' : '交替播放（原音 → 我的）'}
            </button>
            <button type="button" className="btn btn--sm btn--ghost record-compare__btn" onClick={removeTake}>
              删除录音
            </button>
          </div>
          {checks?.length > 0 && (
            <div className="record-compare__checks">
              <p className="record-compare__checks-title">对比着听，问问自己：</p>
              <ul>
                {checks.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {modelSilent && (
        <p className="record-compare__hint muted">这台设备没有英语发音，听不到原音。你仍然可以录音，回放自己的声音。</p>
      )}

      <p className="record-compare__status" role="status" aria-live="polite">
        {status}
      </p>
      <div aria-live="assertive">{error && <p className="notice notice--warn record-compare__error">{error}</p>}</div>
    </div>
  )
}
