// #/write (writing tasks by stage) and #/write/:taskId (write one: step hints → text with live word
// count and autosaved draft → mechanical check → self-check list → three anchor texts + self level →
// 保存到作品集 → 导出求反馈). Content: content/write/tasks.json. Logic: lib/portfolio.js.
// Email tasks (kind "email", levels 1–3) have their own editor: components/write/EmailEditor.jsx.
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ExportForFeedback from '../components/ExportForFeedback'
import { IconBack, IconCheck } from '../components/Icons'
import PageHero from '../components/PageHero'
import EmailEditor from '../components/write/EmailEditor'
import { writeTasks, writeTasksById } from '../content'
import { isStageLessonUnlocked } from '../lib/learning'
import { focusQuietly } from '../lib/motion'
import {
  SELF_LEVELS,
  STAGE_INFO,
  countWords,
  dateZh,
  discardDraft,
  entriesForTask,
  isEmailTask,
  kindZh,
  lockedReasonZh,
  saveDraft,
  saveEntry,
  stageOpen,
  taskUnlocked,
  tasksForStage,
  timeZh,
  wordRangeZh,
  wordStatus,
} from '../lib/portfolio'
import { getState, useStore } from '../lib/storage'
import { checkWriting, countSentences, fixAll, fixIssue } from '../lib/writingCheck'
import './Write.css'

const AUTOSAVE_MS = 800

export default function Write() {
  const { taskId } = useParams()
  if (taskId === undefined) return <WriteList />
  const task = writeTasksById[taskId]
  if (!task) return <TaskNotFound />
  return <WriteTask key={task.id} task={task} />
}

/* ------------------------------------------------------------------ list */

function WriteList() {
  const [progress] = useStore((s) => s.progress)
  const [drafts] = useStore((s) => s.drafts)
  const [portfolio] = useStore((s) => s.portfolio)
  const stages = [...new Set(writeTasks.map((t) => t.stage))].sort((a, b) => a - b)

  return (
    <>
      <PageHero
        eyebrow="WRITING"
        title="Writing"
        titleZh="写作"
        lead="照着提示写一小段英文。网站帮你查大小写和标点，你再对照清单和三篇范文自己改一改。写好的存进作品集，过一段时间回来看，能看到自己的进步。"
      >
        <div className="btn-row write-hero__actions">
          <Link to="/portfolio" className="btn">
            我的作品集{portfolio.length ? `（${portfolio.length} 篇）` : ''}
          </Link>
        </div>
      </PageHero>
      <div className="container write">
        {stages.length === 0 ? (
          <p className="muted">写作任务正在制作，做好后会出现在这里。</p>
        ) : (
          stages.map((stage) => (
            <section className="write-stage" key={stage} aria-labelledby={`write-stage-${stage}`}>
              <h2 className="write-stage__title" id={`write-stage-${stage}`}>
                S{stage} · {STAGE_INFO[stage]?.nameZh}
                <span className="mono muted write-stage__cefr">CEFR {STAGE_INFO[stage]?.cefr}</span>
              </h2>
              {!stageOpen(stage, progress) && (
                <div className="notice write__notice">
                  <p>
                    {stage === 1
                      ? '通过 S0 关卡后，写作任务会跟着 S1 的课一个个打开。'
                      : `通过 S${stage - 1} 关卡后，写作任务会跟着 S${stage} 的课一个个打开。`}
                  </p>
                </div>
              )}
              <ul className="entry-list">
                {tasksForStage(stage).map((t, i) => (
                  <TaskRow
                    key={t.id}
                    task={t}
                    index={i + 1}
                    progress={progress}
                    draft={drafts[t.id]}
                    count={entriesForTask(t.id, portfolio).length}
                    unsavedEdit={hasUnsavedEdit(drafts[t.id], portfolio)}
                  />
                ))}
              </ul>
            </section>
          ))
        )}
        <p className="muted write__privacy">草稿和作品只存在这台设备的浏览器里，网站不会上传。记得在「设置」里定期备份。</p>
      </div>
    </>
  )
}

