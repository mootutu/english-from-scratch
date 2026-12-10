// S3 gate speaking (README "M4b additions > Speaking in the gate"), saved with the attempt, never scored:
//  - ReadAloudQuestion (type 'read-aloud'): read one sentence aloud. With speech recognition that
//    passed its probe (lib/capability probeRecognition), the transcript is compared with the sentence
//    (lib/roleplay matchSpoken) and the share of words heard is shown; otherwise the learner records
//    it (RecordCompare; no microphone: reads it aloud) and picks how it went.
//  - SituationQuestion (type 'situation'): the situation and the other person's line (spoken), the
//    learner records an answer (or says it aloud), then sees the sample and ticks the checklist.
// onAnswer(value, moveFocus); a situation is an answer from the moment the sample is shown.
import { useEffect, useId, useRef, useState } from 'react'
import { playAudio, stopAll } from '../../lib/audio'
import { hasRecognition, lastRecognitionProbe, probeRecognition, useCanSpeak } from '../../lib/capability'
import { focusQuietly } from '../../lib/motion'
import { matchSpoken } from '../../lib/roleplay'
import AudioButton from '../AudioButton'
import DiffView from '../exercises/DiffView'
import { IconSpeaker } from '../Icons'
import RecordCompare from '../RecordCompare'
import useRecognition from '../roleplay/useRecognition'
import { Recorder } from './SpeakingQuestion'
import { noRecordReason } from './s2Shared'
import { READ_SELF, S3_GATE_RATE, readTakeKey, situationTakeKey } from './s3Shared'

const PROBE_TEXT = {
  ok: '能用。读的时候按「开始读」，网站会听你读出了多少个词。',
  network: '连不上识别服务。在中国大陆，Chrome 的语音识别依赖谷歌服务器，通常用不了。这次改用录音自评。',
  denied: '没有拿到麦克风权限，没法测试。可以在浏览器设置里允许这个网站使用麦克风，再测一次；不测也可以录音自评。',
  unsupported: '这个浏览器不能识别英语。这次改用录音自评。',
  unknown: '没测出来。可以再测一次，如果弹出麦克风权限，请点「允许」。不测也可以录音自评。',
}

const LISTEN_ERROR = {
  'no-speech': '没有听到声音。靠近麦克风，再点「开始读」。',
  network: '连不上识别服务。这句改用录音自评。',
  denied: '没有拿到麦克风权限。可以在浏览器设置里允许麦克风；这句先改用录音自评。',
  unsupported: '这个浏览器识别不了英语。这句改用录音自评。',
  failed: '识别没能开始。可以再试一次，或者改用录音自评。',
}

const READ_CHECKS = [
  '重音落在该重读的词上了吗？比如 VISit、SATurday。',
  '每个词最后的辅音读出来了吗？',
  '该停顿的地方停了吗？没有一个词一个词地蹦。',
  '速度和示范差不多吗？清楚比快更重要。',
]

const pct = (x) => Math.round((Number(x) || 0) * 100)

/** 测试语音识别 (once per page session; the verdict is kept by lib/capability). */
function ProbeBox({ probe, probing, onProbe }) {
  return (
    <div className="notice test-read__probe">
      <p>
        这台设备也许能用语音识别给朗读打分。要先测一次：用到麦克风，几秒钟，可以说一句 hello。不测也可以，录下来听一听，再自己评。
      </p>
      <div className="btn-row">
        <button type="button" className="btn btn--sm" onClick={onProbe} aria-disabled={probing || undefined}>
          {probing ? '正在测试……' : probe ? '再测一次' : '测试语音识别'}
        </button>
      </div>
      <p className="test-read__status" role="status" aria-live="polite">
        {probe && !probing ? PROBE_TEXT[probe] : ''}
      </p>
    </div>
  )
}

