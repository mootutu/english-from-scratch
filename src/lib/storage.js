// Single versioned localStorage store for all learner data (docs/ROADMAP.md, 数据模型).
// Usage in React: const [state, update] = useStore(); update(draft => { draft.x = 1 })
import { useSyncExternalStore } from 'react'

export const STORAGE_KEY = 'efs:v1'

export function defaultState() {
  return {
    version: 1,
    settings: {
      voiceURI: null,
      accent: 'us',
      rate: 0.8,
      dailyGoalMin: 45,
      lastBackupAt: null,
      persisted: null,
    },
    // srs['itemId:face'] = { kind, card: <ts-fsrs Card with ISO dates>, retired? }
    srs: {},
    progress: {
      // lessons[lessonId] = { status: 'started' | 'done', stars, doneAt }
      lessons: {},
    },
    // pairs[pairId] = { seen, wrong, last }
    pairs: {},
    mistakes: [], // [{ itemId, tag, lessonId, ts }] newest last, capped at 500
    // log['YYYY-MM-DD'] = { minutes, reviews, newItems }
    log: {},
  }
}

let state = load()
const listeners = new Set()

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw)
    if (parsed?.version !== 1) return defaultState()
    // Merge so that new top-level keys added later get defaults.
    const base = defaultState()
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...parsed.settings },
      progress: { ...base.progress, ...parsed.progress },
    }
  } catch {
    return defaultState()
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage full or blocked (private mode). Keep working in memory.
  }
}

export function getState() {
  return state
}

/** Apply a mutation to a structured clone of the state, then save and notify. */
export function update(mutator) {
  const draft = structuredClone(state)
  mutator(draft)
  state = draft
  persist()
  listeners.forEach((l) => l())
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useStore(selector = (s) => s) {
  const snapshot = useSyncExternalStore(subscribe, getState, getState)
  return [selector(snapshot), update]
}

export function resetAll() {
  state = defaultState()
  persist()
  listeners.forEach((l) => l())
}

export function todayKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Add to today's activity log (minutes may be fractional). */
export function logActivity({ minutes = 0, reviews = 0, newItems = 0 } = {}) {
  update((s) => {
    const k = todayKey()
    const day = s.log[k] || { minutes: 0, reviews: 0, newItems: 0 }
    day.minutes += minutes
    day.reviews += reviews
    day.newItems += newItems
    s.log[k] = day
  })
}

export function recordMistake({ itemId, tag, lessonId = null }) {
  update((s) => {
    s.mistakes.push({ itemId, tag, lessonId, ts: Date.now() })
    if (s.mistakes.length > 500) s.mistakes.splice(0, s.mistakes.length - 500)
  })
}

/** Consecutive days (ending today or yesterday) with any logged activity. */
export function streak(log, now = new Date()) {
  let count = 0
  const d = new Date(now)
  if (!log[todayKey(d)]) d.setDate(d.getDate() - 1)
  while (log[todayKey(d)]) {
    count += 1
    d.setDate(d.getDate() - 1)
  }
  return count
}

/** Ask the browser to keep our storage (best effort). */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist) {
      const ok = await navigator.storage.persist()
      update((s) => {
        s.settings.persisted = ok
      })
    }
  } catch {
    /* ignore */
  }
}
