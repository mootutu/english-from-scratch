import { useId, useRef, useState } from 'react'
import { buildFeedbackPrompt, isEmailTask } from '../lib/portfolio'
import { focusQuietly } from '../lib/motion'
import './ExportForFeedback.css'

/** Copy with the Clipboard API, falling back to a hidden textarea + execCommand. */
async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext !== false) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to the old way */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.top = '0'
    ta.style.left = '-9999px'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    ta.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}

const canShare = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function'

/**
 * 导出求反馈 (docs/ROADMAP.md, 组件): a ready-made Chinese + English prompt (learner level, task,
 * focus points, how to correct) followed by the learner's text, to copy or share with a teacher,
 * a language partner or any AI chat tool. The site itself sends nothing anywhere.
 * An email task (kind "email") gets an email prompt (format, tone, the email with To / Subject).
 * Props: task (a write task, or any object with titleZh/titleEn/promptZh/feedbackFocusZh/stage),
 *  text, stage (defaults to task.stage), subject (an email's subject line; defaults to the task's),
 *  compact (smaller heading, for lists)
 */
export default function ExportForFeedback({ task, text, stage, subject, compact = false }) {
  const ids = useId()
  // { msg, prompt }: a message is shown only while it still describes the current prompt.
  const [result, setResult] = useState(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const previewRef = useRef(null)
  const hasText = Boolean(String(text || '').trim())
  const email = isEmailTask(task)
  const what = email ? '邮件' : '作文'
  const prompt = hasText ? buildFeedbackPrompt({ task, text, stage, subject }) : ''
  const shareable = canShare()
  const status = result && result.prompt === prompt ? result.msg : ''
  const setStatus = (msg) => setResult({ msg, prompt })

  function selectPreview() {
    setPreviewOpen(true)
    setTimeout(() => {
      const el = previewRef.current
      if (!el) return
      focusQuietly(el)
      try {
        el.select()
        el.setSelectionRange(0, el.value.length)
      } catch {
        /* ignore */
      }
    }, 0)
  }

  async function onCopy() {
    if (!hasText) return
    const ok = await copyText(prompt)
    if (ok) {
      setStatus('已复制。打开 AI 聊天工具或聊天软件，粘贴后发送就行。')
    } else {
      setStatus('这个浏览器不让网站直接复制。下面的文字已经选中，长按或按 Ctrl+C 复制。')
      selectPreview()
    }
  }

  async function onShare() {
    if (!hasText) return
    try {
      await navigator.share({ title: 'English from Scratch · 求反馈', text: prompt })
      setStatus('已交给分享面板。选择要发给的人或应用就行。')
    } catch (e) {
      if (e?.name === 'AbortError') return
      setStatus('分享没有成功，可以改用「复制」。')
    }
  }

  const Heading = compact ? 'h4' : 'h3'

  return (
    <section className={`feedback-export ${compact ? 'feedback-export--compact' : ''}`} aria-labelledby={`${ids}-title`}>
      <Heading className="feedback-export__title" id={`${ids}-title`}>
        导出求反馈
      </Heading>
      <p className="feedback-export__lead">
        {`复制一段现成的中英文提示词，连同你的${what}一起，粘贴到任意 AI 聊天工具，或者发给老师、语伴。提示词里写了你的水平和这次要重点看的地方${
          email ? '（还有邮件的格式和语气）' : ''
        }，请对方温和地改，并用简单的中文解释。`}
      </p>
      <p className="feedback-export__privacy">
        网站不会上传你的{what}。复制和分享都在你的设备上完成，发给谁由你决定。
      </p>

      <div className="btn-row feedback-export__actions">
        <button type="button" className="btn btn--primary btn--sm" onClick={onCopy} disabled={!hasText}>
          复制
        </button>
        {shareable && (
          <button type="button" className="btn btn--sm" onClick={onShare} disabled={!hasText}>
            分享
          </button>
        )}
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          aria-expanded={previewOpen}
          aria-controls={previewOpen ? `${ids}-preview` : undefined}
          onClick={() => setPreviewOpen((v) => !v)}
          disabled={!hasText}
        >
          {previewOpen ? '收起提示词' : '看看提示词'}
        </button>
      </div>
      {!hasText && <p className="muted feedback-export__empty">先写一点英文，才能导出。</p>}

      <p className="feedback-export__status" role="status" aria-live="polite">
        {status}
      </p>

      {previewOpen && hasText && (
        <div className="feedback-export__preview">
          <label className="sr-only" htmlFor={`${ids}-preview`}>
            提示词和{what}
          </label>
          <textarea
            id={`${ids}-preview`}
            ref={previewRef}
            className="feedback-export__text"
            readOnly
            value={prompt}
            rows={10}
            spellCheck={false}
          />
        </div>
      )}
    </section>
  )
}
