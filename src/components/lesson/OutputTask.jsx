import { useId, useRef, useState } from 'react'
import { focusQuietly } from '../../lib/motion'
import { checkWriting, fixAll, fixIssue } from '../../lib/writingCheck'
import RecordCompare from '../RecordCompare'
import NextButton from './NextButton'

const ANCHOR_ORDER = [
  { key: 'fail', zh: '未达标' },
  { key: 'pass', zh: '达标' },
  { key: 'good', zh: '优秀' },
]

/**
 * C 日 output: write a few sentences from templates → mechanical check (with fixes) →
 * self-check list → compare with three anchor texts → optionally read it aloud and record.
 * Props: lesson, text, onText(text) (kept by the parent, which also saves it for the visit), onDone(),
 *  blockedNote: when set, the lesson can't be finished yet (A/B not done): shown instead of 完成本课
 */
export default function OutputTask({ lesson, text, onText, onDone, blockedNote = null }) {
  const output = lesson.output || {}
  const [checked, setChecked] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [ticks, setTicks] = useState({})
  const [speakOpen, setSpeakOpen] = useState(false)
  const areaRef = useRef(null)
  const reviewRef = useRef(null)
  const ids = useId()

  const result = checkWriting(text)
  const fixable = result.issues.length > 0
  const autoFixable = result.issues.filter((i) => i.fixable).length

  function insertTemplate(tpl) {
    const el = areaRef.current
    const start = el ? el.selectionStart : text.length
    const end = el ? el.selectionEnd : text.length
    const before = text.slice(0, start)
    const after = text.slice(end)
    const sep = before && !/\s$/.test(before) ? ' ' : ''
    const next = `${before}${sep}${tpl}${after}`
    onText(next)
    // Select the first blank so the learner can type straight over it.
    const blankAt = tpl.indexOf('___')
    const caretFrom = before.length + sep.length + (blankAt >= 0 ? blankAt : tpl.length)
    const caretTo = blankAt >= 0 ? caretFrom + 3 : caretFrom
    // After React has committed the new value (a timeout also runs in background tabs, unlike rAF).
    setTimeout(() => {
      if (!areaRef.current) return
      areaRef.current.focus()
      try {
        areaRef.current.setSelectionRange(caretFrom, caretTo)
      } catch {
        /* ignore */
      }
    }, 0)
  }

  function runCheck() {
    setChecked(true)
    if (result.ok) openReview()
  }

  function openReview() {
    setReviewOpen(true)
    setTimeout(() => focusQuietly(reviewRef.current), 0)
  }

  function applyFix(type) {
    const next = type === 'all' ? fixAll(text) : fixIssue(text, type)
    onText(next)
    // The pressed 改正 button disappears with its issue: keep focus somewhere sensible.
    if (checkWriting(next).ok) openReview()
    else setTimeout(() => focusQuietly(areaRef.current), 0)
  }

  let status = ''
  if (checked) {
    if (result.empty) status = '先写几句英文，再检查。'
    else if (result.ok) status = `格式检查通过。你写了 ${result.sentences} 句。`
    else status = `发现 ${result.issues.length} 类格式问题。${autoFixable ? '点「改正」可以一键修好。' : ''}`
  }

  const anchors = output.anchors || {}

  return (
    <div className="lesson-output">
      <p className="lesson-output__prompt">{output.promptZh || '用今天学的句子，写 3 句关于你自己的真话。'}</p>

      {(output.templates || []).length > 0 && (
        <div className="lesson-output__templates">
          <p className="muted lesson-output__hint">点一个句型放进输入框，把 ___ 换成你自己的内容：</p>
          <div className="lesson-output__chips">
            {output.templates.map((tpl) => (
              <button
                key={tpl}
                type="button"
                className="lesson-output__chip"
                lang="en"
                onClick={() => insertTemplate(tpl)}
                aria-label={`插入句型 ${tpl.replace(/_{2,}/g, '空格')}`}
              >
                {tpl}
              </button>
            ))}
          </div>
        </div>
      )}

      <label className="lesson-output__label" htmlFor={`${ids}-text`}>
        你的短文
      </label>
      <textarea
        id={`${ids}-text`}
        ref={areaRef}
        className="lesson-output__area"
        lang="en"
        rows={6}
        value={text}
        onChange={(e) => onText(e.target.value)}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder="Hi, I'm …"
      />

      <div className="btn-row lesson-output__actions">
        <button type="button" className="btn btn--primary" onClick={runCheck}>
          检查格式
        </button>
        {text && (
          <span className="muted mono lesson-output__count">
            {result.sentences} 句
          </span>
        )}
      </div>

      <p className="lesson-output__status" role="status" aria-live="polite">
        {status}
      </p>

      {checked && fixable && (
        <div className="lesson-output__issues">
          <ul className="lesson-output__issue-list">
            {result.issues.map((issue) => (
              <li key={issue.type} className="lesson-output__issue">
                <div className="lesson-output__issue-head">
                  <strong>{issue.titleZh}</strong>
                  <span className="mono muted">× {issue.count}</span>
                </div>
                <p className="lesson-output__issue-detail">{issue.detailZh}</p>
                {issue.samples.map((s, i) => (
                  <code key={i} className="lesson-output__sample" lang="en">
                    {s}
                  </code>
                ))}
                {issue.fixable && (
                  <button type="button" className="btn btn--sm" onClick={() => applyFix(issue.type)}>
                    改正
                  </button>
                )}
              </li>
            ))}
          </ul>
          <div className="btn-row">
            {autoFixable > 1 && (
              <button type="button" className="btn btn--sm" onClick={() => applyFix('all')}>
                全部改正
              </button>
            )}
            {!reviewOpen && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={openReview}>
                这些提示不适用，继续
              </button>
            )}
          </div>
          <p className="muted lesson-output__note">
            机械检查只看大小写、标点和空格。人名、地名的首字母要大写，这一点请你自己看一看。
          </p>
        </div>
      )}

      {reviewOpen && (
        <div className="lesson-output__review">
          <h3 className="lesson-output__subtitle" tabIndex={-1} ref={reviewRef}>
            对照清单自查
          </h3>
          {(output.checklistZh || []).length > 0 && (
            <ul className="lesson-output__checklist">
              {output.checklistZh.map((c, i) => (
                <li key={i}>
                  <label className="lesson-output__check">
                    <input
                      type="checkbox"
                      checked={Boolean(ticks[i])}
                      onChange={(e) => setTicks((t) => ({ ...t, [i]: e.target.checked }))}
                    />
                    <span>{c}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}

          <h3 className="lesson-output__subtitle">和范文比一比</h3>
          <div className="card lesson-output__mine">
            <span className="chip">你写的</span>
            <p lang="en" className="lesson-output__mine-text">
              {text.trim() || '（还没有写）'}
            </p>
          </div>
          <ul className="lesson-anchors">
            {ANCHOR_ORDER.filter((a) => anchors[a.key]).map((a) => (
              <li key={a.key} className={`card lesson-anchor lesson-anchor--${a.key}`}>
                <span className={`chip ${a.key === 'good' ? 'chip--ok' : a.key === 'fail' ? 'chip--accent' : ''}`}>
                  {a.zh}
                </span>
                <p lang="en" className="lesson-anchor__en">
                  {anchors[a.key].en}
                </p>
                {anchors[a.key].noteZh && <p className="lesson-anchor__note">{anchors[a.key].noteZh}</p>}
              </li>
            ))}
          </ul>
          <p className="muted">你的短文更接近哪一篇？对照批注，看看还能改哪一处。</p>

          {text.trim() && (
            <div className="lesson-output__speak">
              <button
                type="button"
                className="btn"
                aria-expanded={speakOpen}
                onClick={() => setSpeakOpen((v) => !v)}
              >
                {speakOpen ? '收起朗读' : '大声读出来（可选）'}
              </button>
              {speakOpen && (
                <div className="lesson-output__record">
                  <RecordCompare key={text.trim()} text={text.trim()} storageKey={`lesson-output:${lesson.id}`} />
                </div>
              )}
            </div>
          )}

          {blockedNote ? (
            <div className="notice notice--warn lesson-output__blocked">
              <p>{blockedNote}</p>
            </div>
          ) : (
            <NextButton label="完成本课，看小结" onClick={onDone} />
          )}
        </div>
      )}
    </div>
  )
}
