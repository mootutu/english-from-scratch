import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { allLessonsById } from '../../content'
import { hasRecording, stopAll } from '../../lib/audio'
import { hasRecognition, lastRecognitionProbe, probeRecognition, useCanSpeak } from '../../lib/capability'
import { focusQuietly, scrollBehavior } from '../../lib/motion'
import {
  defaultSide,
  hasRoleplay,
  learnerLines,
  otherSide,
  recordRoleplay,
  roleplaySpeakers,
} from '../../lib/roleplay'
import { scaffoldMode } from '../../lib/scaffold'
import { useStore } from '../../lib/storage'
import AudioButton from '../AudioButton'
import { IconArrow } from '../Icons'
import { dialogueRates, dialogueVoices, initialDialogueRate } from '../lesson/dialogueSpeech'
import SilentNote from '../lesson/SilentNote'
import RolePlayRun from './RolePlayRun'
import './RolePlay.css'


const PROBE_TEXT = {
  ok: '能用。轮到你时，可以直接用英语说出来。',
  network: '连不上识别服务。在中国大陆，Chrome 的语音识别依赖谷歌服务器，通常用不了。这次用选句子的方式，选完可以录音对比。',
  denied: '没有拿到麦克风权限，没法测试。可以在浏览器设置里允许这个网站使用麦克风，再测一次；不测也可以用选句子的方式。',
  unsupported: '这个浏览器不能识别英语。这次用选句子的方式，选完可以录音对比。',
  unknown: '没测出来。可以再测一次，如果弹出麦克风权限，请点「允许」。不测也可以用选句子的方式。',
}

const rateLabel = (r) => `${r === 1 ? '1.0' : r}×`
const pct = (x) => `${Math.round((Number(x) || 0) * 100)}%`

/**
 * Role-play of an S3 lesson dialogue (content/README.md "M4a additions > Role-play page").
 * The learner plays one speaker; the device speaks the other. Learner lines are answered by speech
 * (after a successful recognition probe) or by choosing the line, with an appropriateness choice
 * first where the line has `choices`. The end saves progress.roleplay[lessonId].
 * Props:
 *  - lessonId: a lesson with `roleplay`
 *  - side?: 'A' | 'B' — the speaker the learner plays (default: lesson.roleplay.learner)
 *  - onDone?(): when given, the summary shows 「完成角色扮演」 calling it (embedded in a lesson);
 *    without it the summary links back to the lesson
 *  - logMinutes?: log the run's minutes to today's activity (default true; pass false when the
 *    host page logs its own time, as the lesson page does)
 *  - headingLevel?: level of the component's headings (default 2)
 */
export default function RolePlay({ lessonId, side: sideProp, onDone, logMinutes = true, headingLevel = 2 }) {
  const lesson = allLessonsById[lessonId]
  if (!lesson || !hasRoleplay(lesson)) {
    return (
      <div className="notice rp-missing">
        <p>这一课没有角色扮演。</p>
      </div>
    )
  }
  return (
    <RolePlayInner
      key={lesson.id}
      lesson={lesson}
      sideProp={sideProp}
      onDone={onDone}
      logMinutes={logMinutes}
      headingLevel={headingLevel}
    />
  )
}

