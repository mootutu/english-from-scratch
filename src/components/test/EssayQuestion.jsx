// S2 gate writing (lib/gates.js type 'essay'): write about `targetWords` words → the five word-based
// checks (lib/gates scoreEssay → lib/writingCheck checkEssay; one point each) → lock the text, compare
// it with the three anchor texts and pick fail / pass / good. The self-assessment is saved, not scored.
// While writing, the text is a draft (answers[id] = { draft }); it becomes an answer once the learner
// has picked a self-assessment.
import { useId, useRef, useState } from 'react'
import { WRITING_LEVELS, scoreEssay } from '../../lib/gates'
import { focusQuietly } from '../../lib/motion'

/** The five checks as a list (✓ / ✗ with the reason). */
export function EssayChecks({ result }) {
  return (
    <ul className="test-essay__checks">
      {result.checks.map((c) => (
        <li key={c.id} className={`test-essay__check ${c.ok ? 'is-ok' : 'is-issue'}`}>
          <span className="test-essay__mark" aria-hidden="true">
            {c.ok ? '✓' : '✗'}
          </span>
          <span className="sr-only">{c.ok ? '通过：' : '还没做到：'}</span>
          <span className="test-essay__check-title">{c.titleZh}</span>
          <span className="test-essay__check-detail">{c.detailZh}</span>
        </li>
      ))}
    </ul>
  )
}

export default function EssayQuestion({ q, answer, onDraft, onAnswer }) {
  const final = answer?.value || null
  const draft = answer?.draft || {}
  const text = final ? final.text : draft.text || ''
  const locked = Boolean(final) || draft.stage === 'assess'
  const self = final?.self || null
  const [checked, setChecked] = useState(Boolean(draft.checked))
  const ids = useId()
  const areaRef = useRef(null)
  const assessRef = useRef(null)

  const result = scoreEssay(text, q)
  const anchors = q.anchors || {}
  const { minWords, targetWords, maxWords } = q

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
    const short = result.words < minWords ? `你写了 ${result.words} 个词，要求至少 ${minWords} 个。` : ''
    if (!window.confirm(`${short}看范文之后就不能再改了。确定写好了吗？`)) return
    onDraft({ text, stage: 'assess', checked: true })
    setTimeout(() => focusQuietly(assessRef.current), 0)
  }

  const over = maxWords && result.words > maxWords

  return (
    <div className="test-write test-essay">
      <p className="test-q__prompt">
        {q.titleEn && (
          <strong lang="en" className="test-essay__title">
            {q.titleEn}
          </strong>
        )}
        {q.prompt}
      </p>
      {q.checklistZh?.length > 0 && (
        <ul className="test-write__checklist">
          {q.checklistZh.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
      <p className="muted test-write__rule">
        写 {minWords}–{maxWords} 个词，{targetWords} 个左右最好。5 项检查各 1 分：够 {minWords} 个词、每句句首大写、I 大写、半角标点和句末标点、至少 4
        个过去式（was / were、-ed、went 这样的不规则过去式）。检查只看这些，不看语法。写完后对照 3 篇范文给自己评一级，自评不计分。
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
            rows={9}
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Last weekend I …"
          />
          <p className={`test-write__count ${over ? 'is-over' : ''}`} aria-live="polite">
            <span className="mono">{result.words}</span> 词 · 要求 {minWords}–{maxWords}
            {over ? '，有点长了，不扣分' : ''}
          </p>

          <div className="btn-row test-write__actions">
            <button type="button" className="btn" onClick={check}>
              检查
            </button>
            <button type="button" className="btn btn--primary" onClick={lock}>
              写好了，对照范文自评
            </button>
          </div>

          <p className="test-write__status" role="status" aria-live="polite">
            {checked ? `5 项检查通过 ${result.points} 项。` : ''}
          </p>
          {checked && (
            <div className="test-write__check">
              <EssayChecks result={result} />
              <p className="muted test-write__note">检查会随着你修改自动更新。人名、地名的首字母要大写，这一点请你自己看一看。</p>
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
              {result.words} 个词，5 项检查通过 {result.points} 项。
            </p>
          </div>
          <ul className="test-write__anchors">
            {WRITING_LEVELS.filter((a) => anchors[a.key]).map((a) => (
              <li key={a.key} className={`card test-write__anchor test-write__anchor--${a.key}`}>
                <span className={`chip ${a.key === 'good' ? 'chip--ok' : a.key === 'fail' ? 'chip--accent' : ''}`}>{a.zh}</span>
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
              {WRITING_LEVELS.map((a) => (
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
