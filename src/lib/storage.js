// Single versioned localStorage store for all learner data (docs/ROADMAP.md, 数据模型).
// Usage in React: const [state, update] = useStore(); update(draft => { draft.x = 1 })
import { useSyncExternalStore } from 'react'
import idManifest from '../../content/id-manifest.json'
import { FACES, allLessonsById, allReadersById, itemById, pairsById } from '../content'

export const STORAGE_KEY = 'efs:v1'
/** Data that could not be read is copied here (with a timestamp) instead of being overwritten. */
export const UNREADABLE_PREFIX = `${STORAGE_KEY}:unreadable:`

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
      // 错题本: when lib/mistakes.pushDueMistakes last pushed recent mistakes back into review (ISO), at most every 3 days
      mistakesPushedAt: null,
      // 我的名片 (#/me): { name, from, city, job, family, like } — all optional strings
      profile: {},
      // 中文支架 (README "M4a additions"): 'auto' (by stage) | 'zh' (always shown) | 'zh-hidden' (collapsed); lib/scaffold.js
      scaffold: 'auto',
      // S3 writing-block days (0 = Sunday): Today shows an open email task as a main step on these days
      writingDays: [3, 6],
    },
    // srs['itemId:face'] = { kind, card: <ts-fsrs Card with ISO dates>, retired? }
    srs: {},
    progress: {
      // lessons[lessonId] = { status: 'started' | 'done', stars, doneAt }
      //   S1 lessons also keep daysDone: ['A','B','C'] and dayDoneAt: { A: iso, … } (see learning.completeS1Day)
      lessons: {},
      // tests[testId] = { attempts, best, lastScore, subs: {sectionId: 0..1}, lastAt, passedAt,
      //                   retestAt, softUnlocked, seenItemIds: [] }   (see lib/gates.js)
      tests: {},
      // readers[readerId] = { doneAt, score }   S1 graded readers (see lib/readers.js)
      readers: {},
      // roleplay[lessonId] = { doneAt, best, last, mode: 'speech' | 'choose' }   S3 role-play (#/dialogue/:id)
      roleplay: {},
    },
    // exposure[itemId] = number of times the learner met a learnt word in a finished reader/story
    exposure: {},
    // portfolio: [{ id, taskId, title, text, words, selfLevel, createdAt, updatedAt }] newest last (#/portfolio)
    portfolio: [],
    // drafts[taskId] = { text, updatedAt, entryId?, selfLevel? }  unsaved writing drafts (#/write);
    //   entryId: the portfolio entry being edited (lib/portfolio.js)
    drafts: {},
    // pairs[pairId] = { seen, wrong, last }
    pairs: {},
    mistakes: [], // [{ itemId, tag, lessonId, ts, clearedAt? }] newest last, capped at 500 (lib/mistakes.js)
    // log['YYYY-MM-DD'] = { minutes, reviews, newItems, pairsRounds?, external?: { listen, read, speak } (minutes, also counted in minutes), externalLinks?: { linkId: minutes } }
    log: {},
  }
}

const listeners = new Set()

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

/** Keep the raw string of data we cannot use, so loading defaults never destroys it. */
function keepUnreadable(raw) {
  try {
    localStorage.setItem(`${UNREADABLE_PREFIX}${Date.now()}`, raw)
  } catch {
    /* storage full or blocked: nothing more we can do */
  }
}

const redirects = idManifest.redirects || {}

/** Follow id-manifest redirects (old id → new id), guarding against cycles. */
export function resolveId(id) {
  let cur = id
  for (let i = 0; i < 10 && typeof redirects[cur] === 'string'; i += 1) cur = redirects[cur]
  return cur
}

function validCard(entry) {
  return isPlainObject(entry) && isPlainObject(entry.card) && !Number.isNaN(new Date(entry.card.due).getTime())
}

/**
 * Bring stored data in line with the current content (docs/ROADMAP.md, 数据模型):
 * rename ids through id-manifest redirects and drop data for ids that no longer exist,
 * so removed items cannot stay "due" forever.
 */
