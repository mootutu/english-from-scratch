// #/write/:taskId for an email task (content/README.md, M4a "Email writing tasks"): To + subject →
// the email in its level's form (1 fill the frame's blanks, 2 one box per part with a 句库, 3 one box
// with the parts as a reminder) and the email it makes → mechanical check (checkEmail) → self-check
// list → three anchor emails + self level → 保存到作品集 → 导出求反馈. Drafts are autosaved per task:
// the blanks (1), the parts (2) or the text (3), plus the subject.
import { useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ExportForFeedback from '../ExportForFeedback'
import { IconCheck } from '../Icons'
import { focusQuietly } from '../../lib/motion'
import {
  EMAIL_LEVEL_ZH,
  SELF_LEVELS,
  countWords,
  dateZh,
  discardDraft,
  entriesForTask,
  saveEntry,
  timeZh,
  wordRangeZh,
  wordStatus,
} from '../../lib/portfolio'
import { getState, useStore } from '../../lib/storage'
import {
  blanksFromText,
  checkEmail,
  countBlanks,
  fillFrame,
  fixEmailIssue,
  fixFrameBlanks,
  fixParts,
  fixSubject,
  joinParts,
  partsFromText,
} from '../../lib/writingCheck'
import EmailView from './EmailView'
import FrameFill from './FrameFill'
import { PartsEditor, PartsReminder } from './EmailParts'
import { insertPhrase, selectLater } from './insertPhrase'
import useDraftAutosave from './useDraftAutosave'
import './email.css'

/** The level the page can run: a level-1 task needs a frame and a level-2 task parts (else level 3). */
function levelOf(task) {
  if (task.level === 1 && countBlanks(task.frame) > 0) return 1
  if (task.level === 2 && task.parts?.length) return 2
  return 3
}

const pad = (list, n) => Array.from({ length: n }, (_, i) => String(list?.[i] ?? ''))

/** What the learner had typed, from the saved draft (or empty). */
function initialDoc(task, level, draft) {
  const email = task.email || {}
  const defaultSubject = level === 1 ? email.subject || '' : ''
  const doc = {
    subject: typeof draft?.subject === 'string' ? draft.subject : defaultSubject,
    blanks: [],
    parts: [],
    body: '',
  }
  const text = String(draft?.text || '')
  if (level === 1) {
    const n = countBlanks(task.frame)
    doc.blanks = pad(Array.isArray(draft?.blanks) ? draft.blanks : text ? blanksFromText(task.frame, text) : null, n)
  } else if (level === 2) {
    const n = task.parts.length
    doc.parts = pad(Array.isArray(draft?.parts) ? draft.parts : text ? partsFromText(text, n) : null, n)
  } else {
    doc.body = text
  }
  return doc
}

function emptyDoc(task, level) {
  return initialDoc(task, level, null)
}

export default function EmailEditor({ task, head }) {
  const ids = useId()
  const level = levelOf(task)
  const email = task.email || {}
  const requireSubject = Boolean(email.requireSubject)
  const defaultSubject = level === 1 ? email.subject || '' : ''
  const [portfolio] = useStore((s) => s.portfolio)
  // The draft is read once: from here on the inputs are the source of truth and are saved back.
  const [initial] = useState(() => getState().drafts[task.id] || null)
  const [doc, setDoc] = useState(() => initialDoc(task, level, initial))
  const [entryId, setEntryId] = useState(initial?.entryId || null)
  const [selfLevel, setSelfLevel] = useState(initial?.selfLevel || null)
  const [checked, setChecked] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(Boolean(initial?.entryId && initial?.text))
  const [ticks, setTicks] = useState({})
  const [saveMsg, setSaveMsg] = useState(null)
  const { schedule, cancel, savedAt, setSavedAt } = useDraftAutosave(task.id, initial?.updatedAt || null)

  const bodyRef = useRef(null)
  const firstFieldRef = useRef(null)
  const reviewRef = useRef(null)
  const issuesRef = useRef(null)

  const editingEntry = entryId ? portfolio.find((e) => e.id === entryId) || null : null
  const doneCount = entriesForTask(task.id, portfolio).length

  /* ---- the email ---- */

  const composed = level === 1 ? fillFrame(task.frame, doc.blanks) : level === 2 ? joinParts(doc.parts) : doc.body
  const typed =
    level === 1 ? doc.blanks.some((v) => v.trim()) : level === 2 ? doc.parts.some((v) => v.trim()) : Boolean(doc.body.trim())
  const subjectTouched = requireSubject && doc.subject.trim() !== defaultSubject.trim()
  const hasInput = typed || subjectTouched
  // The subject that goes with the email: the learner's, or the task's when there is no subject field.
  const subject = requireSubject ? doc.subject : email.subject || ''

  function draftOf(d, level_ = selfLevel) {
    const has =
      (level === 1 ? d.blanks.some((v) => v.trim()) : level === 2 ? d.parts.some((v) => v.trim()) : d.body.trim()) ||
      (requireSubject && d.subject.trim() !== defaultSubject.trim())
    const base = { entryId: editingEntry ? entryId : null, selfLevel: level_ }
    // Nothing typed yet: an empty draft (saveDraft removes it unless it belongs to a portfolio entry).
    if (!has) return { ...base, text: '' }
    const text = level === 1 ? fillFrame(task.frame, d.blanks) : level === 2 ? joinParts(d.parts) : d.body
    return {
      ...base,
      text,
      ...(requireSubject ? { subject: d.subject } : {}),
      ...(level === 1 ? { blanks: d.blanks } : level === 2 ? { parts: d.parts } : {}),
    }
  }

  function changeDoc(next) {
    setDoc(next)
    setSaveMsg(null)
    schedule(draftOf(next))
  }

  const setBlank = (i, v) => changeDoc({ ...doc, blanks: doc.blanks.map((x, k) => (k === i ? v : x)) })
  const setPart = (i, v) => changeDoc({ ...doc, parts: doc.parts.map((x, k) => (k === i ? v : x)) })
  const setBody = (v) => changeDoc({ ...doc, body: v })
  const setSubject = (v) => changeDoc({ ...doc, subject: v })

  function changeLevel(lv) {
    setSelfLevel(lv)
    setSaveMsg(null)
    schedule(draftOf(doc, lv))
  }

  function pickForBody(phrase) {
    const { next, from, to } = insertPhrase(bodyRef.current, doc.body, phrase)
    setBody(next)
    selectLater(() => bodyRef.current, from, to)
  }

  /* ---- check ---- */

  const checkOf = (d) =>
    checkEmail(
      level === 1 ? fillFrame(task.frame, d.blanks) : level === 2 ? joinParts(d.parts) : d.body,
      task,
      { subject: requireSubject ? d.subject : undefined, countWords },
    )
  const result = checkOf(doc)
  const words = result.words
  const wStatus = wordStatus(words, task)

  /** The document with one type of problem fixed ('all': every fixable one). */
  function fixedDoc(type, target) {
    if (target === 'subject') return { ...doc, subject: fixSubject(doc.subject) }
    const next = { ...doc }
    if (type === 'all' && requireSubject && doc.subject.trim()) next.subject = fixSubject(doc.subject)
    if (level === 1) next.blanks = fixFrameBlanks(task.frame, doc.blanks, type)
    else if (level === 2) next.parts = fixParts(doc.parts, type)
    else next.body = fixEmailIssue(doc.body, type)
    return next
  }
  const sameDoc = (a, b) =>
    a.subject === b.subject && a.body === b.body && a.blanks.join('\u0000') === b.blanks.join('\u0000') && a.parts.join('\u0000') === b.parts.join('\u0000')
  // A fix button only where the fix changes something here (a frame's own words are never changed).
  const fixes = Object.fromEntries(
    result.issues.filter((i) => i.fixable).map((i) => [i.type, fixedDoc(i.type, i.target)]).filter(([, d]) => !sameDoc(d, doc)),
  )
  const fixCount = Object.keys(fixes).length

  function openReview() {
    setReviewOpen(true)
    setTimeout(() => focusQuietly(reviewRef.current), 0)
  }

  function runCheck() {
    setChecked(true)
    if (hasInput && result.ok) openReview()
  }

  function applyFix(type) {
    const next = type === 'all' ? fixedDoc('all') : fixes[type]
    if (!next) return
    changeDoc(next)
    if (checkOf(next).ok) openReview()
    // The pressed button goes away with its issue: keep focus on the list of what is left.
    else setTimeout(() => focusQuietly(issuesRef.current), 0)
  }

  /* ---- portfolio ---- */

  const trimmed = composed.replace(/\s+$/, '')
  const isSaved = Boolean(
    editingEntry &&
      editingEntry.text === trimmed &&
      (editingEntry.selfLevel || null) === selfLevel &&
      (editingEntry.subject || '') === subject,
  )

  function save(asNew = false) {
    if (!typed) return
    cancel()
    const id = saveEntry({
      taskId: task.id,
      text: composed,
      selfLevel,
      entryId: asNew || !editingEntry ? null : entryId,
      subject,
      ...(level === 1 ? { blanks: doc.blanks } : level === 2 ? { parts: doc.parts } : {}),
    })
    const updated = Boolean(editingEntry) && !asNew
    setEntryId(id)
    setSavedAt(new Date().toISOString())
    setSaveMsg(updated ? '已更新作品集里的这一封。' : '已保存到作品集。')
  }

  function startNew() {
    if (typed && !isSaved) {
      const ok = window.confirm('现在的邮件还没有保存到作品集，清空以后找不回来。确定开始写新的一封吗？')
      if (!ok) return
    }
    cancel()
    discardDraft(task.id)
    setDoc(emptyDoc(task, level))
    setEntryId(null)
    setSelfLevel(null)
    setSavedAt(null)
    setChecked(false)
    setReviewOpen(false)
    setTicks({})
    setSaveMsg(null)
    setTimeout(() => focusQuietly(firstFieldRef.current), 0)
  }

  /* ---- status lines ---- */

  let checkStatus = ''
  if (checked) {
    if (!typed) checkStatus = level === 1 ? '先把空填上，再检查。' : '先写几句英文，再检查。'
    else if (result.ok) checkStatus = `格式检查通过。这封邮件 ${words} 词、${result.sentences} 句。`
    else
      checkStatus = `发现 ${result.issues.length} 类问题。${fixCount ? '有「改正」按钮的可以一键修好，其他的请你自己改一改。' : '请照着提示自己改一改。'}`
  }

  let countNote = ''
  if (wStatus === 'short') countNote = `还差 ${task.minWords - words} 词`
  else if (wStatus === 'long') countNote = `多了 ${words - task.maxWords} 词，可以删掉一句`
  else if (wStatus === 'ok') countNote = '字数合适'

  const anchors = task.anchors || {}
  const levelLead = {
    1: '把每个空填上，邮件就写好了。点一个空，它的提示会出现在这一行下面；按回车跳到下一个空。',
    2: `这封邮件分 ${task.parts?.length || 0} 部分，每个框写一两句。点句库里的句子可以放进框里，再改成你自己的话。`,
    3: '自由写一整封邮件。下面是它该有的几部分，想不起来怎么说时，打开句库看看。',
  }[level]

  return (
    <div className="container write write-page">
      {head}
      <p className="write-page__prompt">{task.promptZh}</p>

      {editingEntry && (
        <div className="notice write__notice">
          <p>
            你正在修改作品集里 {dateZh(editingEntry.createdAt)} 写的这一封。保存会更新它；想保留原来的版本，就点「另存为新的一封」。
          </p>
        </div>
      )}
      {!editingEntry && doneCount > 0 && (
        <p className="muted write-page__done">
          这个任务你已经写过 {doneCount} 封，<Link to="/portfolio" className="text-link">在作品集里回看</Link>。可以隔一段时间再写一次，比比看。
        </p>
      )}

      {/* ---- 1 the email ---- */}
      <section className="write-section" aria-labelledby={`${ids}-write`}>
        <h2 className="write-section__title" id={`${ids}-write`}>
          写邮件 <span className="chip email-level">{EMAIL_LEVEL_ZH[level]}</span>
        </h2>
        <p className="email-lead">{levelLead}</p>

        <div className="email-head">
          <div className="email-head__row">
            <span className="email-head__label" id={`${ids}-to`}>
              收件人 <span lang="en">To</span>
            </span>
            <span className="email-head__value" lang="en" aria-labelledby={`${ids}-to`}>
              {email.to || '—'}
            </span>
          </div>
          <div className="email-head__row">
            {requireSubject ? (
              <>
                <label className="email-head__label" htmlFor={`${ids}-subject`}>
                  主题 <span lang="en">Subject</span>
                </label>
                <input
                  id={`${ids}-subject`}
                  className="email-head__input"
                  type="text"
                  lang="en"
                  value={doc.subject}
                  onChange={(e) => setSubject(e.target.value)}
                  aria-describedby={`${ids}-subject-hint`}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                />
              </>
            ) : (
              <>
                <span className="email-head__label">
                  主题 <span lang="en">Subject</span>
                </span>
                <span className="email-head__value" lang="en">
                  {email.subject || '—'}
                </span>
              </>
            )}
          </div>
          {requireSubject && (
            <p className="muted email-head__hint" id={`${ids}-subject-hint`}>
              {level === 1
                ? '主题已经写好了，可以照用，也可以改。'
                : '主题要短，一看就知道邮件说什么。回复别人时，用 Re: 加原来的主题。'}
              {level !== 1 && email.subject && (
                <>
                  {' '}
                  比如：<span lang="en">{email.subject}</span>
                </>
              )}
            </p>
          )}
        </div>

        {level === 1 && (
          <FrameFill
            frame={task.frame}
            values={doc.blanks}
            hints={task.blanksZh || []}
            onChange={setBlank}
            inputRef={(i, el) => {
              if (i === 0) firstFieldRef.current = el
            }}
          />
        )}

        {level === 2 && (
          <div
            ref={(el) => {
              firstFieldRef.current = el?.querySelector('textarea') || null
            }}
          >
            <PartsEditor parts={task.parts} values={doc.parts} onChange={setPart} to={email.to} />
          </div>
        )}

        {level === 3 && (
          <>
            <PartsReminder parts={task.parts} onPick={pickForBody} />
            <h3 className="email-body-title">
              <label htmlFor={`${ids}-body`}>正文（从称呼写到你的名字）</label>
            </h3>
            <textarea
              id={`${ids}-body`}
              ref={(el) => {
                bodyRef.current = el
                firstFieldRef.current = el
              }}
              className="write-area"
              lang="en"
              rows={12}
              value={doc.body}
              onChange={(e) => setBody(e.target.value)}
              aria-describedby={`${ids}-count ${ids}-draft`}
              placeholder={email.to ? `Hi ${email.to},` : ''}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </>
        )}

        <p className={`write-count write-count--${typed ? wStatus : 'empty'}`} id={`${ids}-count`}>
          <span className="mono">{typed ? words : 0} 词</span>
          <span> · 目标 {wordRangeZh(task)}</span>
          {typed && countNote && <span className="write-count__note"> · {countNote}</span>}
        </p>
        <p className="muted write-draft" id={`${ids}-draft`}>
          草稿自动保存在这台设备上{savedAt && hasInput ? `（${dateZh(savedAt)} ${timeZh(savedAt)}）` : ''}。
        </p>
      </section>

      {/* ---- 2 the email as it reads (levels 1 and 2; at level 3 the box is the email) ---- */}
      {level !== 3 && (
        <section className="write-section" aria-labelledby={`${ids}-preview`}>
          <h2 className="write-section__title" id={`${ids}-preview`}>
            邮件预览
          </h2>
          <EmailView
            to={email.to}
            subject={subject}
            body={typed ? composed : ''}
            emptyBody={level === 1 ? '填上空以后，完整的邮件会显示在这里。' : '在上面的框里写，完整的邮件会显示在这里。'}
            className="card email-preview"
          />
        </section>
      )}

      <div className="btn-row write-actions">
        <button type="button" className="btn btn--primary" onClick={runCheck}>
          检查格式
        </button>
        {hasInput && (
          <button type="button" className="btn btn--ghost" onClick={startNew}>
            写新的一封
          </button>
        )}
      </div>

      <p className="write-status" role="status" aria-live="polite">
        {checkStatus}
      </p>

      {checked && typed && result.issues.length > 0 && (
        <div className="write-issues" ref={issuesRef} tabIndex={-1} aria-label="检查发现的问题">
          <ul className="write-issues__list">
            {result.issues.map((issue) => (
              <li key={issue.type} className="write-issue">
                <div className="write-issue__head">
                  <strong>{issue.titleZh}</strong>
                  {issue.count > 1 && <span className="mono muted">× {issue.count}</span>}
                </div>
                <p className="write-issue__detail">{issue.detailZh}</p>
                {issue.samples.map((s, i) => (
                  <code key={i} className="write-issue__sample" lang="en">
                    {s}
                  </code>
                ))}
                {fixes[issue.type] && (
                  <button type="button" className="btn btn--sm" onClick={() => applyFix(issue.type)}>
                    改正
                  </button>
                )}
              </li>
            ))}
          </ul>
          <div className="btn-row">
            {fixCount > 1 && (
              <button type="button" className="btn btn--sm" onClick={() => applyFix('all')}>
                全部改正
              </button>
            )}
            {!reviewOpen && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={openReview}>
                先不改，继续自查
              </button>
            )}
          </div>
          <p className="muted write__hint">
            机械检查只看邮件格式、大小写、标点和空格，不看语法和内容。人名、地名的首字母要大写，这一点请你自己看一看。
          </p>
        </div>
      )}

      {/* ---- 3 review ---- */}
      {reviewOpen && (
        <section className="write-section write-review" aria-labelledby={`${ids}-review`}>
          <h2 className="write-section__title" id={`${ids}-review`} tabIndex={-1} ref={reviewRef}>
            对照清单自查
          </h2>
          {(task.checklistZh || []).length > 0 && (
            <ul className="write-checklist">
              {task.checklistZh.map((c, i) => (
                <li key={i}>
                  <label className="write-check">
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

          <h2 className="write-section__title">和范文比一比</h2>
          <EmailView
            to={email.to}
            subject={subject}
            body={typed ? composed : ''}
            className="card write-mine email-mine"
            label={<span className="chip">你写的 · {typed ? words : 0} 词</span>}
          />
          <ul className="write-anchors">
            {SELF_LEVELS.filter((l) => anchors[l.key]).map((l) => (
              <li key={l.key} className={`card write-anchor write-anchor--${l.key}`}>
                <EmailView
                  to={email.to}
                  subject={email.subject}
                  body={anchors[l.key].en}
                  className="email-view--anchor"
                  label={
                    <span className={`chip ${l.key === 'good' ? 'chip--ok' : l.key === 'fail' ? 'chip--accent' : ''}`}>
                      {l.zh} · {countWords(anchors[l.key].en)} 词
                    </span>
                  }
                />
                {anchors[l.key].noteZh && <p className="write-anchor__note">{anchors[l.key].noteZh}</p>}
              </li>
            ))}
          </ul>

          <fieldset className="write-level">
            <legend className="write-level__legend">你的这封更接近哪一封？</legend>
            <div className="write-level__options">
              {SELF_LEVELS.map((l) => (
                <label key={l.key} className={`write-level__option ${selfLevel === l.key ? 'is-on' : ''}`}>
                  <input
                    type="radio"
                    name={`${ids}-level`}
                    value={l.key}
                    checked={selfLevel === l.key}
                    onChange={() => changeLevel(l.key)}
                  />
                  <span>{l.zh}</span>
                </label>
              ))}
            </div>
            <p className="muted write__hint">自评只给你自己看，用来记录进步。对照批注，看看还能改哪一处，改完可以再存一次。</p>
          </fieldset>

          <div className="write-save">
            <div className="btn-row">
              <button
                type="button"
                className={`btn ${isSaved ? '' : 'btn--primary'}`}
                onClick={() => save(false)}
                disabled={!typed || isSaved}
              >
                {isSaved ? (
                  <>
                    <IconCheck width={16} height={16} /> 已在作品集里
                  </>
                ) : editingEntry ? (
                  '更新作品集里的这封'
                ) : (
                  '保存到作品集'
                )}
              </button>
              {editingEntry && !isSaved && typed && (
                <button type="button" className="btn" onClick={() => save(true)}>
                  另存为新的一封
                </button>
              )}
            </div>
            <p className="write-status" role="status" aria-live="polite">
              {saveMsg && (
                <>
                  {saveMsg}
                  <Link to="/portfolio" className="text-link">
                    去作品集看看
                  </Link>
                </>
              )}
            </p>
          </div>

          <ExportForFeedback task={task} text={typed ? composed : ''} subject={subject} />
        </section>
      )}
    </div>
  )
}