function RolePlayInner({ lesson, sideProp, onDone, logMinutes, headingLevel }) {
  const H = `h${Math.min(6, Math.max(2, headingLevel))}`
  const [settings] = useStore((s) => s.settings)
  const [record] = useStore((s) => s.progress.roleplay?.[lesson.id])
  // The content's learner side first in the 你演 switch.
  const speakers = useMemo(() => {
    const list = roleplaySpeakers(lesson)
    const first = defaultSide(lesson)
    return [...list.filter((s) => s.speaker === first), ...list.filter((s) => s.speaker !== first)]
  }, [lesson])
  const names = useMemo(() => Object.fromEntries(speakers.map((s) => [s.speaker, s.name])), [speakers])
  const [side, setSide] = useState(() =>
    speakers.some((s) => s.speaker === sideProp) ? sideProp : defaultSide(lesson),
  )
  const [phase, setPhase] = useState('intro') // intro | run | summary
  const [run, setRun] = useState(0)
  const [summary, setSummary] = useState(null)
  const [recognitionApi] = useState(hasRecognition)
  const [probe, setProbe] = useState(lastRecognitionProbe)
  const [probing, setProbing] = useState(false)
  const speechOk = recognitionApi && probe === 'ok'
  const [mode, setMode] = useState(() => (hasRecognition() && lastRecognitionProbe() === 'ok' ? 'speech' : 'choose'))
  const [voices, setVoices] = useState([])
  const [rates] = useState(() => dialogueRates(settings.rate))
  const [rate, setRate] = useState(() => initialDialogueRate(lesson.stage || 3, settings.rate))
  const canSpeak = useCanSpeak()
  const startedAtRef = useRef(0)
  const rootRef = useRef(null)
  const rateLabelId = useId()
  const sideLabelId = useId()
  const modeLabelId = useId()

  const lines = lesson.dialogue.lines
  const anyRecording = lines.some((l) => hasRecording(l.audio))
  const silent = canSpeak === false && !anyRecording
  const own = side === lesson.roleplay.learner
  const partner = otherSide(lesson, side)
  // 中文支架 (lib/scaffold.js): whether partner lines show their Chinese at first.
  const zhMode = scaffoldMode(lesson.stage || 3, settings)

  useEffect(() => {
    let alive = true
    if (canSpeak) dialogueVoices().then((v) => alive && setVoices(v))
    return () => {
      alive = false
    }
  }, [canSpeak])

  // A running 测试语音识别 holds the microphone: leaving the page or the lesson step, or hiding the
  // tab, cancels it (the last verdict stays).
  const probeAbortRef = useRef(null)
  const aliveRef = useRef(true)
  useEffect(() => {
    aliveRef.current = true
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') probeAbortRef.current?.abort()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      aliveRef.current = false
      document.removeEventListener('visibilitychange', onVisibility)
      probeAbortRef.current?.abort()
    }
  }, [])

  // Leaving the page or the lesson step: silence (the recognition and recorder clean up themselves).
  useEffect(() => () => stopAll(), [])

  // A new phase replaces the button that was pressed: move focus to the new heading.
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    focusQuietly(rootRef.current?.querySelector('.rp-phase-title'))
    // Bring the top of the role-play into view below the sticky site header.
    const el = rootRef.current
    if (!el) return
    const header = document.querySelector('.site-header')?.offsetHeight || 0
    const top = el.getBoundingClientRect().top
    if (top < header || top > window.innerHeight * 0.6) {
      window.scrollTo({ top: Math.max(0, top + window.scrollY - header - 12), behavior: scrollBehavior() })
    }
  }, [phase, run])

  async function runProbe() {
    if (probing) return
    setProbing(true)
    setProbe(null)
    stopAll()
    const ctrl = new AbortController()
    probeAbortRef.current = ctrl
    const result = await probeRecognition({ signal: ctrl.signal })
    if (probeAbortRef.current === ctrl) probeAbortRef.current = null
    if (!aliveRef.current) return
    // Cancelled (tab hidden): back to the last verdict, if any.
    const verdict = ctrl.signal.aborted ? lastRecognitionProbe() : result
    setProbe(verdict)
    setProbing(false)
    setMode(verdict === 'ok' ? 'speech' : 'choose')
  }

  function start() {
    if (probing) return
    stopAll()
    startedAtRef.current = Date.now()
    setSummary(null)
    setRun((r) => r + 1)
    setPhase('run')
  }

  function finish({ results }) {
    const turns = learnerLines(lesson, side)
    const firstTry = turns.filter((t) => results[t.index]?.firstTry).length
    const withChoice = turns.filter((t) => t.choices)
    const choiceRight = withChoice.filter((t) => results[t.index]?.choiceGood).length
    const spoken = turns.filter((t) => results[t.index]?.via === 'speech').length
    const runMode = turns.length && spoken * 2 >= turns.length ? 'speech' : 'choose'
    const score = turns.length ? firstTry / turns.length : 0
    const minutes = logMinutes ? Math.round(((Date.now() - startedAtRef.current) / 60000) * 10) / 10 : 0
    // A swapped-role run is practice: only the learner's own role goes into progress.roleplay.
    recordRoleplay(lesson.id, { score, mode: runMode, minutes, swapped: !own })
    setSummary({
      total: turns.length,
      firstTry,
      choices: withChoice.length,
      choiceRight,
      mode: runMode,
      score,
      // Lines not accepted on the first try, and lines whose appropriate wording was missed.
      practise: turns.filter((t) => !results[t.index]?.firstTry || results[t.index]?.choiceGood === false),
    })
    setPhase('summary')
  }

  function swap() {
    stopAll()
    setSide(partner)
    setPhase('intro')
  }

  function chooseSide(s) {
    if (s !== side) setSide(s)
  }

  const sceneZh = own
    ? lesson.roleplay.sceneZh
    : `这次换过来：你说 ${names[side]} 的话，${names[partner]} 的话由设备来说。`
  const goalsZh = own
    ? lesson.roleplay.goalsZh || []
    : ['先听懂对方说了什么', `用课文里 ${names[side]} 的句子回答`]

  return (
    <div className="rp" ref={rootRef}>
      {phase === 'intro' && (
        <div className="rp-intro">
          <H className="rp-phase-title" tabIndex={-1}>
            角色扮演
          </H>
          {speakers.length > 1 && (
            <div className="rp-option">
              <span className="rp-option__label" id={sideLabelId}>
                你演
              </span>
              <div className="segmented rp-segmented" role="group" aria-labelledby={sideLabelId}>
                {speakers.map((s) => (
                  <button key={s.speaker} type="button" aria-pressed={side === s.speaker} onClick={() => chooseSide(s.speaker)}>
                    <span lang="en">{s.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="rp-scene">
            <p className="rp-scene__text">{sceneZh}</p>
            {!own && lesson.roleplay.sceneZh && <p className="muted rp-scene__orig">原来的场景：{lesson.roleplay.sceneZh}</p>}
            {goalsZh.length > 0 && (
              <>
                <p className="rp-scene__goals-title">这段对话里，你要：</p>
                <ul className="rp-scene__goals">
                  {goalsZh.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </>
            )}
            <p className="muted rp-scene__how">
              {silent ? `${names[partner]} 的话会显示成文字` : `${names[partner]} 的话由设备来说`}，轮到你时会给你中文提示。
              {own && lines.some((l) => l.speaker === side && Array.isArray(l.choices)) && '有几句会先让你选一选，哪种说法更得体。'}
            </p>
          </div>

          <div className="rp-mode">
            <p className="rp-mode__title" id={modeLabelId}>
              怎么回答
            </p>
            {!recognitionApi ? (
              <p className="muted rp-mode__text">
                这个浏览器不能识别语音。轮到你时，从 3 句里选出要说的话，再看着句子大声说一遍，也可以录下来和原音对比。
              </p>
            ) : speechOk ? (
              <>
                <div className="segmented rp-segmented" role="group" aria-labelledby={modeLabelId}>
                  <button type="button" aria-pressed={mode === 'speech'} onClick={() => setMode('speech')}>
                    说出来
                  </button>
                  <button type="button" aria-pressed={mode === 'choose'} onClick={() => setMode('choose')}>
                    选句子
                  </button>
                </div>
                <p className="muted rp-mode__text">
                  {mode === 'speech'
                    ? '轮到你时，按「开始说」，用英语说出来。说对了大意就算过关，缩写、数字写法不用管。'
                    : '轮到你时，从 3 句里选出要说的话，再大声说一遍。'}
                </p>
              </>
            ) : (
              <>
                <p className="muted rp-mode__text">
                  如果语音识别能用，轮到你时可以直接用英语说出来，网站听你说得对不对。要先测一次：用到麦克风，几秒钟，可以说一句
                  hello。不测也可以，轮到你时从 3 句里选出要说的话。
                </p>
                <div className="btn-row">
                  <button type="button" className="btn btn--sm" onClick={runProbe} aria-disabled={probing || undefined}>
                    {probing ? '正在测试……' : probe ? '再测一次' : '测试语音识别'}
                  </button>
                </div>
              </>
            )}
            <p className="rp-mode__status" role="status" aria-live="polite">
              {probe && recognitionApi && !probing ? PROBE_TEXT[probe] : ''}
            </p>
          </div>

          {silent ? (
            <SilentNote what="对方的话" then="对话照样可以做：对方的话会显示成文字，你读完再回答。" />
          ) : (
            <div className="rp-option">
              <span className="rp-option__label" id={rateLabelId}>
                语速
              </span>
              <div className="segmented rp-segmented" role="group" aria-labelledby={rateLabelId}>
                {rates.map((r) => (
                  <button key={r} type="button" aria-pressed={rate === r} onClick={() => setRate(r)}>
                    <span className="mono">{rateLabel(r)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {record?.doneAt && (
            <p className="muted rp-intro__record">
              你做过这段角色扮演：上次 {pct(record.last)} 的句子一次过关，最好的一次 {pct(record.best)}。
            </p>
          )}

          <div className="rp-next">
            <button
              type="button"
              className="btn btn--primary btn--block"
              onClick={start}
              aria-disabled={probing || undefined}
            >
              {probing ? '正在测试语音识别……' : '开始角色扮演'}
              <IconArrow width={18} height={18} />
            </button>
          </div>
        </div>
      )}

      {phase === 'run' && (
        <div className="rp-running">
          <div className="rp-running__head">
            <H className="rp-phase-title" tabIndex={-1}>
              你演 <span lang="en">{names[side]}</span>
            </H>
            <button type="button" className="btn btn--sm btn--ghost" onClick={() => {
              stopAll()
              setPhase('intro')
            }}>
              从头开始
            </button>
          </div>
          {silent && <p className="muted rp-running__silent">这台设备没有英语发音，对方的话只显示文字。</p>}
          <RolePlayRun
            key={run}
            lesson={lesson}
            side={side}
            names={names}
            mode={mode}
            speechOk={speechOk}
            onMode={setMode}
            voices={voices}
            rate={rate}
            silent={silent}
            zhMode={zhMode}
            seed={run}
            onFinish={finish}
            headingLevel={Math.min(6, Math.max(2, headingLevel) + 1)}
          />
        </div>
      )}

      {phase === 'summary' && summary && (
        <div className="rp-summary">
          <H className="rp-phase-title" tabIndex={-1}>
            角色扮演做完了
          </H>
          <div className="card rp-summary__card">
            <p className="rp-summary__lead">
              你演 <span lang="en">{names[side]}</span>，{summary.mode === 'speech' ? '大多是说出来的' : '大多是选句子'}。
            </p>
            <dl className="rp-summary__stats">
              <div>
                <dt>第一次就过关</dt>
                <dd className="mono">
                  {summary.firstTry} / {summary.total} 句
                </dd>
              </div>
              {summary.choices > 0 && (
                <div>
                  <dt>得体的说法一次选对</dt>
                  <dd className="mono">
                    {summary.choiceRight} / {summary.choices} 次
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {summary.practise.length > 0 ? (
            <div className="rp-practise">
              <p className="rp-practise__title">这几句再多说几遍：</p>
              <ul className="rp-practise__list">
                {summary.practise.map((t) => (
                  <li key={t.index} className="rp-practise__item">
                    <AudioButton audio={t.line.audio} text={t.line.say || t.en} ariaLabel={`播放 ${t.en}`} />
                    <span className="rp-practise__text">
                      <span className="rp-practise__en" lang="en">
                        {t.en}
                      </span>
                      <span className="rp-practise__zh">{t.zh}</span>
                      {t.alts.length > 0 && (
                        <span className="rp-practise__alts">
                          也可以说：
                          {t.alts.map((a, i) => (
                            <span key={a}>
                              {i > 0 && '；'}
                              <span lang="en">{a}</span>
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="rp-practise__none">每一句都一次过关。换个角色试试，听懂对方的话会更难一点。</p>
          )}

          <div className="btn-row rp-summary__actions">
            <button type="button" className="btn btn--primary" onClick={start}>
              再来一遍
            </button>
            <button type="button" className="btn" onClick={swap}>
              换个角色：演 <span lang="en">{names[partner]}</span>
            </button>
            {onDone ? (
              <button type="button" className="btn" onClick={onDone}>
                完成角色扮演
              </button>
            ) : (
              <Link to={`/lesson/${lesson.id}`} className="btn">
                回到这一课
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
