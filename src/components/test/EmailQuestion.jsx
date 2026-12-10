// S3 gate writing (lib/gates.js type 'email', README "M4b additions > Email writing in the gate"):
// the prompt (a reply shows the incoming email above the editor) → To, Subject and the body in one box
// (as #/write level 3) → lock the email, compare it with the three anchor emails → the checklist: the
// items with `auto` are decided by lib/writingCheck (checkEmail) and can't be ticked by hand; the
// learner ticks the others. Points = items met (lib/gates scoreEmail).
// While writing (and until 自查好了) the email is a draft in the run (answers[id] = { draft }); after
// that it is the answer, and ticking still updates it.
import { useId, useRef, useState } from 'react'
import { scoreEmail } from '../../lib/gates'
import { focusQuietly } from '../../lib/motion'
import { countWords } from '../../lib/writingCheck'
import EmailView from '../write/EmailView'
import { PartsReminder } from '../write/EmailParts'
import { insertPhrase, selectLater } from '../write/insertPhrase'
import '../write/email.css'
import { EMAIL_LEVELS, anchorSubject } from './s3Shared'

/** An email shown read-only: a label, the header rows that have a value, the body. */
export function MailCard({ label, from, to, subject, body, className = '' }) {
  const rows = [
    ['From', from],
    ['To', to],
    ['Subject', subject],
  ].filter(([, v]) => v)
  return (
    <div className={`email-view ${className}`}>
      {label}
      {rows.length > 0 && (
        <dl className="email-view__head">
          {rows.map(([k, v]) => (
            <div key={k} className="email-view__row">
              <dt>{k}</dt>
              <dd lang="en">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="email-view__body" lang="en">
        {body}
      </p>
    </div>
  )
}

/** The checklist items the site checks (✓ / ✗ and why). */
export function AutoChecks({ items }) {
  return (
    <ul className="test-essay__checks">
      {items.map((c) => (
        <li key={c.id} className={`test-essay__check ${c.ok ? 'is-ok' : 'is-issue'}`}>
          <span className="test-essay__mark" aria-hidden="true">
            {c.ok ? '✓' : '✗'}
          </span>
          <span className="test-essay__check-title">
            <span className="sr-only">{c.ok ? '做到了：' : '还没做到：'}</span>
            {c.zh}
          </span>
          {c.detailZh && <span className="test-essay__check-detail">{c.detailZh}</span>}
        </li>
      ))}
    </ul>
  )
}

export default function EmailQuestion({ q, answer, onDraft, onAnswer, passSub = null }) {
  const final = answer?.value || null
  const draft = answer?.draft || {}
  const cur = final || draft
  const subject = typeof cur.subject === 'string' ? cur.subject : ''
  const text = typeof cur.text === 'string' ? cur.text : ''
  const ticks = Array.isArray(cur.ticks) ? cur.ticks : []
  const self = cur.self || null
  const stage = final ? 'assess' : draft.stage === 'assess' ? 'assess' : 'write'
  const [checked, setChecked] = useState(Boolean(draft.checked))
  const ids = useId()
  const bodyRef = useRef(null)
  const assessRef = useRef(null)

  const score = scoreEmail({ subject, text, ticks }, q)
  const words = countWords(text)
  const autoItems = score.items.filter((i) => i.auto)
  const manualItems = score.items.filter((i) => !i.auto)
  const need = passSub != null ? Math.ceil(passSub * score.max - 1e-9) : null
  const { to } = q.email || {}
  const anchors = q.anchors || {}
  const over = q.maxWords && words > q.maxWords

  /** Keep the email in the run: the answer once confirmed, a draft before. */
  function put(next) {
    const v = { subject, text, ticks, self, ...next }
    const value = { subject: v.subject, text: v.text, ticks: v.ticks, self: v.self }
    if (final) onAnswer(value, false)
    else onDraft({ ...value, stage: next.stage ?? stage, checked: next.checked ?? checked })
  }

  function check() {
    setChecked(true)
    put({ checked: true })
  }

  function pick(phrase) {
    const { next, from, to: end } = insertPhrase(bodyRef.current, text, phrase)
    put({ text: next })
    selectLater(() => bodyRef.current, from, end)
  }

  function lock() {
    if (!text.trim()) {
      check()
      setTimeout(() => focusQuietly(bodyRef.current), 0)
      return
    }
    const notes = []
    if (q.minWords && words < q.minWords) {
      notes.push(`你写了 ${words} 个词，要求 ${q.minWords}–${q.maxWords} 个。不到 ${q.minWords} 个词，自己勾的 ${manualItems.length} 项不算分。`)
    }
    if (!subject.trim()) notes.push('主题还空着。')
    if (!window.confirm(`${notes.join('')}看范文以后，邮件就不能再改了。确定写好了吗？`)) return
    put({ stage: 'assess', checked: true })
    setTimeout(() => focusQuietly(assessRef.current), 0)
  }

  function toggle(id, on) {
    const next = on ? [...new Set([...ticks, id])] : ticks.filter((x) => x !== id)
    put({ ticks: q.checklist.map((c) => c.id).filter((x) => next.includes(x)) })
  }

  const subjectHint =
    q.kind === 'reply' && q.incoming?.subject
      ? `回复别人时，主题可以用 Re: 加原来的主题，比如 Re: ${q.incoming.subject}`
      : '主题要短，一看就知道邮件说什么，比如 Dinner on Saturday?'

  return (
    <div className="test-write test-email">
      <p className="test-q__prompt">
        {q.titleEn && (
          <strong lang="en" className="test-essay__title">
            {q.titleEn}
          </strong>
        )}
        {q.prompt}
      </p>

      {q.incoming && (
        <MailCard
          className="card test-email__incoming"
          label={<span className="chip">收到的邮件</span>}
          from={q.incoming.from}
          to={q.incoming.to}
          subject={q.incoming.subject}
          body={q.incoming.body.join('\n')}
        />
      )}

      {stage === 'write' ? (
        <>
          <div className="test-email__list">
            <p className="test-email__list-title">这 {score.max} 项算分，每项 1 分：</p>
            <ul className="test-write__checklist">
              {q.checklist.map((c) => (
                <li key={c.id}>
                  {c.zh}
                  {c.auto && <span className="chip test-email__auto">自动检查</span>}
                </li>
              ))}
            </ul>
          </div>
          <p className="muted test-write__rule">
            写 {q.minWords}–{q.maxWords} 个词，{q.targetWords} 个左右最好。标「自动检查」的 {autoItems.length} 项由网站检查
            {need != null ? `；其他 ${manualItems.length} 项写完后对照范文自己勾。这一部分要做到 ${need} 项。` : '；其他几项写完后对照范文自己勾。'}
            {q.minWords ? `邮件写到 ${q.minWords} 个词，自己勾的几项才算分。` : ''}
          </p>

          {q.parts && <PartsReminder parts={q.parts} onPick={pick} />}

          <div className="email-head">
            <div className="email-head__row">
              <span className="email-head__label" id={`${ids}-to`}>
                收件人 <span lang="en">To</span>
              </span>
              <span className="email-head__value" lang="en" aria-labelledby={`${ids}-to`}>
                {to || '—'}
              </span>
            </div>
            <div className="email-head__row">
              <label className="email-head__label" htmlFor={`${ids}-subject`}>
                主题 <span lang="en">Subject</span>
              </label>
              <input
                id={`${ids}-subject`}
                className="email-head__input"
                type="text"
                lang="en"
                value={subject}
                onChange={(e) => put({ subject: e.target.value })}
                aria-describedby={`${ids}-subject-hint`}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
              />
            </div>
            <p className="muted email-head__hint" id={`${ids}-subject-hint`}>
              {subjectHint}
            </p>
          </div>

          <label className="test-write__label" htmlFor={`${ids}-body`}>
            正文（从称呼写到你的名字）
          </label>
          <textarea
            id={`${ids}-body`}
            ref={bodyRef}
            className="test-write__area test-email__area"
            lang="en"
            rows={12}
            value={text}
            onChange={(e) => put({ text: e.target.value })}
            aria-describedby={`${ids}-count`}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={to ? `Hi ${to},` : ''}
          />
          <p className={`test-write__count ${over ? 'is-over' : ''}`} id={`${ids}-count`}>
            <span className="mono">{words}</span> 词 · 要求 {q.minWords}–{q.maxWords}
          </p>

          <div className="btn-row test-write__actions">
            <button type="button" className="btn" onClick={check}>
              检查
            </button>
            <button type="button" className="btn btn--primary" onClick={lock}>
              写好了，对照范文自查
            </button>
          </div>
          <p className="test-write__status" role="status" aria-live="polite">
            {checked
              ? text.trim()
                ? `自动检查的 ${autoItems.length} 项做到了 ${autoItems.filter((i) => i.ok).length} 项。`
                : '先写邮件正文，再检查。'
              : ''}
          </p>
          {checked && text.trim() && (
            <div className="test-write__check">
              <AutoChecks items={autoItems} />
              <p className="muted test-write__note">
                检查会随着你修改自动更新。它只看格式、字数、大小写和标点，不看语法和内容；人名、地名的首字母要大写，这一点请你自己看一看。
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="test-write__assess">
          <h3 className="test-write__subtitle" tabIndex={-1} ref={assessRef}>
            和范文比一比
          </h3>
          <EmailView
            to={to}
            subject={subject}
            body={text}
            className="card email-mine"
            label={<span className="chip">你写的 · {words} 词</span>}
          />
          <ul className="test-write__anchors">
            {EMAIL_LEVELS.filter((a) => anchors[a.key]?.en).map((a) => (
              <li key={a.key} className={`card test-write__anchor test-write__anchor--${a.key}`}>
                <MailCard
                  className="email-view--anchor"
                  label={
                    <span className={`chip ${a.key === 'good' ? 'chip--ok' : a.key === 'fail' ? 'chip--accent' : ''}`}>
                      {a.zh} · {countWords(anchors[a.key].en)} 词
                    </span>
                  }
                  subject={anchorSubject(q)}
                  body={anchors[a.key].en}
                />
                {anchors[a.key].noteZh && <p className="test-write__anchor-note">{anchors[a.key].noteZh}</p>}
              </li>
            ))}
          </ul>

          <section className="test-email__part" aria-labelledby={`${ids}-auto`}>
            <h4 className="test-write__legend" id={`${ids}-auto`}>
              网站检查的 {autoItems.length} 项
            </h4>
            <p className="muted test-write__note">这几项按你写的邮件自动判断，不能手动勾。</p>
            <AutoChecks items={autoItems} />
          </section>

          {manualItems.length > 0 && (
            <fieldset className="test-speak__checks">
              <legend className="test-write__legend">对照范文，你做到了哪几项？</legend>
              {score.short && (
                <p className="muted test-write__note">
                  你的邮件有 {words} 个词，不到 {q.minWords} 个，这几项勾了也不算分。还是照实勾一勾，看看下次还要写进什么。
                </p>
              )}
              {manualItems.map((c) => (
                <label key={c.id} className="test-speak__check">
                  <input type="checkbox" checked={ticks.includes(c.id)} onChange={(e) => toggle(c.id, e.target.checked)} />
                  <span>{c.zh}</span>
                </label>
              ))}
            </fieldset>
          )}

          <p className="test-email__points" role="status" aria-live="polite">
            清单做到 <span className="mono">{score.points}</span> / <span className="mono">{score.max}</span> 项
            {need != null ? `，这一部分要做到 ${need} 项。` : '。'}
          </p>

          <fieldset className="test-write__self">
            <legend className="test-write__legend">你的邮件更接近哪一封？（可以不选，不影响分数）</legend>
            <div className="test-write__self-options">
              {EMAIL_LEVELS.map((a) => (
                <label key={a.key} className={`test-write__self-option ${self === a.key ? 'is-picked' : ''}`}>
                  <input type="radio" name={`${ids}-self`} value={a.key} checked={self === a.key} onChange={() => put({ self: a.key })} />
                  <span>{a.zh}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {final ? (
            <p className="muted test-write__note">已记下。改了勾选，分数会跟着更新；点「下一题」继续。</p>
          ) : (
            <div className="btn-row">
              <button type="button" className="btn btn--primary" onClick={() => onAnswer({ subject, text, ticks, self }, true)}>
                自查好了
              </button>
            </div>
          )}
          <p className="muted test-write__note">
            照实勾就好：勾选是为了让你看清这封邮件还差什么。考完可以去「写作」里再写几封邮件，存进作品集。
          </p>
        </div>
      )}
    </div>
  )
}

