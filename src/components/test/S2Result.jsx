// S2 gate result pieces: the writing (five checks + self-assessment), the speaking self-assessment
// (with the take kept on this device), and the link to the irregular-verb page.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { claimPlayback } from '../../lib/audio'
import { WRITING_LEVELS, scoreEssay } from '../../lib/gates'
import { getTake } from '../../lib/recordings'
import { EssayChecks } from './EssayQuestion'
import { speakingTakeKey } from './s2Shared'

const levelZh = (key) => WRITING_LEVELS.find((l) => l.key === key)?.zh || null

/** What the learner wrote for "Last Weekend": the checks, the points and the self-assessment. */
export function EssaySummary({ writing, q }) {
  if (!writing) return null
  const result = scoreEssay(writing.text, q || {})
  const level = levelZh(writing.self)
  return (
    <section className="section">
      <h2 className="section__title">你的写作</h2>
      <div className="card test-write__mine">
        <div className="test-write__mine-head">
          <span className="chip">
            检查得分 {writing.points} / {writing.max}
          </span>
          {level && <span className="chip chip--ok">自评：{level}</span>}
        </div>
        {writing.text ? (
          <>
            <p lang="en" className="test-write__mine-text">
              {writing.text}
            </p>
            <EssayChecks result={result} />
          </>
        ) : (
          <p className="muted">这次没有写。</p>
        )}
      </div>
      <p className="muted">
        想多练写作，可以去<Link to="/write">写作</Link>写「上周末」日记，写好的会存进<Link to="/portfolio">作品集</Link>。
      </p>
    </section>
  )
}

/** The speaking self-assessment: level, checklist ticks, and the take if this device kept it. */
export function SpeakingSummary({ speaking, q, testId }) {
  const [url, setUrl] = useState(null)
  const [playing, setPlaying] = useState(false)
  const audioRef = useRef(null)
  const releaseRef = useRef(null)

  useEffect(() => {
    if (!speaking?.recorded) return undefined
    let alive = true
    let made = null
    getTake(speakingTakeKey(testId)).then((t) => {
      if (!alive || !t?.blob) return
      made = URL.createObjectURL(t.blob)
      setUrl(made)
    })
    return () => {
      alive = false
      audioRef.current?.pause()
      releaseRef.current?.()
      if (made) URL.revokeObjectURL(made)
    }
  }, [speaking?.recorded, testId])

  if (!speaking) return null
  const level = levelZh(speaking.self)
  const list = q?.checklistZh || []

  function play() {
    if (playing) {
      audioRef.current?.pause()
      releaseRef.current?.()
      setPlaying(false)
      return
    }
    const a = new Audio(url)
    // Through lib/audio, so another sound starting on the page stops the take (and the take stops it).
    releaseRef.current = claimPlayback(() => {
      a.pause()
      if (audioRef.current === a) setPlaying(false)
    })
    audioRef.current = a
    setPlaying(true)
    const ended = () => {
      if (audioRef.current !== a) return
      releaseRef.current?.()
      setPlaying(false)
    }
    a.onended = ended
    a.onerror = ended
    a.play().catch(ended)
  }

  return (
    <section className="section">
      <h2 className="section__title">你的口语</h2>
      <div className="card test-write__mine">
        {speaking.mode === 'none' ? (
          <p className="muted">这次跳过了口语。下次可以试着讲一讲，录下来听听自己。</p>
        ) : (
          <>
            <div className="test-write__mine-head">
              <span className="chip">不计分</span>
              {level && <span className="chip chip--ok">自评：{level}</span>}
              <span className="muted">{speaking.recorded ? `录了音${speaking.seconds ? `，${speaking.seconds} 秒` : ''}` : '没有录音，大声说了'}</span>
            </div>
            {list.length > 0 && (
              <ul className="test-essay__checks">
                {list.map((c, i) => {
                  const ok = speaking.checks.includes(i)
                  return (
                    <li key={c} className={`test-essay__check ${ok ? 'is-ok' : 'is-issue'}`}>
                      <span className="test-essay__mark" aria-hidden="true">
                        {ok ? '✓' : '·'}
                      </span>
                      <span className="sr-only">{ok ? '做到了：' : '没有勾选：'}</span>
                      <span className="test-essay__check-title">{c}</span>
                    </li>
                  )
                })}
              </ul>
            )}
            {url && (
              <div className="btn-row">
                <button type="button" className="btn btn--sm" onClick={play}>
                  {playing ? '停止播放' : '听我的录音'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}

/** Under the missed irregular verbs: where to practise them. */
export function IrregularLink() {
  return (
    <p className="muted test-weak__more">
      没答对的动词已经加入复习。也可以去<Link to="/irregular">不规则动词表</Link>按读音分组再记一遍。
    </p>
  )
}
