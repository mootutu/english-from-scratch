// Export / import of the learner's localStorage data (efs:v1).
// The backup file is a small JSON wrapper: { app, version, exportedAt, data }.
import { getState, STORAGE_KEY, todayKey, UNREADABLE_PREFIX, update } from './storage'

export const BACKUP_APP = 'english-from-scratch'

function markBackedUp(at = new Date()) {
  update((s) => {
    s.settings.lastBackupAt = at.toISOString()
  })
}

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* fall back to in-memory state */
  }
  return getState()
}

/**
 * Serialize all learner data as a backup JSON string.
 * @param {{mark?: boolean}} opts mark=true records settings.lastBackupAt first, so the file carries it too
 */
export function exportData({ mark = true } = {}) {
  const now = new Date()
  if (mark) markBackedUp(now)
  const stored = readStored()
  // The file itself is a backup: restoring it should not immediately nag for another one.
  const data = { ...stored, settings: { ...stored.settings, lastBackupAt: now.toISOString() } }
  return JSON.stringify(
    {
      app: BACKUP_APP,
      version: 1,
      exportedAt: now.toISOString(),
      data,
    },
    null,
    2,
  )
}

export function backupFileName(date = new Date()) {
  return `efs-backup-${todayKey(date)}.json`
}

function isTouchDevice() {
  try {
    return window.matchMedia('(pointer: coarse)').matches
  } catch {
    return false
  }
}

function saveWithLink(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/**
 * Save a backup file. On phones that can share files, opens the share sheet
 * (save to Files, send to yourself in a chat app); otherwise downloads it.
 * @returns {Promise<'shared'|'downloaded'|'cancelled'>}
 */
export async function downloadBackup() {
  const text = exportData({ mark: false })
  const name = backupFileName()
  const blob = new Blob([text], { type: 'application/json' })

  if (isTouchDevice() && typeof File === 'function' && navigator.canShare) {
    const file = new File([blob], name, { type: 'application/json' })
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'English from Scratch 备份' })
        markBackedUp()
        return 'shared'
      } catch (err) {
        if (err?.name === 'AbortError') return 'cancelled'
        // Share failed for another reason: fall through to a normal download.
      }
    }
  }

  saveWithLink(blob, name)
  markBackedUp()
  return 'downloaded'
}

/** Save a copy of stored data that could not be loaded (see storage.load). */
export function downloadUnreadable(key) {
  let raw = null
  try {
    raw = localStorage.getItem(key)
  } catch {
    /* ignore */
  }
  if (raw == null) return false
  const stamp = Number(key.slice(UNREADABLE_PREFIX.length))
  const name = `efs-unreadable-${Number.isFinite(stamp) ? todayKey(new Date(stamp)) : 'data'}.json`
  saveWithLink(new Blob([raw], { type: 'application/json' }), name)
  return true
}

/**
 * Check a backup file without writing anything.
 * @returns {{ok: true, data: object, exportedAt: string|null} | {ok: false, error: string}}
 */
export function parseBackup(text) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, error: '这个文件不是有效的 JSON，可能不是本站导出的备份。' }
  }
  if (!parsed || typeof parsed !== 'object' || parsed.app !== BACKUP_APP) {
    return { ok: false, error: '这不是 English from Scratch 的备份文件。' }
  }
  const data = parsed.data
  if (!data || typeof data !== 'object' || data.version !== 1 || (parsed.version ?? 1) !== 1) {
    return { ok: false, error: '备份的版本和当前网站不兼容。' }
  }
  const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v)
  const optional = (v, ok) => v === undefined || ok(v)
  if (
    !isObj(data.srs) ||
    !isObj(data.settings) ||
    !optional(data.progress, (p) => isObj(p) && optional(p.lessons, isObj)) ||
    !optional(data.pairs, isObj) ||
    !optional(data.log, isObj) ||
    !optional(data.mistakes, Array.isArray) ||
    !Object.values(data.srs).every((e) => isObj(e) && isObj(e.card))
  ) {
    return { ok: false, error: '备份文件缺少学习记录，可能已损坏。' }
  }
  return { ok: true, data, exportedAt: parsed.exportedAt || null }
}

/**
 * Replace local data with a backup, then reload the page.
 * @returns {{ok: false, error: string} | {ok: true}} (on success the page reloads)
 */
export function importData(text) {
  const result = parseBackup(text)
  if (!result.ok) return result
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(result.data))
  } catch {
    return { ok: false, error: '浏览器不允许写入存储（可能是无痕模式或空间已满）。' }
  }
  window.location.reload()
  return { ok: true }
}
