// S3 gate result pieces (README "M4b additions"): the email with its 8-item checklist (which items the
// site checked, which the learner ticked), and the speaking self-check (read-aloud scores or self
// levels, the situations with their ticks and the takes kept on this device).
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { claimPlayback } from '../../lib/audio'
import { scoreEmail } from '../../lib/gates'
import { getTake } from '../../lib/recordings'
import { countWords } from '../../lib/writingCheck'
import EmailView from '../write/EmailView'
import { MailCard } from './EmailQuestion'
import { EMAIL_LEVELS, readSelfZh, situationTakeKey } from './s3Shared'

const pct = (x) => Math.round((Number(x) || 0) * 100)

/** The email written in the gate: points, the checklist item by item, the email itself. */
export function EmailSummary({ writing, q, passSub = null }) {
  if (!writing || !q) return null
  const score = scoreEmail({ subject: writing.subject, text: writing.text, ticks: writing.ticks }, q)
  const level = EMAIL_LEVELS.find((l) => l.key === writing.self)?.zh || null
  const need = passSub != null ? Math.ceil(passSub * score.max - 1e-9) : null
  const ok = need == null || score.points >= need
  return (
    <section className="section">
      <h2 className="section__title">你的邮件</h2>
      <div className="card test-write__mine">
        <div className="test-write__mine-head">
          <span className={`chip ${ok ? 'chip--ok' : 'chip--accent'}`}>
            清单 {score.points} / {score.max} 项{need != null ? (ok ? ' · 达标' : ` · 要 ${need} 项`) : ''}
          </span>
          {level && <span className="chip">自评：{level}</span>}
        </div>
        {q.incoming && (
          <details className="test-email__reply-to">
            <summary>回复的是这封邮件</summary>
            <MailCard from={q.incoming.from} subject={q.incoming.subject} body={q.incoming.body.join('\n')} />
          </details>
        )}
        {writing.text ? (
          <EmailView to={q.email?.to} subject={writing.subject} body={writing.text} label={<span className="muted">{countWords(writing.text)} 词</span>} />
        ) : (
          <p className="muted">这次没有写。</p>
        )}
        <ul className="test-essay__checks test-email__result-list">
          {score.items.map((c) => (
            <li key={c.id} className={`test-essay__check ${c.ok ? 'is-ok' : 'is-issue'}`}>
              <span className="test-essay__mark" aria-hidden="true">
                {c.ok ? '✓' : '✗'}
              </span>
              <span className="test-essay__check-title">
                <span className="sr-only">{c.ok ? '做到了：' : '还没做到：'}</span>
                {c.zh}
              </span>
              <span className="test-essay__check-detail">
                {c.auto
                  ? `网站检查：${c.detailZh}`
                  : c.ok
                    ? '你自己勾的。'
                    : c.ticked
                      ? `你勾了这一项，但邮件不到 ${q.minWords} 个词，所以不算分。`
                      : '你没有勾这一项。下次写邮件时，记得把它写进去。'}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="muted">
        想多练邮件，可以去<Link to="/write">写作</Link>写邮件任务，写好的会存进<Link to="/portfolio">作品集</Link>，也可以导出求反馈。
      </p>
    </section>
  )
}

/** Play one take kept on this device (lib/recordings), if there is one. */
function TakeButton({ storageKey }) {
  const [url, setUrl] = useState(null)
  const [playing, setPlaying] = useState(false)
  const audioRef = useRef(null)
  const releaseRef = useRef(null)

  useEffect(() => {
    let alive = true
    let made = null
    getTake(storageKey).then((t) => {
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
  }, [storageKey])

  if (!url) return null
  function play() {
    if (playing) {
      audioRef.current?.pause()
      releaseRef.current?.()
      setPlaying(false)
      return
    }
    const a = new Audio(url)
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
    <button type="button" className="btn btn--sm" onClick={play}>
      {playing ? '停止播放' : '听我的录音'}
    </button>
  )
}

/** The S3 speaking part: each sentence read aloud and each situation, as the learner left them. */
export function S3SpeakingSummary({ speaking, testId }) {
  if (!speaking || speaking.kind !== 's3') return null
  const reads = speaking.readAloud || []
  const sits = speaking.situations || []
  const scored = reads.filter((r) => r.mode === 'speech' && typeof r.score === 'number')
  const avg = scored.length ? scored.reduce((n, r) => n + r.score, 0) / scored.length : null
  return (
    <section className="section">
      <h2 className="section__title">你的口语</h2>
      <p className="muted">
        这一部分不计分，只记下来，方便以后对比进步。
        {avg != null ? `语音识别平均听出了 ${pct(avg)}% 的词。` : ''}
      </p>
      <div className="card test-write__mine">
        <h3 className="test-weak__title">朗读</h3>
        <ol className="test-s3speak__list">
          {reads.map((r) => (
            <li key={r.questionId} className="test-s3speak__item">
              <span lang="en" className="test-s3speak__en">
                {r.en}
              </span>
              <span className="muted test-s3speak__how">
                {r.mode === 'speech'
                  ? `语音识别：听出 ${pct(r.score)}% 的词${r.ok ? '，读得清楚' : ''}`
                  : r.mode === 'self'
                    ? `自评：${readSelfZh(r.self) || '—'}`
                    : r.mode === 'none'
                      ? '跳过了'
                      : '没有作答'}
              </span>
            </li>
          ))}
        </ol>
      </div>
      {sits.length > 0 && (
        <div className="card test-write__mine">
          <h3 className="test-weak__title">情景应答</h3>
          <ol className="test-s3speak__list">
            {sits.map((s) => (
              <li key={s.questionId} className="test-s3speak__item">
                <span>{s.situationZh}</span>
                <span className="muted test-s3speak__how">
                  {s.mode === 'none'
                    ? '跳过了'
                    : `${s.recorded ? `录了音${s.seconds ? `，${s.seconds} 秒` : ''}` : '没有录音，大声说了'}${
                        s.checkCount ? ` · 清单勾了 ${s.checks.length} / ${s.checkCount} 条` : ''
                      }`}
                </span>
                {s.recorded && s.id && (
                  <span className="btn-row">
                    <TakeButton storageKey={situationTakeKey(testId, s.id)} />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
      <p className="muted">
        从 S3 起，建议每周和真人练一次口语。找语伴或老师练的时候，可以请对方按情景里的清单给你提意见。
      </p>
    </section>
  )
}
