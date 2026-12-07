import { forwardRef, useId, useState } from 'react'
import {
  EXTERNAL_KINDS,
  EXTERNAL_KIND_ZH,
  MAX_EXTERNAL_MINUTES,
  cleanMinutes,
  externalThisWeek,
  externalToday,
  formatMinutes,
  logExternal,
  undoExternal,
} from '../lib/externalLog'
import { useStore } from '../lib/storage'
import './ExternalLog.css'

const QUICK_MINUTES = [5, 10, 15, 20]
const KIND_HINT = { listen: '音频、视频、播客', read: '读物、新闻、绘本', speak: '语伴、老师、语音聊天' }

/**
 * 记录站外分钟 (docs/ROADMAP.md, ExternalLog): pick 听 / 读 / 说, tap a minute button.
 * The minutes go into today's log, so they count toward the daily goal and total hours.
 *
 * Props (all optional):
 * - title: heading text; headingLevel: 2 (default) or 3
 * - defaultKind: 'listen' | 'read' | 'speak'
 * - links: resources from content/links.json; when given, a 「用的资源」 picker is shown
 * - linkId / onLinkIdChange: control the picked resource from outside (e.g. a card's 记录时间 button)
 * - showWeek: also show this week's outside minutes (default true)
 * The forwarded ref goes on the heading, so a page can focus it after scrolling here.
 */