/** A draft that edits a portfolio entry and differs from it (text, or an email's subject). */
function hasUnsavedEdit(d, portfolio) {
  const e = d?.entryId ? portfolio.find((x) => x.id === d.entryId) : null
  if (!e || !String(d.text || '').trim()) return false
  if (d.text.replace(/\s+$/, '') !== e.text) return true
  return typeof d.subject === 'string' && d.subject !== (e.subject || '')
}

function TaskRow({ task, index, progress, draft, count, unsavedEdit }) {
  const open = taskUnlocked(task, progress)
  const draftWords = draft && !draft.entryId ? countWords(draft.text) : 0
  return (
    <li>
      <Link to={`/write/${task.id}`} className={`entry write-row ${open ? '' : 'is-locked'}`}>
        <span className="entry__index">{String(index).padStart(2, '0')}</span>
        <span className="write-row__text">
          <span className="entry__title">{task.titleZh}</span>
          <span className="entry__meta">
            <span lang="en">{task.titleEn}</span> · {kindZh(task)} · {wordRangeZh(task)}
          </span>
          {!open && <span className="write-row__lock">{lockedReasonZh(task, progress)}</span>}
          {open && (draftWords > 0 || count > 0 || unsavedEdit) && (
            <span className="write-row__state">
              {draftWords > 0 && <span>有草稿 · {draftWords} 词</span>}
              {unsavedEdit && <span>有没保存的修改</span>}
              {count > 0 && <span>作品集里 {count} 篇</span>}
            </span>
          )}
        </span>
        {open && count > 0 && (
          <span className="chip chip--ok write-row__chip">
            <IconCheck width={14} height={14} /> 写过
          </span>
        )}
        {open && count === 0 && <span className="chip chip--accent write-row__chip">可以写</span>}
        {!open && <span className="sr-only">（未打开）</span>}
      </Link>
    </li>
  )
}

function TaskNotFound() {
  return (
    <PageHero eyebrow="写作" title="找不到这个写作任务" lead="链接里的编号可能写错了。可以从写作任务列表里找。">
      <div className="btn-row write-hero__actions">
        <Link to="/write" className="btn btn--primary">
          看全部写作任务
        </Link>
        <Link to="/portfolio" className="btn">
          我的作品集
        </Link>
      </div>
    </PageHero>
  )
}

/* ------------------------------------------------------------------ one task */

function TaskHead({ task }) {
  return (
    <>
      <div className="write-page__top">
        <Link to="/write" className="write-page__back">
          <IconBack width={18} height={18} />
          <span>全部写作任务</span>
        </Link>
      </div>
      <header className="write-page__head">
        <div className="eyebrow">
          S{task.stage} · {kindZh(task)} · {wordRangeZh(task)}
        </div>
        <h1 className="write-page__title">
          {task.titleZh}
          <span className="write-page__title-en" lang="en">
            {task.titleEn}
          </span>
        </h1>
      </header>
    </>
  )
}

function WriteTask({ task }) {
  const [progress] = useStore((s) => s.progress)
  if (!taskUnlocked(task, progress)) {
    const lessonOpen = task.afterLessonId && isStageLessonUnlocked(task.afterLessonId, progress)
    return (
      <div className="container write write-page">
        <TaskHead task={task} />
        <p className="write-page__prompt">{task.promptZh}</p>
        <div className="notice notice--warn write__notice">
          <p>这个写作任务还没打开：{lockedReasonZh(task, progress)}。</p>
        </div>
        <div className="btn-row write-page__locked-actions">
          {lessonOpen && (
            <Link to={`/lesson/${task.afterLessonId}`} className="btn btn--primary">
              去学这一课
            </Link>
          )}
          <Link to="/write" className="btn">
            看其他写作任务
          </Link>
        </div>
      </div>
    )
  }
  if (isEmailTask(task)) return <EmailEditor task={task} head={<TaskHead task={task} />} />
  return <TaskEditor task={task} />
}

