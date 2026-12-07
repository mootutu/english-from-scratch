// Spaced repetition on top of ts-fsrs (docs/ROADMAP.md, 贯穿主线 → SRS).
// Cards are keyed "itemId:face". One face per item per session.
import { createEmptyCard, fsrs, generatorParameters, Rating, State } from 'ts-fsrs'
import { FACES, itemById, readerWordOfCourseItem } from '../content'
import { isSilent } from './audio'
import { getState, update, logActivity } from './storage'

export { Rating, State }

export const scheduler = fsrs(
  generatorParameters({ request_retention: 0.88, maximum_interval: 3650, enable_fuzz: true }),
)

const RETIRE_DAYS = 180
/** Rough seconds per review, used to throttle new lessons. */
export const SECONDS_PER_REVIEW = 9

const DATE_FIELDS = ['due', 'last_review']

function revive(card) {
  const c = { ...card }
  for (const f of DATE_FIELDS) if (c[f]) c[f] = new Date(c[f])
  return c
}

function serialize(card) {
  const c = { ...card }
  for (const f of DATE_FIELDS) if (c[f] instanceof Date) c[f] = c[f].toISOString()
  return c
}

export function cardKey(itemId, face) {
  return `${itemId}:${face}`
}

/**
 * Add cards for an item if they don't exist yet.
 * @param {{itemId: string, kind: string, faces: string[]}} spec
 */
export function enroll({ itemId, kind, faces }, now = new Date()) {
  let added = 0
  // The learner may already review this word as a reader glossary word (rw_busy, added in an S1
  // reader) when a lesson teaches it (lx_busy). Same faces: the rw_ cards become this item's cards,
  // keeping their schedule, so the word is not reviewed twice.
  const twin = kind !== 'rw' && String(FACES[kind]) === String(FACES.rw) ? readerWordOfCourseItem[itemId] : null
  update((s) => {
    for (const face of faces) {
      const key = cardKey(itemId, face)
      if (s.srs[key]) continue
      const old = twin ? s.srs[cardKey(twin, face)] : null
      if (old) {
        s.srs[key] = { ...old, kind }
        delete s.srs[cardKey(twin, face)]
        continue
      }
      s.srs[key] = { kind, card: serialize(createEmptyCard(now)) }
      added += 1
    }
    if (twin && s.exposure?.[twin]) {
      s.exposure[itemId] = (s.exposure[itemId] || 0) + s.exposure[twin]
      delete s.exposure[twin]
    }
  })
  return added
}

export function isEnrolled(itemId) {
  const prefix = `${itemId}:`
  return Object.keys(getState().srs).some((k) => k.startsWith(prefix))
}

/** Can this card still be shown? (its item exists in content and the face is known) */
function isLive(itemId, face) {
  const { kind, item } = itemById(itemId)
  return Boolean(item) && Boolean(FACES[kind]?.includes(face))
}

/**
 * What plays for an irregular verb's past form (bought): its recording, else TTS of sayPast || past.
 * A recording shared with the base form is only trusted when both forms sound the same
 * (put → put); read → read (/riːd/ → /red/) would otherwise play the present-tense sound.
 * @returns {{ audio: string | null, say: string }}
 */
export function irrPastSound(verb) {
  const sharedButDifferent =
    verb.audioPast && verb.audioPast === verb.audio && verb.ipaPast && verb.ipaBase && verb.ipaPast !== verb.ipaBase
  return { audio: sharedButDifferent ? null : verb.audioPast || null, say: verb.sayPast || verb.past }
}

const LISTENING_FACES = new Set(['sound', 'listen', 'discriminate'])

/**
 * Would this face be silent here (a listening face with no recording and no English voice)?
 * Only meaningful when canSpeak === false; null (still checking) or true never makes a face silent.
 */