export function ReadAloudQuestion({ q, testId, answer, onAnswer }) {
  const v = answer?.value || null
  const [api] = useState(hasRecognition)
  const [probe, setProbe] = useState(lastRecognitionProbe)
  const [probing, setProbing] = useState(false)
  const speechOk = api && probe === 'ok'
  const [mode, setMode] = useState(() => (v?.mode === 'self' ? 'self' : speechOk ? 'speech' : 'self'))
  const [last, setLast] = useState(null) // matchSpoken() result of the last try
  const [error, setError] = useState('')
  const [showZh, setShowZh] = useState(false)
  const rec = useRecognition()
  const abortRef = useRef(null)
  const aliveRef = useRef(true)
  const resultRef = useRef(null)
  const ids = useId()

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      abortRef.current?.abort()
      stopAll()
    }
  }, [])

  async function runProbe() {
    if (probing) return
    setProbing(true)
    setProbe(null)
    stopAll()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    const result = await probeRecognition({ signal: ctrl.signal })
    if (abortRef.current === ctrl) abortRef.current = null
    if (!aliveRef.current) return
    const verdict = ctrl.signal.aborted ? lastRecognitionProbe() : result
    setProbe(verdict)
    setProbing(false)
    if (verdict === 'ok') setMode('speech')
  }

  function listen() {
    if (rec.state !== 'idle') {
      rec.stop()
      return
    }
    setError('')
    rec.start({
      onResult(transcripts) {
        const m = matchSpoken(transcripts, [q.en])
        setLast(m)
        const prev = v?.mode === 'speech' ? v : null
        const better = !prev || m.score > (prev.score ?? 0) || (m.ok && !prev.ok)
        onAnswer(better ? { mode: 'speech', heard: m.heard, score: m.score, ok: m.ok } : prev, false)
        setTimeout(() => focusQuietly(resultRef.current), 0)
      },
      onError(code) {
        setError(LISTEN_ERROR[code] || LISTEN_ERROR.failed)
        if (code === 'network' || code === 'denied' || code === 'unsupported') setMode('self')
      },
    })
  }

  const listening = rec.state !== 'idle'
  const best = v?.mode === 'speech' ? v : null

  return (
    <div className="test-read">
      <p className="test-q__prompt">
        第 {q.index} / {q.of} 句：{q.prompt}先在心里默读一遍，再出声读。
      </p>
      <p className="test-read__sentence" lang="en">
        {q.en}
      </p>
      {q.focusZh && <p className="test-read__focus">{q.focusZh}</p>}
      {q.zh && (
        <div className="test-read__zh">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setShowZh((x) => !x)} aria-expanded={showZh}>
            {showZh ? '隐藏中文' : '看中文意思'}
          </button>
          {showZh && <p className="muted">{q.zh}</p>}
        </div>
      )}

      {api && !speechOk && <ProbeBox probe={probe} probing={probing} onProbe={runProbe} />}

      {speechOk && (
        <div className="segmented test-read__mode" role="group" aria-label="怎么读">
          <button type="button" aria-pressed={mode === 'speech'} onClick={() => setMode('speech')}>
            语音识别
          </button>
          <button
            type="button"
            aria-pressed={mode === 'self'}
            onClick={() => {
              rec.abort()
              setMode('self')
            }}
          >
            录音自评
          </button>
        </div>
      )}

      {mode === 'speech' && speechOk ? (
        <div className="test-read__speech">
          <div className="btn-row">
            <button type="button" className={`btn ${listening ? 'test-speak__stop' : 'btn--primary'}`} onClick={listen}>
              <span className={`test-speak__dot ${listening ? 'is-live' : ''}`} aria-hidden="true" />
              {rec.state === 'starting' ? '正在打开麦克风……' : listening ? '读完了，停止' : best ? '再读一次' : '开始读'}
            </button>
            <AudioButton text={q.say || q.en} rate={S3_GATE_RATE} label="听示范" hideBadge />
          </div>
          <p className="test-read__status" role="status" aria-live="polite">
            {listening ? `正在听……${rec.interim ? `「${rec.interim}」` : ''}` : ''}
          </p>
          <div aria-live="assertive">{error && <p className="notice notice--warn">{error}</p>}</div>
          {last && (
            <div className="card test-read__result" ref={resultRef} tabIndex={-1}>
              <p>
                识别出了 <span className="mono">{pct(last.score)}%</span> 的词。
                {last.ok ? '读得很清楚。' : '有几个词没听出来，可以再读一次，重读的词读得更清楚一点。'}
              </p>
              <p className="muted test-read__heard">
                听到的是：<span lang="en">{last.heard || '（没听清）'}</span>
              </p>
              <DiffView diff={last.diff} />
              <p className="muted test-write__note">识别有时会听错，尤其是人名和数字。这一部分不计分，只记下你最好的一次。</p>
            </div>
          )}
          {!last && best && (
            <p className="muted">
              上次识别出了 <span className="mono">{pct(best.score)}%</span> 的词。可以再读一次。
            </p>
          )}
        </div>
      ) : (
        <div className="test-read__self">
          <RecordCompare text={q.en} say={q.say || undefined} storageKey={readTakeKey(testId, q.seenId || q.id)} checks={READ_CHECKS} />
          <fieldset className="test-write__self">
            <legend className="test-write__legend">读得怎么样？</legend>
            <div className="test-write__self-options test-read__self-options">
              {READ_SELF.map((l) => (
                <label key={l.key} className={`test-write__self-option ${v?.mode === 'self' && v.self === l.key ? 'is-picked' : ''}`}>
                  <input
                    type="radio"
                    name={`${ids}-self`}
                    value={l.key}
                    checked={v?.mode === 'self' && v.self === l.key}
                    onChange={() => onAnswer({ mode: 'self', self: l.key }, false)}
                  />
                  <span>{l.zh}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      <div className="btn-row">
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => {
            rec.abort()
            onAnswer({ mode: 'none' }, true)
          }}
        >
          这句跳过（不影响分数）
        </button>
      </div>
      {v?.mode === 'none' && <p className="muted">这句跳过了。想读的话，可以再读一次。</p>}
    </div>
  )
}

export function SituationQuestion({ q, testId, answer, onAnswer }) {
  const canSpeak = useCanSpeak()
  const v = answer?.value || null
  const [stage, setStage] = useState(v && v.mode !== 'none' ? 'assess' : 'speak')
  const [rec, setRec] = useState({ recorded: Boolean(v?.recorded), seconds: v?.seconds ?? null })
  const [checks, setChecks] = useState(Array.isArray(v?.checks) ? v.checks : [])
  const [recBusy, setRecBusy] = useState(false)
  const [showZh, setShowZh] = useState(false)
  const [samplePlaying, setSamplePlaying] = useState(false)
  const assessRef = useRef(null)
  const reason = noRecordReason()
  const key = situationTakeKey(testId, q.seenId || q.id)
  const sample = q.sample || null
  const sampleEn = Array.isArray(sample?.en) ? sample.en.join(' ') : sample?.en || ''
  const sampleZh = Array.isArray(sample?.zh) ? sample.zh.join('') : sample?.zh || ''

  useEffect(() => () => stopAll(), [])

  const valueOf = (next = {}) => {
    const r = next.rec ?? rec
    return { recorded: r.recorded, seconds: r.seconds, checks: next.checks ?? checks, mode: r.recorded ? 'record' : 'aloud' }
  }

  function onTake(t) {
    const next = t ? { recorded: true, seconds: t.seconds } : { recorded: false, seconds: null }
    setRec(next)
    if (stage === 'assess') onAnswer(valueOf({ rec: next }), false)
  }

  function toAssess() {
    stopAll()
    setStage('assess')
    onAnswer(valueOf(), false)
    setTimeout(() => focusQuietly(assessRef.current), 0)
  }

  async function playSample() {
    if (samplePlaying) {
      stopAll()
      setSamplePlaying(false)
      return
    }
    setSamplePlaying(true)
    await playAudio({ audio: null, fallbackText: sampleEn, rate: S3_GATE_RATE })
    setSamplePlaying(false)
  }

  return (
    <div className="test-speak test-situation">
      <p className="test-q__prompt">
        第 {q.index} / {q.of} 个情景：{q.prompt}
      </p>
      <p className="test-fit__situation">
        <span className="test-fit__label">情景</span>
        {q.situationZh}
      </p>
      {q.line && (
        <div className="test-fit__line">
          <AudioButton text={q.say || q.line} rate={S3_GATE_RATE} ariaLabel="播放对方说的话" hideBadge />
          <p className="test-fit__line-text">
            <span className="test-fit__label">对方说</span>
            <span lang="en">{q.line}</span>
          </p>
        </div>
      )}
      {q.hintsZh?.length > 0 && (
        <ul className="test-write__checklist">
          {q.hintsZh.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      )}
      <p className="muted test-write__rule">用英语回答，一两句就好。录下来听一听，再看参考回答，对照清单自查。这一部分不计分。</p>

      {stage === 'speak' ? (
        <>
          {reason ? (
            <div className="notice test-speak__aloud">
              <p>{reason}没关系：对着屏幕大声说出来，说完点下面的按钮，看参考回答。</p>
            </div>
          ) : (
            <Recorder storageKey={key} text={q.line || q.situationZh} hadTake={rec.recorded} onBusy={setRecBusy} onTake={onTake} />
          )}
          <div className="btn-row test-speak__actions">
            <button type="button" className="btn btn--primary" onClick={toAssess} disabled={recBusy}>
              {recBusy ? '正在录音，先点「停止」' : rec.recorded ? '说好了，看参考回答' : reason ? '说完了，看参考回答' : '不录音，大声说完了，看参考回答'}
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={recBusy}
              onClick={() => onAnswer({ recorded: rec.recorded, seconds: rec.seconds, checks: [], mode: 'none' }, true)}
            >
              这题跳过（不影响分数）
            </button>
          </div>
          {v?.mode === 'none' && <p className="muted">这题跳过了。想说的话，说完点上面的按钮。</p>}
        </>
      ) : (
        <div className="test-write__assess">
          <h3 className="test-write__subtitle" tabIndex={-1} ref={assessRef}>
            看看参考回答
          </h3>
          {!reason && rec.recorded && <Recorder storageKey={key} text={q.line || q.situationZh} hadTake onBusy={setRecBusy} onTake={onTake} />}
          {sampleEn && (
            <div className="card test-speak__sample">
              <div className="test-write__mine-head">
                <span className="chip">参考回答</span>
                {canSpeak !== false && (
                  <button type="button" className={`btn btn--sm ${samplePlaying ? 'is-playing' : ''}`} onClick={playSample}>
                    <IconSpeaker width={16} height={16} aria-hidden="true" />
                    {samplePlaying ? '停止' : '听一听'}
                  </button>
                )}
                {sampleZh && (
                  <button type="button" className="btn btn--sm btn--ghost" onClick={() => setShowZh((x) => !x)} aria-pressed={showZh}>
                    {showZh ? '隐藏中文' : '显示中文'}
                  </button>
                )}
              </div>
              <p className="test-situation__sample" lang="en">
                {sampleEn}
              </p>
              {showZh && sampleZh && <p className="muted test-speak__zh">{sampleZh}</p>}
              <p className="muted test-write__note">参考回答只是一种说法。意思对、对方听得懂，换个说法也很好。</p>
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
                      onAnswer(valueOf({ checks: next }), false)
                    }}
                  />
                  <span>{c}</span>
                </label>
              ))}
            </fieldset>
          )}
          <p className="muted test-write__note">勾选只是记下来，方便以后对比进步。下次找人练口语时，可以请对方按这几条给你提意见。</p>
        </div>
      )}
    </div>
  )
}
