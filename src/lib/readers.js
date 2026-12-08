// Graded readers: S1 readers (content/s1/readers/*.json), S2 series stories (content/s2/stories/*.json) and
// S3 readers (content/s3/readers/*.json: emails, notices, profiles, stories, articles); schemas in
// content/README.md (M2b, M3a and M4a additions). A reader opens when its stage is open and
// its afterLessonId lesson is done. Progress: progress.readers[id] = { doneAt, score }.
// Finishing a reader also counts exposure: exposure[itemId] += 1 for every enrolled item met in the text.
import { allReadersById, s1Readers, s2Stories, s3Readers } from '../content'
import { s1Unlocked, s2Unlocked, s3Unlocked } from './learning'
import { countWordsForItems, itemIdsInText } from './lemma'
import { getState, logActivity, update } from './storage'

/** Every reader of every stage, in stage order then reading order. */
export const allReaders = [...s1Readers, ...s2Stories, ...s3Readers]

/** 1 for S1 readers, 2 for S2 stories, 3 for S3 readers. */
export function readerStage(reader) {
  if (!reader) return null
  if (reader.stage) return reader.stage
  const m = /^s(\d)-/.exec(String(reader.id))
  return m ? Number(m[1]) : 1
}

/** Readers of one stage, in order. */
export function readersForStage(stage) {
  return stage === 3 ? s3Readers : stage === 2 ? s2Stories : stage === 1 ? s1Readers : []
}

/** Is this reader's stage open? (S1: passed the S0 gate; S2: the S1 gate; S3: the S2 gate.) */
export function readerStageOpen(reader, progress = getState().progress) {
  const stage = readerStage(reader)
  if (stage === 3) return s3Unlocked(progress)
  if (stage === 2) return s2Unlocked(progress)
  if (stage === 1) return s1Unlocked(progress)
  return false
}

/** Is this reader open? (its stage is unlocked and its lesson done) */
export function readerUnlocked(readerId, progress = getState().progress) {
  const r = allReadersById[readerId]
  if (!r || !readerStageOpen(r, progress)) return false
  return progress.lessons[r.afterLessonId]?.status === 'done'
}

/** 'locked' | 'open' | 'done' */
export function readerStatus(readerId, progress = getState().progress) {
  if (progress.readers?.[readerId]?.doneAt) return 'done'
  return readerUnlocked(readerId, progress) ? 'open' : 'locked'
}

/**
 * First reader that is open and not read yet, in order (S1 readers, S2 stories, then S3 readers); null
 * when none. Pass stage (1, 2 or 3) to look in one stage only.
 */
export function nextReader(progress = getState().progress, stage = null) {
  const list = stage ? readersForStage(stage) : allReaders
  return list.find((r) => readerStatus(r.id, progress) === 'open') || null
}

/** The reader or story placed after this lesson, if any (the first one when a lesson has two). */
export function readerAfterLesson(lessonId) {
  return allReaders.find((r) => r.afterLessonId === lessonId) || null
}

/** Readers of one unit of a stage (S1 by default), in order. */
export function readersForUnit(unit, stage = 1) {
  return readersForStage(stage).filter((r) => r.unit === unit)
}

/** Chinese name of an S3 reader's kind (README "M4a additions": email / notice / profile / story / article). */
export const READER_KIND_ZH = { email: '邮件', notice: '通知', profile: '人物', story: '故事', article: '短文' }

/**
 * The header shown above an S3 reader's text: { kind: 'email', from, to, subject } for an email,
 * { kind: 'notice', titleEn } for a notice, null otherwise (or when the header is missing / empty).
 */
export function readerHeader(reader) {
  const h = reader?.header
  if (!h || typeof h !== 'object') return null
  const str = (v) => (typeof v === 'string' ? v.trim() : '')
  if (reader.kind === 'email') {
    const from = str(h.from)
    const to = str(h.to)
    const subject = str(h.subject)
    return from || to || subject ? { kind: 'email', from, to, subject } : null
  }
  if (reader.kind === 'notice') {
    const titleEn = str(h.titleEn)
    return titleEn ? { kind: 'notice', titleEn } : null
  }
  return null
}

/** rw_ id of a glossary word (same rule as content/index.js readerWordsById). */
export const readerWordId = (en) =>
  `rw_${String(en || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')}`

/* ------------------------------------------------------------------ exposure */

/** Item ids that have at least one SRS card (retired cards count: the word is learnt). */
export function enrolledItemIds(srs = getState().srs) {
  const out = new Set()
  for (const key of Object.keys(srs || {})) {
    const cut = key.lastIndexOf(':')
    if (cut > 0) out.add(key.slice(0, cut))
  }
  return out
}

const textCache = new Map()
/** Distinct item ids (any kind) a reader's text contains, via lib/lemma.js. Cached per reader. */
export function readerItemIds(reader) {
  if (!reader) return new Set()
  if (!textCache.has(reader.id)) textCache.set(reader.id, itemIdsInText(reader.sentences || []))
  return textCache.get(reader.id)
}

/**
 * One reading of this reader: exposure[itemId] += 1 for every distinct enrolled item in the text.
 * @returns {string[]} the item ids that got an exposure
 */
export function recordExposure(readerId) {
  const reader = allReadersById[readerId]
  if (!reader) return []
  const enrolled = enrolledItemIds()
  const met = [...readerItemIds(reader)].filter((id) => enrolled.has(id))
  if (!met.length) return []
  update((s) => {
    for (const id of met) s.exposure[id] = (s.exposure[id] || 0) + 1
  })
  return met
}

/**
 * Mark a reader read. score: share of comprehension questions right (0..1), or null when none
 * were answered on this visit (keeps an earlier score). The first finish time is kept.
 * countExposure: false when this is not a new reading (e.g. answering the questions again on the
 * same visit), so one reading never counts twice.
 * @returns {{ exposed: string[], exposedWords: number } | undefined} the items that got an exposure,
 *   and how many distinct words of the text they are
 */
export function completeReader(readerId, { score = null, minutes = 0, countExposure = true } = {}) {
  if (!allReadersById[readerId]) return undefined
  update((s) => {
    const prev = s.progress.readers[readerId] || {}
    s.progress.readers[readerId] = {
      doneAt: prev.doneAt || new Date().toISOString(),
      score: score == null ? (prev.score ?? null) : Math.max(score, prev.score ?? 0),
    }
  })
  const exposed = countExposure ? recordExposure(readerId) : []
  if (minutes) logActivity({ minutes })
  // For the finish copy: words of the text, not item ids ("has" may be lx_has + sw_have + iv_have).
  const exposedWords = exposed.length ? countWordsForItems(allReadersById[readerId].sentences || [], new Set(exposed)) : 0
  return { exposed, exposedWords }
}
