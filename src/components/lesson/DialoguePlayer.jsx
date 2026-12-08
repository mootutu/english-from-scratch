import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { hasRecording } from '../../lib/audio'
import { useCanSpeak } from '../../lib/capability'
import { scrollBehavior } from '../../lib/motion'
import { IconSpeaker } from '../Icons'
import '../exercises/exercises.css'
import { scaffoldMode } from '../../lib/scaffold'
import { getState } from '../../lib/storage'
import {
  dialogueRates,
  dialogueVoices,
  initialDialogueRate,
  playLine,
  shadowPauseMs,
  speakerIndexMap,
} from './dialogueSpeech'
import NextButton from './NextButton'
import SilentNote from './SilentNote'
import usePlaySequence from './usePlaySequence'

const PASSES = [
  { id: 1, zh: '只听', lead: '先不看文字，只听。听不懂没关系，注意有几个人、语气怎么样。' },
  { id: 2, zh: '中文提示', lead: '看着中文意思再听一遍，试着把听到的声音和意思对上。' },
  {
    id: 3,
    zh: '原文',
    lead: '现在看英文原文。点任意一句可以单独听，听完试着跟读。想多开口，可以试试第 4 遍「影子跟读」。',
  },
  {
    id: 4,
    zh: '影子跟读',
    lead: '可选。每句先听，停下来时你跟着说一遍，停顿是这句话长度的 1.5 倍。也可以选一个角色，轮到这个角色时由你来说。',
  },
]

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())
const rateLabel = (r) => `${r === 1 ? '1.0' : r}×`

/**
 * Scene dialogue in three passes (docs/ROADMAP.md: 先只听，再看中文提示，最后看原文) plus an optional
 * fourth pass, shadowing (影子跟读): each line plays, then a pause of its duration × 1.5 for the learner
 * to repeat it; with role-play one speaker's lines are not played and the learner says them in the pause.
 * Speed 0.7 / 0.85 / 1.0 applies to every pass. Whether the Chinese starts collapsed follows the 中文支架 setting
 * (lib/scaffold.js scaffoldMode(stage)): under 'auto' S1 shows it and S2–S3 collapse it (ROADMAP: S2–S3 中文提示默认收起，
 * 可以点开); when collapsed, passes 2–4 have a 展开中文 / 收起中文 button and each line can be opened on its own.
 * Props:
 *  - dialogue {titleZh, lines:[{speaker, name?, en, zh, say?, audio?}]}
 *  - onDone()
 *  - lessonId?: lesson id (default: the :id route param); ids starting with s1- / s2- / s3- give the stage
 *  - stage?: lesson stage (default: from the lesson id)
 */
