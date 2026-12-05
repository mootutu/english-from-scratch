import { useEffect, useMemo, useState } from 'react'
import { hasRecording } from '../../lib/audio'
import { useCanSpeak } from '../../lib/capability'
import { IconSpeaker } from '../Icons'
import { dialogueVoices, playLine, speakerIndexMap } from './dialogueSpeech'
import NextButton from './NextButton'
import SilentNote from './SilentNote'
import usePlaySequence from './usePlaySequence'

const PASSES = [
  { id: 1, zh: '只听', lead: '先不看文字，只听。听不懂没关系，注意有几个人、语气怎么样。' },
  { id: 2, zh: '中文提示', lead: '看着中文意思再听一遍，试着把听到的声音和意思对上。' },
  { id: 3, zh: '原文', lead: '现在看英文原文。点任意一句可以单独听，听完试着跟读。' },
]

/**
 * Scene dialogue in three passes (docs/ROADMAP.md: 先只听，再看中文提示，最后看原文).
 * Props: dialogue {titleZh, lines:[{speaker, name?, en, zh, say?, audio?}]}, onDone()
 */
export default function DialoguePlayer({ dialogue, onDone }) {
  const lines = useMemo(() => dialogue?.lines || [], [dialogue])
  const [pass, setPass] = useState(1)
  const [heard, setHeard] = useState(false)
  const [voices, setVoices] = useState([])
  const canSpeak = useCanSpeak()
  const seq = usePlaySequence()
  const speakers = useMemo(() => speakerIndexMap(lines), [lines])
  const anyRecording = lines.some((l) => hasRecording(l.audio))
  const silent = canSpeak === false && !anyRecording

  useEffect(() => {
    let alive = true
    if (canSpeak) dialogueVoices().then((v) => alive && setVoices(v))
    return () => {
      alive = false
    }
  }, [canSpeak])

  const playOne = (i) => playLine(lines[i], voices, speakers[lines[i].speaker] || 0)

  async function playAll() {
    if (seq.running) {
      seq.stop()
      return
    }
    const done = await seq.run(lines.length, playOne)
    if (done) setHeard(true)
  }

  function goPass(p, autoplay = false) {
    seq.stop()
    setPass(p)
    if (autoplay && !silent) {
      seq.run(lines.length, playOne).then((done) => done && setHeard(true))
    }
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
      ? { label: silent ? '显示中文提示' : '第二遍：看中文提示再听', run: () => goPass(2, true) }
      : pass === 2
        ? { label: '第三遍：看原文', run: () => goPass(3) }
        : {
            label: '下一步：新词和语块',
            run: () => {
              seq.stop()
              onDone()
            },
          }

  return (
    <div className="lesson-dialogue">
      {dialogue.titleZh && <p className="lesson-dialogue__scene">场景：{dialogue.titleZh}</p>}

      <div className="lesson-passes" role="group" aria-label="听对话的三遍">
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

      {silent ? (
        <SilentNote what="对话" then="可以直接看中文提示和原文，对着文字自己读。" />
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
          const current = seq.current === i
          const who = line.name || line.speaker
          return (
            <li
              key={i}
              className={`lesson-line ${side} ${current ? 'is-current' : ''}`}
              aria-current={current ? 'true' : undefined}
            >
              <span className="lesson-line__who">{who}</span>
              {pass === 1 && (
                <span className="lesson-line__bubble lesson-line__bubble--blank">
                  <span className="sr-only">{`说的第 ${i + 1} 句${current ? '，正在说' : ''}`}</span>
                  <span aria-hidden="true" className="lesson-line__dots">
                    {current ? '正在说…' : '· · ·'}
                  </span>
                </span>
              )}
              {pass === 2 && (
                <span className="lesson-line__bubble">
                  <span className="lesson-line__zh">{line.zh}</span>
                </span>
              )}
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
                  <span className="lesson-line__zh">{line.zh}</span>
                  {!silent && (
                    <span className="lesson-line__icon" aria-hidden="true">
                      <IconSpeaker width={16} height={16} />
                    </span>
                  )}
                </button>
              )}
            </li>
          )
        })}
      </ol>

      <NextButton label={next.label} onClick={next.run} />
    </div>
  )
}

