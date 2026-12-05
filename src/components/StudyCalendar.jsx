// 学习日历: the last N weeks of state.log as a GitHub-style heatmap, plus streak and totals.
// Any logged activity counts as a study day (a 5-minute review is enough to keep the streak).
import { useState } from 'react'
import { streak, todayKey } from '../lib/storage'
import './StudyCalendar.css'

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

function formatMinutes(m) {
  if (!m) return '0'
  if (m < 10) return String(Math.round(m * 10) / 10)
  return String(Math.round(m))
}

/** 0 = nothing, 1–4 = share of the daily goal (any activity is at least level 1). */
function levelOf(entry, goal) {
  if (!entry) return 0
  const m = entry.minutes || 0
  if (m >= goal) return 4
  if (m >= goal * 0.6) return 3
  if (m >= goal * 0.25) return 2
  return 1
}

/** Monday-first weekday index (0 = Monday). */
function mondayIndex(date) {
  return (date.getDay() + 6) % 7
}

function buildWeeks(log, now, weeks) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const start = new Date(today)
  start.setDate(start.getDate() - mondayIndex(today) - (weeks - 1) * 7)
  const out = []
  const d = new Date(start)
  for (let w = 0; w < weeks; w += 1) {
    const days = []
    for (let i = 0; i < 7; i += 1) {
      const key = todayKey(d)
      days.push({
        key,
        date: new Date(d),
        entry: log[key] || null,
        future: d > today,
        isToday: key === todayKey(today),
      })
      d.setDate(d.getDate() + 1)
    }
    out.push(days)
  }
  return out
}

/**
 * @param {{ log: object, now?: Date, weeks?: number, goal?: number, compact?: boolean, title?: string }} props
 *   compact hides the totals row and the legend (used on the home page).
 */
export default function StudyCalendar({ log = {}, now: nowProp, weeks = 12, goal = 45, compact = false, title }) {
  const [mountedAt] = useState(() => new Date())
  const now = nowProp || mountedAt
  const grid = buildWeeks(log, now, weeks)
  const days = grid.flat().filter((d) => !d.future)
  const activeDays = days.filter((d) => d.entry).length
  const totalMinutes = Object.values(log).reduce((sum, e) => sum + (e?.minutes || 0), 0)
  const current = streak(log, now)
  const safeGoal = goal > 0 ? goal : 45

  // Month label above the first week column that starts in a new month.
  const months = grid.map((week, i) => {
    const m = week[0].date.getMonth()
    const prev = i > 0 ? grid[i - 1][0].date.getMonth() : null
    return i === 0 || m !== prev ? `${m + 1}月` : ''
  })

  return (
    <div className={`study-cal ${compact ? 'study-cal--compact' : ''}`}>
      {!compact && (
        <dl className="study-cal__stats">
          <div className="study-cal__stat">
            <dt>连续打卡</dt>
            <dd>
              <span className="study-cal__num">{current}</span> 天
            </dd>
          </div>
          <div className="study-cal__stat">
            <dt>累计学习</dt>
            <dd>
              <span className="study-cal__num">{formatMinutes(totalMinutes)}</span> 分钟
            </dd>
          </div>
          <div className="study-cal__stat">
            <dt>最近 {weeks} 周</dt>
            <dd>
              <span className="study-cal__num">{activeDays}</span> 天有学习
            </dd>
          </div>
        </dl>
      )}

      <div className="study-cal__scroll">
        <div className="study-cal__frame" style={{ '--study-cal-weeks': weeks }}>
          <div className="study-cal__months" aria-hidden="true">
            {months.map((label, i) => (
              <span key={i} className="study-cal__month">
                {label}
              </span>
            ))}
          </div>
          <div className="study-cal__weekdays" aria-hidden="true">
            {WEEKDAYS.map((w, i) => (
              <span key={w}>{i % 2 === 0 ? w : ''}</span>
            ))}
          </div>
          <ol className="study-cal__grid" aria-label={title || `最近 ${weeks} 周的学习日历`}>
            {grid.flat().map((d) =>
              d.future ? (
                <li key={d.key} className="study-cal__cell study-cal__cell--future" aria-hidden="true" />
              ) : (
                <li
                  key={d.key}
                  className={`study-cal__cell study-cal__cell--l${levelOf(d.entry, safeGoal)} ${
                    d.isToday ? 'study-cal__cell--today' : ''
                  }`}
                  title={dayLabel(d)}
                >
                  <span className="sr-only">{dayLabel(d)}</span>
                </li>
              ),
            )}
          </ol>
        </div>
      </div>

      {!compact && (
        <div className="study-cal__legend" aria-hidden="true">
          <span>少</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className={`study-cal__cell study-cal__cell--l${l}`} />
          ))}
          <span>多</span>
        </div>
      )}
      {compact && (
        <p className="study-cal__summary muted">
          连续打卡 {current} 天 · 最近 {weeks} 周有 {activeDays} 天在学 · 累计 {formatMinutes(totalMinutes)} 分钟
        </p>
      )}
    </div>
  )
}

function dayLabel(d) {
  const date = `${d.date.getMonth() + 1} 月 ${d.date.getDate()} 日 周${WEEKDAYS[mondayIndex(d.date)]}`
  const prefix = d.isToday ? '今天，' : ''
  if (!d.entry) return `${prefix}${date}：没有学习`
  const m = d.entry.minutes || 0
  return m >= 1 ? `${prefix}${date}：学习 ${formatMinutes(m)} 分钟` : `${prefix}${date}：有学习记录，不到 1 分钟`
}