function TaskEditor({ task }) {
  const ids = useId()
  const [portfolio] = useStore((s) => s.portfolio)
  // The draft is read once: from here on the textarea is the source of truth and is saved back.
  const [initial] = useState(() => getState().drafts[task.id] || null)
  const [text, setText] = useState(initial?.text || '')
  const [entryId, setEntryId] = useState(initial?.entryId || null)
  const [selfLevel, setSelfLevel] = useState(initial?.selfLevel || null)
  const [savedAt, setSavedAt] = useState(initial?.updatedAt || null)
  const [checked, setChecked] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(Boolean(initial?.entryId && initial?.text))
  const [ticks, setTicks] = useState({})
  const [saveMsg, setSaveMsg] = useState(null)

  const areaRef = useRef(null)
  const reviewRef = useRef(null)
  const pending = useRef(null)
  const timer = useRef(null)

  const editingEntry = entryId ? portfolio.find((e) => e.id === entryId) || null : null
  const doneCount = entriesForTask(task.id, portfolio).length

  /* ---- autosave (debounced; flushed when leaving the page or hiding the tab) ---- */

  // Only refs and the (fixed) task id: the same function for the whole visit.
  const flush = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = null
    const p = pending.current
    if (!p) return
    pending.current = null
    saveDraft(task.id, p)
    setSavedAt(new Date().toISOString())
  }, [task.id])

  function schedule(next) {
    pending.current = next
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, AUTOSAVE_MS)
  }

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibility)
      flush()
    }
  }, [flush])

  function changeText(next) {
    setText(next)
    setSaveMsg(null)
    schedule({ text: next, entryId: editingEntry ? entryId : null, selfLevel })
  }

  function changeLevel(level) {
    setSelfLevel(level)
    setSaveMsg(null)
    schedule({ text, entryId: editingEntry ? entryId : null, selfLevel: level })
  }

  /* ---- writing helpers ---- */

  const result = checkWriting(text)
  const words = countWords(text)
  const sentences = countSentences(text)
  const wStatus = wordStatus(words, task)
  const autoFixable = result.issues.filter((i) => i.fixable).length

  function insertStarter(tpl) {
    const el = areaRef.current
    const start = el ? el.selectionStart : text.length
    const end = el ? el.selectionEnd : text.length
    const before = text.slice(0, start)
    const after = text.slice(end)
    const sep = before && !/\s$/.test(before) ? ' ' : ''
    changeText(`${before}${sep}${tpl}${after}`)
    // Select the first blank so the learner can type straight over it.
    const blankAt = tpl.indexOf('___')
    const caretFrom = before.length + sep.length + (blankAt >= 0 ? blankAt : tpl.length)
    const caretTo = blankAt >= 0 ? caretFrom + 3 : caretFrom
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

  function openReview() {
    setReviewOpen(true)
    setTimeout(() => focusQuietly(reviewRef.current), 0)
  }

  function runCheck() {
    setChecked(true)
    if (result.ok) openReview()
  }

  function applyFix(type) {
    const next = type === 'all' ? fixAll(text) : fixIssue(text, type)
    changeText(next)
    if (checkWriting(next).ok) openReview()
    else setTimeout(() => focusQuietly(areaRef.current), 0)
  }

  /* ---- portfolio ---- */

  const trimmed = text.replace(/\s+$/, '')
  const isSaved = Boolean(editingEntry && editingEntry.text === trimmed && (editingEntry.selfLevel || null) === selfLevel)

  function save(asNew = false) {
    if (!text.trim()) return
    clearTimeout(timer.current)
    pending.current = null
    const id = saveEntry({ taskId: task.id, text, selfLevel, entryId: asNew || !editingEntry ? null : entryId })
    const updated = Boolean(editingEntry) && !asNew
    setEntryId(id)
    setSavedAt(new Date().toISOString())
    setSaveMsg(updated ? '已更新作品集里的这一篇。' : '已保存到作品集。')
  }

  function startNew() {
    if (text.trim() && !isSaved) {
      const ok = window.confirm('现在的内容还没有保存到作品集，清空以后找不回来。确定开始写新的一篇吗？')
      if (!ok) return
    }
    clearTimeout(timer.current)
    pending.current = null
    discardDraft(task.id)
    setText('')
    setEntryId(null)
    setSelfLevel(null)
    setSavedAt(null)
    setChecked(false)
    setReviewOpen(false)
    setTicks({})
    setSaveMsg(null)
    setTimeout(() => focusQuietly(areaRef.current), 0)
  }

  /* ---- status lines ---- */

  let checkStatus = ''
  if (checked) {
    if (result.empty) checkStatus = '先写几句英文，再检查。'
    else if (result.ok) {
      checkStatus = `格式检查通过。你写了 ${words} 词、${sentences} 句。`
      if (wStatus === 'short') checkStatus += `比目标少 ${task.minWords - words} 词，可以再写一两句。`
      if (wStatus === 'long') checkStatus += `比目标多 ${words - task.maxWords} 词，可以删掉一句。`
    } else checkStatus = `发现 ${result.issues.length} 类格式问题。${autoFixable ? '点「改正」可以一键修好。' : ''}`
  }

  let countNote = ''
  if (wStatus === 'short') countNote = `还差 ${task.minWords - words} 词`
  else if (wStatus === 'long') countNote = `多了 ${words - task.maxWords} 词，可以删掉一句`
  else if (wStatus === 'ok') countNote = '字数合适'

  const sentenceGoal =
    task.minSentences || task.maxSentences
      ? ` · ${sentences} 句（目标 ${task.minSentences || 1}–${task.maxSentences || '…'} 句）`
      : ''

  const anchors = task.anchors || {}

  return (
    <div className="container write write-page">
      <TaskHead task={task} />
      <p className="write-page__prompt">{task.promptZh}</p>

      {editingEntry && (
        <div className="notice write__notice">
          <p>
            你正在修改作品集里 {dateZh(editingEntry.createdAt)} 写的这一篇。保存会更新它；想保留原来的版本，就点「另存为新的一篇」。
          </p>
        </div>
      )}
      {!editingEntry && doneCount > 0 && (
        <p className="muted write-page__done">
          这个任务你已经写过 {doneCount} 篇，<Link to="/portfolio" className="text-link">在作品集里回看</Link>。可以隔一段时间再写一次，比比看。
        </p>
      )}

      {/* ---- 1 steps ---- */}
      <section className="write-section" aria-labelledby={`${ids}-steps`}>
        <h2 className="write-section__title" id={`${ids}-steps`}>
          照着这几步写
        </h2>
        <ol className="write-steps">
          {(task.steps || []).map((step, i) => (
            <li key={i} className="write-step">
              <div className="write-step__head">
                <span className="write-step__no mono">{i + 1}</span>
                <strong className="write-step__label">{step.labelZh}</strong>
                {i < task.steps.length - 1 && (
                  <span className="write-step__arrow" aria-hidden="true">
                    →
                  </span>
                )}
              </div>
              {step.hintZh && <p className="write-step__hint">{step.hintZh}</p>}
              {(step.starters || []).length > 0 && (
                <div className="write-step__chips">
                  {step.starters.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="write-chip"
                      lang="en"
                      onClick={() => insertStarter(s)}
                      aria-label={`插入句型 ${s.replace(/_{2,}/g, '空格')}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
        <p className="muted write__hint">点一个句型放进输入框，把 ___ 换成你自己的内容。也可以完全自己写。</p>
      </section>

      {/* ---- 2 text ---- */}
      <section className="write-section" aria-labelledby={`${ids}-label`}>
        <h2 className="write-section__title">
          <label id={`${ids}-label`} htmlFor={`${ids}-text`}>
            你的英文
          </label>
        </h2>
        <textarea
          id={`${ids}-text`}
          ref={areaRef}
          className="write-area"
          lang="en"
          rows={9}
          value={text}
          onChange={(e) => changeText(e.target.value)}
          aria-describedby={`${ids}-count ${ids}-draft`}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={(task.steps?.[0]?.starters?.[0] || '').replace(/_{2,}/g, '…')}
        />
        <p className={`write-count write-count--${wStatus}`} id={`${ids}-count`}>
          <span className="mono">{words} 词</span>
          <span> · 目标 {wordRangeZh(task)}</span>
          {sentenceGoal && <span>{sentenceGoal}</span>}
          {countNote && <span className="write-count__note"> · {countNote}</span>}
        </p>
        <p className="muted write-draft" id={`${ids}-draft`}>
          草稿自动保存在这台设备上{savedAt && text.trim() ? `（${dateZh(savedAt)} ${timeZh(savedAt)}）` : ''}。
        </p>

        <div className="btn-row write-actions">
          <button type="button" className="btn btn--primary" onClick={runCheck}>
            检查格式
          </button>
          {text.trim() && (
            <button type="button" className="btn btn--ghost" onClick={startNew}>
              写新的一篇
            </button>
          )}
        </div>

        <p className="write-status" role="status" aria-live="polite">
          {checkStatus}
        </p>

        {checked && result.issues.length > 0 && (
          <div className="write-issues">
            <ul className="write-issues__list">
              {result.issues.map((issue) => (
                <li key={issue.type} className="write-issue">
                  <div className="write-issue__head">
                    <strong>{issue.titleZh}</strong>
                    <span className="mono muted">× {issue.count}</span>
                  </div>
                  <p className="write-issue__detail">{issue.detailZh}</p>
                  {issue.samples.map((s, i) => (
                    <code key={i} className="write-issue__sample" lang="en">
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
            <p className="muted write__hint">
              机械检查只看大小写、标点和空格。人名、地名的首字母要大写，这一点请你自己看一看。
            </p>
          </div>
        )}
      </section>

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
          <div className="card write-mine">
            <span className="chip">你写的 · {words} 词</span>
            <p lang="en" className="write-mine__text">
              {text.trim() || '（还没有写）'}
            </p>
          </div>
          <ul className="write-anchors">
            {SELF_LEVELS.filter((l) => anchors[l.key]).map((l) => (
              <li key={l.key} className={`card write-anchor write-anchor--${l.key}`}>
                <span className={`chip ${l.key === 'good' ? 'chip--ok' : l.key === 'fail' ? 'chip--accent' : ''}`}>
                  {l.zh} · {countWords(anchors[l.key].en)} 词
                </span>
                <p lang="en" className="write-anchor__en">
                  {anchors[l.key].en}
                </p>
                {anchors[l.key].noteZh && <p className="write-anchor__note">{anchors[l.key].noteZh}</p>}
              </li>
            ))}
          </ul>

          <fieldset className="write-level">
            <legend className="write-level__legend">你的这篇更接近哪一篇？</legend>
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
                disabled={!text.trim() || isSaved}
              >
                {isSaved ? (
                  <>
                    <IconCheck width={16} height={16} /> 已在作品集里
                  </>
                ) : editingEntry ? (
                  '更新作品集里的这篇'
                ) : (
                  '保存到作品集'
                )}
              </button>
              {editingEntry && !isSaved && text.trim() && (
                <button type="button" className="btn" onClick={() => save(true)}>
                  另存为新的一篇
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

          <ExportForFeedback task={task} text={text} />
        </section>
      )}
    </div>
  )
}