const ExternalLog = forwardRef(function ExternalLog(
  {
    title = '记录站外分钟',
    headingLevel = 2,
    defaultKind = 'listen',
    links = null,
    linkId: linkIdProp,
    onLinkIdChange,
    showWeek = true,
    className = '',
  },
  headingRef,
) {
  const [log] = useStore((s) => s.log)
  const [kind, setKind] = useState(EXTERNAL_KINDS.includes(defaultKind) ? defaultKind : 'listen')
  const [ownLinkId, setOwnLinkId] = useState('')
  const [customOpen, setCustomOpen] = useState(false)
  const [customValue, setCustomValue] = useState('')
  const [customError, setCustomError] = useState('')
  const [last, setLast] = useState(null) // { entry, undone }
  const uid = useId()

  const controlled = linkIdProp !== undefined
  const linkId = controlled ? linkIdProp || '' : ownLinkId
  const linkById = Object.fromEntries((links || []).map((l) => [l.id, l]))
  const pickedLink = linkById[linkId] || null

  const today = externalToday(log)
  const week = showWeek ? externalThisWeek(log) : null
  const Heading = headingLevel === 3 ? 'h3' : 'h2'

  // A newly picked pure listening or reading resource suggests the kind; 'both' keeps the choice.
  // (Adjusting state during render, so a pick made outside, e.g. a card's 记录时间, does it too.)
  const [prevLinkId, setPrevLinkId] = useState(linkId)
  if (linkId !== prevLinkId) {
    setPrevLinkId(linkId)
    const l = linkById[linkId]
    if (l && (l.kind === 'listen' || l.kind === 'read')) setKind(l.kind)
  }

  function pickLink(id) {
    if (controlled) onLinkIdChange?.(id)
    else setOwnLinkId(id)
  }

  function add(minutes) {
    const entry = logExternal({ minutes, kind, linkId: pickedLink ? pickedLink.id : null })
    if (entry) setLast({ entry, undone: false })
    return entry
  }

  function submitCustom(e) {
    e.preventDefault()
    const m = cleanMinutes(customValue)
    if (!m) {
      setCustomError(`请填 1 到 ${MAX_EXTERNAL_MINUTES} 之间的整数。时间更长的话，可以分几次记。`)
      return
    }
    setCustomError('')
    if (add(m)) {
      setCustomValue('')
      setCustomOpen(false)
    }
  }

  function undo() {
    if (!last || last.undone) return
    undoExternal(last.entry)
    setLast({ ...last, undone: true })
  }

  const lastLink = last?.entry.linkId ? linkById[last.entry.linkId] : null
  const lastText = last
    ? `${EXTERNAL_KIND_ZH[last.entry.kind]} ${last.entry.minutes} 分钟${lastLink ? `（${lastLink.titleEn}）` : ''}`
    : ''

  return (
    <section className={`extlog card${className ? ` ${className}` : ''}`} aria-labelledby={`${uid}-title`}>
      <div className="extlog__head">
        <Heading id={`${uid}-title`} className="extlog__title" ref={headingRef} tabIndex={-1}>
          {title}
        </Heading>
        <p className="extlog__today">
          今天站外 <strong className="extlog__num">{formatMinutes(today.total)}</strong>
        </p>
      </div>
      <p className="extlog__hint">
        在别的网站或 App 上听、读、说英语的时间，记在这里。它会算进今天的学习时长和总学时。
      </p>

      <div className="extlog__row" role="group" aria-labelledby={`${uid}-kind`}>
        <span id={`${uid}-kind`} className="extlog__label">
          做的是
        </span>
        <div className="extlog__kinds">
          {EXTERNAL_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              className="extlog__kind"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
            >
              <span className="extlog__kind-zh">{EXTERNAL_KIND_ZH[k]}</span>
              <span className="extlog__kind-hint">{KIND_HINT[k]}</span>
            </button>
          ))}
        </div>
      </div>

      {links && links.length > 0 && (
        <div className="extlog__row">
          <label className="extlog__label" htmlFor={`${uid}-link`}>
            用的资源
          </label>
          <select
            id={`${uid}-link`}
            className="extlog__select"
            value={linkId}
            onChange={(e) => pickLink(e.target.value)}
          >
            <option value="">不选也可以</option>
            {links.map((l) => (
              <option key={l.id} value={l.id}>
                {l.titleEn} · {l.titleZh}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="extlog__row" role="group" aria-labelledby={`${uid}-min`}>
        <span id={`${uid}-min`} className="extlog__label">
          加几分钟
        </span>
        <div className="extlog__minutes">
          {QUICK_MINUTES.map((m) => (
            <button
              key={m}
              type="button"
              className="btn btn--sm extlog__min"
              aria-label={`记下${EXTERNAL_KIND_ZH[kind]} ${m} 分钟`}
              onClick={() => add(m)}
            >
              +{m}
              <span className="extlog__min-unit" aria-hidden="true">
                分钟
              </span>
            </button>
          ))}
          <button
            type="button"
            className="btn btn--sm btn--ghost extlog__min extlog__min--custom"
            aria-expanded={customOpen}
            aria-controls={`${uid}-custom`}
            onClick={() => {
              setCustomOpen((o) => !o)
              setCustomError('')
            }}
          >
            自定义
          </button>
        </div>
      </div>

      {customOpen && (
        <form id={`${uid}-custom`} className="extlog__custom" onSubmit={submitCustom} noValidate>
          <label htmlFor={`${uid}-custom-input`} className="extlog__label">
            {EXTERNAL_KIND_ZH[kind]}了多少分钟
          </label>
          <div className="extlog__custom-row">
            <input
              id={`${uid}-custom-input`}
              className="extlog__input"
              type="number"
              inputMode="numeric"
              min="1"
              max={MAX_EXTERNAL_MINUTES}
              step="1"
              value={customValue}
              onChange={(e) => setCustomValue(e.target.value)}
              aria-invalid={customError ? true : undefined}
              aria-describedby={customError ? `${uid}-custom-error` : undefined}
              // The field only appears after 自定义 is pressed, so moving focus there is expected.
              autoFocus
            />
            <span className="extlog__input-unit" aria-hidden="true">
              分钟
            </span>
            <button type="submit" className="btn btn--sm btn--primary">
              记下
            </button>
          </div>
          {customError && (
            <p id={`${uid}-custom-error`} className="extlog__error">
              {customError}
            </p>
          )}
        </form>
      )}

      <div className="extlog__status" role="status" aria-live="polite">
        {last && !last.undone && (
          <p className="extlog__done">
            已记下：{lastText}。今天站外一共 {formatMinutes(today.total)}。
          </p>
        )}
        {last && last.undone && <p className="extlog__done extlog__done--undone">已撤销：{lastText}。</p>}
      </div>
      {last && !last.undone && (
        <button type="button" className="btn btn--sm btn--ghost extlog__undo" onClick={undo}>
          记错了，撤销这次
        </button>
      )}

      {(today.total > 0 || (week && week.total > 0)) && (
        <dl className="extlog__totals">
          {today.total > 0 && (
            <div>
              <dt>今天</dt>
              <dd>
                {EXTERNAL_KINDS.filter((k) => today[k] > 0)
                  .map((k) => `${EXTERNAL_KIND_ZH[k]} ${formatMinutes(today[k])}`)
                  .join(' · ')}
              </dd>
            </div>
          )}
          {week && week.total > 0 && (
            <div>
              <dt>本周</dt>
              <dd>{formatMinutes(week.total)}</dd>
            </div>
          )}
        </dl>
      )}
    </section>
  )
})

export default ExternalLog
