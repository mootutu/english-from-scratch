// S1 gate writing (lib/gates.js type 'writing'): write N sentences → mechanical check per sentence
// (lib/writingCheck via gates.writingSentences, one point each) → lock the text, compare it with the
// three anchor texts and pick fail / pass / good. The self-assessment is recorded, not scored.
// While writing, the text is a draft (answers[id] = { draft }); it becomes an answer once the
// learner has picked a self-assessment.
import { useId, useRef, useState } from 'react'
import { WRITING_LEVELS as SELF_LEVELS, scoreWriting } from '../../lib/gates'
import { focusQuietly } from '../../lib/motion'

/** Distinct problems across the sentences, with their explanations. */
function problemTypes(sentences) {
  const seen = new Map()
  for (const s of sentences) for (const i of s.issues) if (!seen.has(i.titleZh)) seen.set(i.titleZh, i.detailZh)
  return [...seen.entries()]
}

export default function WritingQuestion({ q, answer, onDraft, onAnswer }) {
  const final = answer?.value || null
  const draft = answer?.draft || {}
  const text = final ? final.text : draft.text || ''
  const locked = Boolean(final) || draft.stage === 'assess'
  const self = final?.self || null
  const [checked, setChecked] = useState(Boolean(draft.checked))
  const ids = useId()
  const areaRef = useRef(null)
  const assessRef = useRef(null)

  const max = q.maxPoints || q.sentences || 5
  const want = q.sentences || max
  const result = scoreWriting(text, max)
  const counted = result.sentences.slice(0, max)
  const problems = problemTypes(counted)
  const anchors = q.anchors || {}

  function setText(t) {
    onDraft({ text: t, stage: 'write', checked })
  }

  function check() {
    setChecked(true)
    onDraft({ text, stage: 'write', checked: true })
  }

  function lock() {
    if (!text.trim()) {
      setChecked(true)
      setTimeout(() => focusQuietly(areaRef.current), 0)
      return
    }
    const short = result.count < want ? `你写了 ${result.count} 句，要写 ${want} 句。` : ''
    if (!window.confirm(`${short}看范文之后就不能再改了。确定写好了吗？`)) return
    onDraft({ text, stage: 'assess', checked: true })
    setTimeout(() => focusQuietly(assessRef.current), 0)
  }

  let status = ''
  if (checked && !locked) {
    if (!result.count) status = '还没有写出完整的句子。'
    else status = `写了 ${result.count} 句，前 ${Math.min(result.count, max)} 句里格式通过 ${result.points} 句。`
  }

  return (
    <div className="test-write">
      <p className="test-q__prompt">{q.prompt}</p>
      {q.checklistZh?.length > 0 && (
        <ul className="test-write__checklist">
          {q.checklistZh.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
      <p className="muted test-write__rule">
        写 {want} 句话。前 {max} 句里，每句通过格式检查（句首大写、I 大写、半角标点、句末有标点）得 1 分。写完后对照 3
        篇范文给自己评一级，自评不计分。
      </p>

      {!locked ? (
        <>
          <label className="test-write__label" htmlFor={`${ids}-text`}>
            你的短文
          </label>
          <textarea
            id={`${ids}-text`}
            ref={areaRef}
            className="test-write__area"
            lang="en"
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Hi, I'm …"
          />
          <p className="test-write__count" aria-live="polite">
            <span className="mono">{result.count}</span> / {want} 句
          </p>

          <div className="btn-row test-write__actions">
            <button type="button" className="btn" onClick={check}>
              检查格式
            </button>
            <button type="button" className="btn btn--primary" onClick={lock}>
              写好了，对照范文自评
            </button>
          </div>

          <p className="test-write__status" role="status" aria-live="polite">
            {status}
          </p>

          {checked && counted.length > 0 && (
            <div className="test-write__check">
              <ol className="test-write__sentences">
                {counted.map((s, i) => (
                  <li key={`${i}-${s.text}`} className={`test-write__sentence ${s.ok ? 'is-ok' : 'is-issue'}`}>
                    <span lang="en" className="test-write__sentence-text">
                      {s.text}
                    </span>
                    <span className="test-write__sentence-note">
                      {s.ok ? '格式通过' : s.issues.map((x) => x.titleZh).join('；')}
                    </span>
                  </li>
                ))}
              </ol>
              {result.count > max && (
                <p className="muted test-write__more">只看前 {max} 句，后面的句子不计分。</p>
              )}
              {problems.length > 0 && (
                <ul className="test-write__problems">
                  {problems.map(([title, detail]) => (
                    <li key={title}>
                      <strong>{title}</strong>：{detail}
                    </li>
                  ))}
                </ul>
              )}
              <p className="muted test-write__note">
                格式检查只看大小写、标点和空格，不看语法。人名、地名的首字母要大写，这一点请你自己看一看。
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="test-write__assess">
          <h3 className="test-write__subtitle" tabIndex={-1} ref={assessRef}>
            和范文比一比
          </h3>
          <div className="card test-write__mine">
            <span className="chip">你写的</span>
            <p lang="en" className="test-write__mine-text">
              {text}
            </p>
            <p className="muted test-write__mine-meta">
              {result.count} 句，前 {Math.min(result.count, max)} 句里格式通过 {result.points} 句。
            </p>
          </div>
          <ul className="test-write__anchors">
            {SELF_LEVELS.filter((a) => anchors[a.key]).map((a) => (
              <li key={a.key} className={`card test-write__anchor test-write__anchor--${a.key}`}>
                <span className={`chip ${a.key === 'good' ? 'chip--ok' : a.key === 'fail' ? 'chip--accent' : ''}`}>
                  {a.zh}
                </span>
                <p lang="en" className="test-write__anchor-en">
                  {anchors[a.key].en}
                </p>
                {anchors[a.key].noteZh && <p className="test-write__anchor-note">{anchors[a.key].noteZh}</p>}
              </li>
            ))}
          </ul>
          <fieldset className="test-write__self">
            <legend className="test-write__legend">你的短文更接近哪一篇？</legend>
            <div className="test-write__self-options">
              {SELF_LEVELS.map((a) => (
                <label key={a.key} className={`test-write__self-option ${self === a.key ? 'is-picked' : ''}`}>
                  <input
                    type="radio"
                    name={`${ids}-self`}
                    value={a.key}
                    checked={self === a.key}
                    onChange={() => onAnswer({ text, self: a.key }, false)}
                  />
                  <span>{a.zh}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className="muted test-write__note">自评只是记下来，帮你以后对比进步，不影响分数。</p>
        </div>
      )}
    </div>
  )
}
