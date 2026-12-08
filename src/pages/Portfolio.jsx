// #/portfolio — 我的作品集: everything saved from #/write, newest first, grouped by month.
// Each entry: open the full text, ask for feedback, edit (opens the task with that text), delete.
// An email (from an email task) shows its To and Subject and opens as an email.
// All of it can be exported as one .txt file. Logic: lib/portfolio.js.
import { useId, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ExportForFeedback from '../components/ExportForFeedback'
import PageHero from '../components/PageHero'
import EmailView from '../components/write/EmailView'
import { writeTasksById } from '../content'
import { focusQuietly } from '../lib/motion'
import {
  KIND_ZH,
  SELF_LEVEL_ZH,
  dateZh,
  deleteEntry,
  editWouldReplaceDraft,
  emailHeader,
  groupByMonth,
  isEmailEntry,
  kindZh,
  portfolioFileName,
  portfolioToText,
  saveTextFile,
  startEditing,
} from '../lib/portfolio'
import { useStore } from '../lib/storage'
import './Portfolio.css'

const PREVIEW_CHARS = 140

function preview(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim()
  return t.length > PREVIEW_CHARS ? `${t.slice(0, PREVIEW_CHARS).replace(/\s+\S*$/, '')} …` : t
}

export default function Portfolio() {
  const [portfolio] = useStore((s) => s.portfolio)
  const [exportMsg, setExportMsg] = useState('')
  const [removedMsg, setRemovedMsg] = useState('')
  const statusRef = useRef(null)
  const groups = groupByMonth(portfolio)
  const totalWords = portfolio.reduce((n, e) => n + (Number(e.words) || 0), 0)

  async function exportAll() {
    try {
      const how = await saveTextFile(portfolioToText(portfolio), portfolioFileName())
      if (how === 'shared') setExportMsg('文件已交给分享面板，记得存到「文件」或发给自己。')
      else if (how === 'downloaded') setExportMsg('已下载一个 .txt 文件，里面是你所有的作品。')
      else setExportMsg('')
    } catch {
      setExportMsg('导出没有成功。可以换个浏览器再试，或者在设置里做一次完整备份。')
    }
  }

  function onDeleted(entry) {
    deleteEntry(entry.id)
    setRemovedMsg(`已删除 ${dateZh(entry.createdAt)} 的《${entry.title || '作品'}》。`)
    setTimeout(() => focusQuietly(statusRef.current), 0)
  }

  return (
    <>
      <PageHero
        eyebrow="PORTFOLIO"
        title="Portfolio"
        titleZh="我的作品集"
        lead="你写过并保存的每一篇都在这里，最新的在前面。过一段时间回来看看，比一比以前写的，能看到自己的进步。"
      >
        <div className="btn-row portfolio-hero__actions">
          <Link to="/write" className="btn btn--primary">
            去写作
          </Link>
          {portfolio.length > 0 && (
            <button type="button" className="btn" onClick={exportAll}>
              导出全部（.txt）
            </button>
          )}
        </div>
        <p className="portfolio__status" role="status" aria-live="polite">
          {exportMsg}
        </p>
      </PageHero>

      <div className="container portfolio">
        <p className="portfolio__removed" role="status" aria-live="polite" tabIndex={-1} ref={statusRef}>
          {removedMsg}
        </p>

        {portfolio.length === 0 ? (
          <div className="card portfolio-empty">
            <h2 className="portfolio-empty__title">还没有作品</h2>
            <p>在「写作」里写完一篇，点「保存到作品集」，它就会出现在这里。</p>
            <Link to="/write" className="btn btn--primary">
              看看写作任务
            </Link>
          </div>
        ) : (
          <>
            <p className="mono muted portfolio__summary">
              共 {portfolio.length} 篇 · {totalWords} 词
            </p>
            {groups.map((g) => (
              <section key={g.key} className="portfolio-month" aria-labelledby={`portfolio-month-${g.key}`}>
                <h2 className="portfolio-month__title" id={`portfolio-month-${g.key}`}>
                  {g.labelZh}
                  <span className="mono muted portfolio-month__count">{g.entries.length} 篇</span>
                </h2>
                <ul className="portfolio-list">
                  {g.entries.map((e) => (
                    <li key={e.id}>
                      <PortfolioEntry entry={e} onDeleted={onDeleted} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}

        <p className="muted portfolio__privacy">
          作品只存在这台设备的浏览器里，网站不会上传。换手机或清理浏览器之前，先在「设置」里备份，或者用上面的「导出全部」存一份。
        </p>
      </div>
    </>
  )
}

function PortfolioEntry({ entry, onDeleted }) {
  const ids = useId()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const confirmRef = useRef(null)
  const deleteRef = useRef(null)
  const task = writeTasksById[entry.taskId] || null
  const level = entry.selfLevel ? SELF_LEVEL_ZH[entry.selfLevel] : null
  const edited = entry.updatedAt && entry.createdAt && entry.updatedAt.slice(0, 10) !== entry.createdAt.slice(0, 10)
  const isEmail = isEmailEntry(entry, task)
  const head = isEmail ? emailHeader(entry, task) : null
  // 导出求反馈 for an email whose task is gone still builds an email prompt.
  const feedbackTask = task || (isEmail ? { kind: 'email', stage: 3, titleZh: entry.title || '邮件', titleEn: 'Email', email: { to: head.to } } : null)

  function edit() {
    if (!task) return
    if (editWouldReplaceDraft(entry)) {
      const ok = window.confirm('这个任务还有一份没保存到作品集的草稿。打开这篇来修改，会替换那份草稿。继续吗？')
      if (!ok) return
    }
    startEditing(entry)
    navigate(`/write/${task.id}`)
  }

  function askDelete() {
    setConfirming(true)
    setTimeout(() => focusQuietly(confirmRef.current), 0)
  }

  function cancelDelete() {
    setConfirming(false)
    setTimeout(() => focusQuietly(deleteRef.current), 0)
  }

  return (
    <article className="card portfolio-entry" aria-labelledby={`${ids}-title`}>
      <div className="portfolio-entry__top">
        <h3 className="portfolio-entry__title" id={`${ids}-title`}>
          {task?.titleZh || entry.title || '作品'}
          {task && (
            <span className="portfolio-entry__title-en" lang="en">
              {task.titleEn}
            </span>
          )}
        </h3>
        {level && (
          <span className={`chip ${entry.selfLevel === 'good' ? 'chip--ok' : entry.selfLevel === 'fail' ? 'chip--accent' : ''}`}>
            自评 · {level}
          </span>
        )}
      </div>
      <p className="portfolio-entry__meta">
        <span>{dateZh(entry.createdAt)}</span>
        {task ? <span>{kindZh(task)}</span> : isEmail && <span>{KIND_ZH.email}</span>}
        <span>{entry.words ?? 0} 词</span>
        {edited && <span>{dateZh(entry.updatedAt)} 改过</span>}
      </p>

      {isEmail && !open && (
        <p className="portfolio-entry__email">
          {head.to && (
            <span>
              收件人 <span lang="en">{head.to}</span>
            </span>
          )}
          <span>
            主题 {head.subject ? <span lang="en">{head.subject}</span> : '（没有主题）'}
          </span>
        </p>
      )}
      {open && isEmail ? (
        <EmailView
          id={`${ids}-text`}
          to={head.to}
          subject={head.subject}
          body={entry.text}
          className="portfolio-entry__mail"
        />
      ) : open ? (
        <p className="portfolio-entry__text" lang="en" id={`${ids}-text`}>
          {entry.text}
        </p>
      ) : (
        <p className="portfolio-entry__preview" lang="en">
          {preview(entry.text)}
        </p>
      )}

      <div className="btn-row portfolio-entry__actions">
        <button
          type="button"
          className="btn btn--sm"
          aria-expanded={open}
          aria-controls={open ? `${ids}-text` : undefined}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? '收起' : '展开全文'}
        </button>
        {task ? (
          <button type="button" className="btn btn--sm" onClick={edit}>
            修改
          </button>
        ) : (
          <span className="muted portfolio-entry__gone">这个写作任务已经下线，不能再修改。</span>
        )}
        {!confirming && (
          <button type="button" className="btn btn--ghost btn--sm portfolio-entry__delete" onClick={askDelete} ref={deleteRef}>
            删除
          </button>
        )}
      </div>

      {confirming && (
        <div className="portfolio-entry__confirm" role="group" aria-labelledby={`${ids}-confirm`}>
          <p id={`${ids}-confirm`} tabIndex={-1} ref={confirmRef}>
            确定删除这一篇吗？删除后不能恢复。
          </p>
          <div className="btn-row">
            <button type="button" className="btn btn--sm portfolio-entry__really" onClick={() => onDeleted(entry)}>
              删除
            </button>
            <button type="button" className="btn btn--sm btn--ghost" onClick={cancelDelete}>
              取消
            </button>
          </div>
        </div>
      )}

      {open && (
        <ExportForFeedback
          task={feedbackTask}
          text={entry.text}
          stage={feedbackTask?.stage}
          subject={isEmail ? head.subject : undefined}
          compact
        />
      )}
    </article>
  )
}
