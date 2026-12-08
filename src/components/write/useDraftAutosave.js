// Debounced draft autosave for a writing task (lib/portfolio.js saveDraft), flushed when the page is
// left or the tab is hidden. The same behaviour as the diary editor in pages/Write.jsx.
import { useCallback, useEffect, useRef, useState } from 'react'
import { saveDraft } from '../../lib/portfolio'

const AUTOSAVE_MS = 800

/**
 * @param {string} taskId
 * @param {string|null} initialSavedAt when the restored draft was last saved
 * @returns {{ schedule: (draft: object) => void, cancel: () => void, savedAt: string|null, setSavedAt: Function }}
 */
export default function useDraftAutosave(taskId, initialSavedAt = null) {
  const [savedAt, setSavedAt] = useState(initialSavedAt)
  const pending = useRef(null)
  const timer = useRef(null)

  // Only refs and the (fixed) task id: the same function for the whole visit.
  const flush = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = null
    const p = pending.current
    if (!p) return
    pending.current = null
    saveDraft(taskId, p)
    setSavedAt(new Date().toISOString())
  }, [taskId])

  const schedule = useCallback(
    (draft) => {
      pending.current = draft
      clearTimeout(timer.current)
      timer.current = setTimeout(flush, AUTOSAVE_MS)
    },
    [flush],
  )

  /** Drop a pending save (the caller saves or discards the draft itself). */
  const cancel = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = null
    pending.current = null
  }, [])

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

  return { schedule, cancel, savedAt, setSavedAt }
}
