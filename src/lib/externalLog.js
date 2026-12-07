// Minutes spent learning outside the site (docs/ROADMAP.md, ExternalLog / 站外输入).
// Stored in the daily activity log next to on-site time:
//   log['YYYY-MM-DD'].minutes          — all minutes, so they count toward the daily goal and total hours
//   log['YYYY-MM-DD'].external[kind]   — the outside part of those minutes, kind = listen | read | speak
//   log['YYYY-MM-DD'].externalLinks?   — { [linkId]: minutes } when the learner said which #/links resource
import { getState, todayKey, update } from './storage'

export const EXTERNAL_KINDS = ['listen', 'read', 'speak']
export const EXTERNAL_KIND_ZH = { listen: '听', read: '读', speak: '说' }
/** Largest single entry; longer sessions can be logged in parts. */
export const MAX_EXTERNAL_MINUTES = 240

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

function num(v) {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0
}

/** A valid whole number of minutes (1..MAX_EXTERNAL_MINUTES), or null. */
export function cleanMinutes(value) {
  const n = typeof value === 'string' ? Number(value.trim()) : value
  if (typeof n !== 'number' || !Number.isFinite(n)) return null
  const m = Math.round(n)
  return m >= 1 && m <= MAX_EXTERNAL_MINUTES ? m : null
}

/**
 * Add outside minutes to today's log. Returns the entry that was added
 * ({ day, kind, minutes, linkId }) so it can be shown and undone, or null when the input is invalid.
 */
export function logExternal({ minutes, kind, linkId = null } = {}, now = new Date()) {
  const m = cleanMinutes(minutes)
  if (!m || !EXTERNAL_KINDS.includes(kind)) return null
  const id = typeof linkId === 'string' && linkId ? linkId : null
  const day = todayKey(now)
  update((s) => {
    const rec = isPlainObject(s.log[day]) ? s.log[day] : { minutes: 0, reviews: 0, newItems: 0 }
    rec.minutes = num(rec.minutes) + m
    const ext = isPlainObject(rec.external) ? rec.external : {}
    ext[kind] = num(ext[kind]) + m
    rec.external = ext
    if (id) {
      const links = isPlainObject(rec.externalLinks) ? rec.externalLinks : {}
      links[id] = num(links[id]) + m
      rec.externalLinks = links
    }
    s.log[day] = rec
  })
  return { day, kind, minutes: m, linkId: id }
}

/** Take back an entry returned by logExternal (a mistap). Never goes below zero. */
export function undoExternal(entry) {
  if (!entry || !EXTERNAL_KINDS.includes(entry.kind) || !cleanMinutes(entry.minutes)) return
  update((s) => {
    const rec = s.log[entry.day]
    if (!isPlainObject(rec) || !isPlainObject(rec.external)) return
    const m = Math.min(entry.minutes, num(rec.external[entry.kind]))
    if (!m) return
    rec.external[entry.kind] = num(rec.external[entry.kind]) - m
    rec.minutes = Math.max(0, num(rec.minutes) - m)
    if (entry.linkId && isPlainObject(rec.externalLinks)) {
      const left = num(rec.externalLinks[entry.linkId]) - m
      if (left > 0) rec.externalLinks[entry.linkId] = left
      else delete rec.externalLinks[entry.linkId]
    }
  })
}

/** { listen, read, speak, total } outside minutes of one day's log record. */
export function externalOfDay(rec) {
  const ext = isPlainObject(rec) && isPlainObject(rec.external) ? rec.external : {}
  const out = { listen: 0, read: 0, speak: 0, total: 0 }
  for (const k of EXTERNAL_KINDS) {
    out[k] = num(ext[k])
    out.total += out[k]
  }
  return out
}

function sumDays(log, keys) {
  const out = { listen: 0, read: 0, speak: 0, total: 0 }
  if (!isPlainObject(log)) return out
  for (const k of keys) {
    const day = externalOfDay(log[k])
    for (const f of Object.keys(out)) out[f] += day[f]
  }
  return out
}

/** Keys of the days of this calendar week (Monday to today). */
export function weekKeys(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const sinceMonday = (d.getDay() + 6) % 7
  const keys = []
  for (let i = sinceMonday; i >= 0; i -= 1) {
    keys.push(todayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - i)))
  }
  return keys
}

export function externalToday(log = getState().log, now = new Date()) {
  return sumDays(log, [todayKey(now)])
}

/** This calendar week, Monday to today. */
export function externalThisWeek(log = getState().log, now = new Date()) {
  return sumDays(log, weekKeys(now))
}

export function externalAllTime(log = getState().log) {
  return sumDays(log, isPlainObject(log) ? Object.keys(log) : [])
}

/** "1 小时 20 分钟" / "35 分钟" for totals shown to the learner. */
export function formatMinutes(min) {
  const m = Math.round(num(min))
  if (m < 60) return `${m} 分钟`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r ? `${h} 小时 ${r} 分钟` : `${h} 小时`
}