export default function DialoguePlayer({ dialogue, onDone, lessonId, stage }) {
  const params = useParams()
  const id = String(lessonId ?? params.id ?? '')
  const idStage = /^s([1-9])-/.exec(id)
  const lessonStage = stage ?? (idStage ? Number(idStage[1]) : null)
  // Read once per visit: the per-view toggle below takes over from here.
  const [zhCollapsed] = useState(() => scaffoldMode(lessonStage) === 'zh-hidden')

  const lines = useMemo(() => dialogue?.lines || [], [dialogue])
  const [pass, setPass] = useState(1)
  const [heard, setHeard] = useState(false)
  const [voices, setVoices] = useState([])
  // The learner's 默认语速 (Settings) sets the starting speed when they changed it; else the stage's.
  const [rates] = useState(() => dialogueRates(getState().settings.rate))
  const [rate, setRate] = useState(() => initialDialogueRate(lessonStage ?? 1, getState().settings.rate))
  const [showZh, setShowZh] = useState(!zhCollapsed)
  const [revealed, setRevealed] = useState(() => new Set())
  const [role, setRole] = useState(null)
  const [shadowDone, setShadowDone] = useState(false)
  const canSpeak = useCanSpeak()
  const seq = usePlaySequence()
  const speakers = useMemo(() => speakerIndexMap(lines), [lines])
  const speakerNames = useMemo(() => {
    const names = {}
    for (const l of lines) if (names[l.speaker] === undefined || (!names[l.speaker] && l.name)) names[l.speaker] = l.name || ''
    return names
  }, [lines])
  const anyRecording = lines.some((l) => hasRecording(l.audio))
  const silent = canSpeak === false && !anyRecording

  // Read by the running sequence, so a new speed or role applies from the next line on.
  const rateRef = useRef(rate)
  const roleRef = useRef(role)
  const durationsRef = useRef(new Map()) // `${i}@${rate}` → measured ms
  const lineRefs = useRef([])
  const rateLabelId = useId()
  const roleLabelId = useId()

  useEffect(() => {
    let alive = true
    if (canSpeak) dialogueVoices().then((v) => alive && setVoices(v))
    return () => {
      alive = false
    }
  }, [canSpeak])

  // Keep the shadowing line in view on small screens.
  const currentLine = seq.current
  useEffect(() => {
    if (pass !== 4 || currentLine == null) return
    lineRefs.current[currentLine]?.scrollIntoView?.({ block: 'nearest', behavior: scrollBehavior() })
  }, [pass, currentLine])

  async function playOne(i) {
    const r = rateRef.current
    const t0 = now()
    const used = await playLine(lines[i], voices, speakers[lines[i].speaker] || 0, r)
    if (used !== 'none') durationsRef.current.set(`${i}@${r}`, now() - t0)
    return used
  }

  async function shadowStep(i) {
    const line = lines[i]
    const r = rateRef.current
    if (roleRef.current != null && line.speaker === roleRef.current) {
      return { used: 'role', pauseMs: shadowPauseMs(line, durationsRef.current.get(`${i}@${r}`) ?? null, r) }
    }
    const t0 = now()
    const used = await playLine(line, voices, speakers[line.speaker] || 0, r)
    const ms = now() - t0
    if (used !== 'none') durationsRef.current.set(`${i}@${r}`, ms)
    return { used, pauseMs: shadowPauseMs(line, used === 'none' ? null : ms, r) }
  }

  function chooseRate(r) {
    rateRef.current = r
    setRate(r)
  }

  function chooseRole(r) {
    roleRef.current = r
    setRole(r)
  }

  async function playAll() {
    if (seq.running) {
      seq.stop()
      return
    }
    const done = await seq.run(lines.length, playOne)
    if (done) setHeard(true)
  }

  async function startShadow() {
    setShadowDone(false)
    const done = await seq.runShadow(lines.length, shadowStep)
    if (done) setShadowDone(true)
  }

  async function resumeShadow() {
    const done = await seq.resume()
    if (done) setShadowDone(true)
  }

  function goPass(p, autoplay = false) {
    seq.stop()
    setPass(p)
    setShadowDone(false)
    if (autoplay && !silent) {
      seq.run(lines.length, playOne).then((done) => done && setHeard(true))
    }
  }

  function reveal(i) {
    setRevealed((s) => new Set(s).add(i))
  }

  if (!lines.length) {
    return (
      <div className="lesson-dialogue">
        <p className="muted">这一课没有对话。</p>
        <NextButton label="下一步：新词和语块" onClick={onDone} />
      </div>
    )
  }

  const info = PASSES[pass - 1]
  // One button whose label and action follow the pass: the same DOM node keeps keyboard focus.
  const next =
    pass === 1
      ? {
          // Silent device: nothing to listen to, so this opens the Chinese (expanded even where the
          // 中文支架 setting collapses it) instead of promising a hint that stays hidden.
          label: silent ? '显示中文提示' : '第二遍：看中文提示再听',
          run: () => {
            if (silent) setShowZh(true)
            goPass(2, true)
          },
        }
      : pass === 2
        ? { label: '第三遍：看原文', run: () => goPass(3) }
        : {
            label: '下一步：新词和语块',
            run: () => {
              seq.stop()
              onDone()
            },
          }

  const nameOf = (speaker) => speakerNames[speaker] || speaker
  const shadowing = pass === 4
  const shadowActive = shadowing && (seq.phase != null || seq.paused != null)
  const shadowStatus = !shadowing
    ? ''
    : seq.paused
      ? `已暂停在第 ${seq.paused.index + 1} 句。`
      : seq.phase === 'listen'
        ? `第 ${seq.current + 1} 句：先听。`
        : seq.phase === 'repeat'
          ? `第 ${seq.current + 1} 句：现在跟着说一遍。`
          : seq.phase === 'say'
            ? `第 ${seq.current + 1} 句：轮到你说。`
            : shadowDone
              ? '跟读完了。可以换个语速或角色，再来一遍。'
              : ''
  const zhVisible = showZh || !zhCollapsed
  const shadowMode = !shadowActive ? 'start' : seq.paused == null ? 'pause' : 'resume'
  const shadowLabel = { start: shadowDone ? '再跟读一遍' : '开始跟读', pause: '暂停', resume: '继续' }[shadowMode]
  function onShadowPrimary() {
    if (shadowMode === 'start') startShadow()
    else if (shadowMode === 'pause') seq.pause()
    else resumeShadow()
  }

  return (
    <div className="lesson-dialogue">
      {dialogue.titleZh && <p className="lesson-dialogue__scene">场景：{dialogue.titleZh}</p>}

      <div className="lesson-passes lesson-passes--four" role="group" aria-label="听对话的几种方式">
        {PASSES.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`lesson-passes__item ${p.id === pass ? 'is-current' : ''}`}
            aria-pressed={p.id === pass}
            onClick={() => goPass(p.id)}
          >
            <span className="mono">{p.id}</span>
            <span>{p.zh}</span>
          </button>
        ))}
      </div>

      <p className="muted lesson-dialogue__lead">
        第 {pass} 遍 · {info.lead}
      </p>

      {(!silent || (zhCollapsed && pass >= 2)) && (
        <div className="dlg-options">
          {!silent && (
            <div className="dlg-option">
              <span className="dlg-option__label" id={rateLabelId}>
                语速
              </span>
              <div className="segmented dlg-segmented" role="group" aria-labelledby={rateLabelId}>
                {rates.map((r) => (
                  <button key={r} type="button" aria-pressed={rate === r} onClick={() => chooseRate(r)}>
                    <span className="mono">{rateLabel(r)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {zhCollapsed && pass >= 2 && (
            <button
              type="button"
              className="btn btn--sm btn--ghost dlg-zh-toggle"
              aria-pressed={showZh}
              onClick={() => setShowZh((v) => !v)}
            >
              {showZh ? '收起中文' : '展开中文'}
            </button>
          )}
        </div>
      )}

      {silent ? (
        <SilentNote
          what="对话"
          then={shadowing ? '影子跟读需要声音，可以看着原文一句一句自己大声读。' : '可以直接看中文提示和原文，对着文字自己读。'}
        />
      ) : shadowing ? (
        <div className="dlg-shadow">
          {Object.keys(speakers).length > 1 && (
            <div className="dlg-option">
              <span className="dlg-option__label" id={roleLabelId}>
                角色扮演
              </span>
              <div className="segmented dlg-segmented dlg-roles" role="group" aria-labelledby={roleLabelId}>
                <button type="button" aria-pressed={role == null} onClick={() => chooseRole(null)}>
                  不扮演
                </button>
                {Object.keys(speakers).map((s) => (
                  <button key={s} type="button" aria-pressed={role === s} onClick={() => chooseRole(s)}>
                    我说 <span lang="en">{nameOf(s)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {/* One primary button whose label and action follow the state (开始 → 暂停 → 继续), and 停止
              always mounted: the focused button never unmounts, so keyboard focus stays put. */}
          <div className="btn-row lesson-dialogue__controls">
            <button type="button" className="btn btn--primary" onClick={onShadowPrimary}>
              {shadowMode === 'start' && <IconSpeaker width={18} height={18} />}
              {shadowLabel}
            </button>
            <button
              type="button"
              className="btn"
              aria-disabled={!shadowActive || undefined}
              onClick={() => shadowActive && seq.stop()}
            >
              停止
            </button>
          </div>
          <p className="dlg-shadow__status" role="status" aria-live="polite">
            {shadowStatus}
          </p>
        </div>
      ) : (
        <div className="btn-row lesson-dialogue__controls">
          <button type="button" className="btn btn--primary" onClick={playAll}>
            <IconSpeaker width={18} height={18} />
            {seq.running ? '停止' : heard ? '再听一遍' : '播放整段对话'}
          </button>
          {voices.length > 1 && Object.keys(speakers).length > 1 && (
            <span className="muted lesson-dialogue__voices">两个角色用不同的声音</span>
          )}
        </div>
      )}

      <ol className="lesson-lines" aria-label="对话">
        {lines.map((line, i) => {
          const side = (speakers[line.speaker] || 0) % 2 === 1 ? 'is-right' : ''
          const current = seq.current === i || (shadowing && seq.paused?.index === i)
          const who = nameOf(line.speaker)
          const mine = shadowing && role != null && line.speaker === role
          const phaseClass = shadowing && current ? `is-${seq.paused ? seq.paused.phase : seq.phase}` : ''
          return (
            <li
              key={i}
              ref={(el) => {
                lineRefs.current[i] = el
              }}
              className={`lesson-line ${side} ${current ? 'is-current' : ''} ${mine ? 'dlg-line--mine' : ''} ${phaseClass}`}
              aria-current={current ? 'true' : undefined}
            >
              <span className="lesson-line__who">
                {who}
                {mine && <span className="dlg-line__you">（你）</span>}
              </span>
              {pass === 1 && (
                <span className="lesson-line__bubble lesson-line__bubble--blank">
                  <span className="sr-only">{`说的第 ${i + 1} 句${current ? '，正在说' : ''}`}</span>
                  <span aria-hidden="true" className="lesson-line__dots">
                    {current ? '正在说…' : '· · ·'}
                  </span>
                </span>
              )}
              {pass === 2 &&
                (zhVisible || revealed.has(i) ? (
                  <span className="lesson-line__bubble">
                    <span className="lesson-line__zh">{line.zh}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="lesson-line__bubble lesson-line__bubble--btn dlg-reveal"
                    onClick={() => reveal(i)}
                  >
                    <span className="sr-only">{`第 ${i + 1} 句，`}</span>
                    <span className="dlg-reveal__label">点开看中文</span>
                  </button>
                ))}
              {pass === 3 && (
                <button
                  type="button"
                  className="lesson-line__bubble lesson-line__bubble--btn"
                  onClick={() => seq.playSingle(i, playOne)}
                  disabled={silent}
                >
                  <span className="lesson-line__en" lang="en">
                    {line.en}
                  </span>
                  {zhVisible && <span className="lesson-line__zh">{line.zh}</span>}
                  {!silent && (
                    <span className="lesson-line__icon" aria-hidden="true">
                      <IconSpeaker width={16} height={16} />
                    </span>
                  )}
                </button>
              )}
              {pass === 4 && (
                <span className="lesson-line__bubble dlg-line__bubble">
                  <span className="lesson-line__en" lang="en">
                    {line.en}
                  </span>
                  {zhVisible && <span className="lesson-line__zh">{line.zh}</span>}
                  {current && (seq.phase === 'repeat' || seq.phase === 'say' || seq.paused) && (
                    <span className="dlg-line__cue">
                      <span className="dlg-line__cue-text">
                        {seq.paused
                          ? '已暂停'
                          : seq.phase === 'say'
                            ? '轮到你说'
                            : '跟着说'}
                      </span>
                      {!seq.paused && (
                        <span className="dlg-timer" aria-hidden="true">
                          <span
                            key={seq.stepKey}
                            className="dlg-timer__bar"
                            style={{ animationDuration: `${seq.pauseMs}ms` }}
                          />
                        </span>
                      )}
                    </span>
                  )}
                  {current && seq.phase === 'listen' && !seq.paused && (
                    <span className="dlg-line__cue">
                      <span className="dlg-line__cue-text">先听</span>
                    </span>
                  )}
                </span>
              )}
            </li>
          )
        })}
      </ol>

      <NextButton label={next.label} onClick={next.run} />
    </div>
  )
}