export function isSilentFace(itemId, face, canSpeak) {
  if (canSpeak !== false || !LISTENING_FACES.has(face)) return false
  const { kind, item } = itemById(itemId)
  if (!item) return false
  if (kind === 'letter') return isSilent({ audio: item.audioSound, fallbackText: item.example?.en }, false)
  if (kind === 'pair') {
    return ['a', 'b'].some((side) => item[side] && isSilent({ audio: item[side].audio, fallbackText: item[side].en }, false))
  }
  // Irregular verb 'listen' plays the past form (bought), not the base.
  if (kind === 'irr') {
    const p = irrPastSound(item)
    return isSilent({ audio: p.audio, fallbackText: p.say }, false)
  }
  return isSilent({ audio: item.audio, fallbackText: item.say || item.en }, false)
}

/**
 * All due cards, at most one face per item, oldest due first.
 * Cards whose item no longer exists are left out (storage.load() also removes them),
 * so they can never block the review step.
 * Pass canSpeak (from useCanSpeak / canSpeakEnglish): when it is false, a face that can be done
 * without sound is preferred over a silent listening face of the same item, and items whose only
 * due faces are silent come back flagged `silent: true` (Review leaves them due).
 */
export function dueCards(now = new Date(), srs = getState().srs, canSpeak = null) {
  const byItem = new Map()
  for (const [key, entry] of Object.entries(srs)) {
    if (entry.retired) continue
    const due = new Date(entry.card.due)
    if (due > now) continue
    const itemId = key.slice(0, key.lastIndexOf(':'))
    const face = key.slice(key.lastIndexOf(':') + 1)
    if (!isLive(itemId, face)) continue
    const silent = isSilentFace(itemId, face, canSpeak)
    const prev = byItem.get(itemId)
    const better = !prev || (prev.silent && !silent) || (prev.silent === silent && due < prev.due)
    if (better) byItem.set(itemId, { key, itemId, face, kind: entry.kind, due, state: entry.card.state, silent })
  }
  return [...byItem.values()].sort((a, b) => a.due - b.due)
}

/** Due cards that can actually be reviewed here (silent ones don't count as backlog). */
export function reviewableDue(now = new Date(), srs = getState().srs, canSpeak = null) {
  return dueCards(now, srs, canSpeak).filter((d) => !d.silent)
}

export function estimateReviewMinutes(now = new Date(), srs = getState().srs, canSpeak = null) {
  return (reviewableDue(now, srs, canSpeak).length * SECONDS_PER_REVIEW) / 60
}

/** Should new lessons pause because the review backlog is too big? */
export function shouldThrottleNew(now = new Date(), canSpeak = null) {
  const { dailyGoalMin } = getState().settings
  return estimateReviewMinutes(now, getState().srs, canSpeak) > dailyGoalMin * 0.5
}

/**
 * Grade a card. rating: Rating.Again | Hard | Good | Easy
 * Pass the same `now` used for previewIntervals(): ts-fsrs fuzz depends on the review time,
 * so grading at a different moment schedules a different interval than the label showed.
 */
export function grade(key, rating, now = new Date()) {
  update((s) => {
    const entry = s.srs[key]
    if (!entry) return
    const { card } = scheduler.next(revive(entry.card), now, rating)
    entry.card = serialize(card)
    if (card.scheduled_days >= RETIRE_DAYS) entry.retired = true
  })
  logActivity({ reviews: 1, minutes: SECONDS_PER_REVIEW / 60 })
}

/** Preview the next due date for each rating, for button labels. Grade with the same `now`. */
export function previewIntervals(key, now = new Date()) {
  const entry = getState().srs[key]
  if (!entry) return null
  const out = {}
  const rec = scheduler.repeat(revive(entry.card), now)
  for (const r of [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy]) {
    out[r] = rec[r].card.due
  }
  return out
}

export function formatInterval(due, now = new Date()) {
  const mins = Math.round((new Date(due) - now) / 60000)
  if (mins < 60) return `${Math.max(1, mins)} 分钟`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} 小时`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} 天`
  const months = Math.round(days / 30)
  if (months < 12) return `${months} 个月`
  return `${(days / 365).toFixed(1)} 年`
}