function migrate(s) {
  const srs = {}
  for (const [key, entry] of Object.entries(s.srs)) {
    const cut = key.lastIndexOf(':')
    if (cut <= 0 || !validCard(entry)) continue
    const itemId = resolveId(key.slice(0, cut))
    const face = key.slice(cut + 1)
    const { kind, item } = itemById(itemId)
    if (!item || !FACES[kind]?.includes(face)) continue
    const newKey = `${itemId}:${face}`
    // A card already stored under the new id wins over one carried over from the old id.
    if (srs[newKey] && newKey !== key) continue
    srs[newKey] = { ...entry, kind }
  }
  s.srs = srs

  const lessons = {}
  for (const [id, rec] of Object.entries(s.progress.lessons)) {
    const to = resolveId(id)
    if (allLessonsById[to] && isPlainObject(rec) && !lessons[to]) lessons[to] = rec
  }
  s.progress.lessons = lessons

  const readers = {}
  for (const [id, rec] of Object.entries(s.progress.readers)) {
    const to = resolveId(id)
    if (allReadersById[to] && isPlainObject(rec) && !readers[to]) readers[to] = rec
  }
  s.progress.readers = readers

  const pairs = {}
  for (const [id, stat] of Object.entries(s.pairs)) {
    const to = resolveId(id)
    if (pairsById[to] && isPlainObject(stat) && !pairs[to]) pairs[to] = stat
  }
  s.pairs = pairs

  s.mistakes = s.mistakes
    .filter(isPlainObject)
    .map((m) => (typeof m.itemId === 'string' ? { ...m, itemId: resolveId(m.itemId) } : m))
  return s
}

/** Merge stored data onto defaults, replacing any field that has the wrong type. */
function normalize(parsed) {
  const base = defaultState()
  const obj = (v, d) => (isPlainObject(v) ? v : d)
  const progress = obj(parsed.progress, base.progress)
  return migrate({
    ...base,
    ...parsed,
    version: 1,
    settings: { ...base.settings, ...obj(parsed.settings, {}) },
    srs: obj(parsed.srs, base.srs),
    progress: {
      ...base.progress,
      ...progress,
      lessons: obj(progress.lessons, {}),
      tests: obj(progress.tests, {}),
      readers: obj(progress.readers, {}),
      roleplay: obj(progress.roleplay, {}),
    },
    pairs: obj(parsed.pairs, base.pairs),
    exposure: obj(parsed.exposure, base.exposure),
    portfolio: Array.isArray(parsed.portfolio) ? parsed.portfolio : [],
    drafts: obj(parsed.drafts, base.drafts),
    mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
    log: obj(parsed.log, base.log),
  })
}

function load() {
  let raw = null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    return defaultState()
  }
  if (!raw) return defaultState()
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    parsed = null
  }
  if (!isPlainObject(parsed) || parsed.version !== 1) {
    // Corrupt, or written by a newer version of the site: keep a copy before starting over.
    keepUnreadable(raw)
    return defaultState()
  }
  try {
    return normalize(parsed)
  } catch {
    keepUnreadable(raw)
    return defaultState()
  }
}

let state = load()

/** Keys of data copies that could not be loaded (newest last). */
export function unreadableKeys() {
  const keys = []
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i)
      if (k && k.startsWith(UNREADABLE_PREFIX)) keys.push(k)
    }
  } catch {
    /* ignore */
  }
  return keys.sort()
}

// Another tab wrote (or a backup was imported there): reload so this tab never saves stale data over it.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY && e.key !== null) return
    state = load()
    listeners.forEach((l) => l())
  })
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
  // In-progress lesson visits / test runs kept for this tab (efs:lesson:*, efs:test-run:*).
  try {
    for (const k of Object.keys(sessionStorage)) if (k.startsWith('efs:')) sessionStorage.removeItem(k)
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l())
}

export function todayKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Add to today's activity log (minutes may be fractional). */
export function logActivity({ minutes = 0, reviews = 0, newItems = 0, pairsRounds = 0 } = {}) {
  update((s) => {
    const k = todayKey()
    const day = s.log[k] || { minutes: 0, reviews: 0, newItems: 0 }
    day.minutes += minutes
    day.reviews += reviews
    day.newItems += newItems
    if (pairsRounds) day.pairsRounds = (day.pairsRounds || 0) + pairsRounds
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
