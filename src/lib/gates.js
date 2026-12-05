// Gate tests (docs/ROADMAP.md, 关卡与补救; content/tests/*.json).
// Questions are drawn from content at run time, so every attempt is different.
//
//   buildTest(testId, state)            → { test, sections: [{ id, titleZh, skill, passSub, questions }] } | null
//   scoreTest(testId, built, answers)   → { total, subs, passed, weakItemIds, ... }
//   recordAttempt(testId, result)       — writes progress.tests[testId]; on a fail also puts the weak
//                                         items into SRS, due now (targeted review)
//   testStatus(testId, progress)        → { attempts, best, passed, passedAt, canRetestAt, canSoftUnlock, softUnlocked, ... }
//   softUnlock(testId)                  — continue to the next stage without passing (when allowed)
//
// Question shape (all questions):
//   { id, sectionId, skill, type: 'listen-pick' | 'read-abc' | 'spell', itemId, prompt,
//     sounds: [{ audio, fallbackText }]   every sound the question needs (silence check)
//     listen?: { audio, fallbackText }    the sound to identify (listen-pick)
//     options?: [{ id, label, audio?, fallbackText? }]
//     word?, distractors?                 (spell, read-abc)
//     answer }                            option id, or the spelling (spell)
// Answers: { [questionId]: { value } | { skipped: true } }. Skipped questions (nothing could be
// heard on this device) are left out of every score.
import { chunks, itemById, lessons, letters, pairs, testsById, wordsById } from '../content'
import { hasRecording } from './audio'
import { enrollItem, recordPairAnswer } from './learning'
import { letterOptions, letterSoundPrompt, shuffle } from './letterQuiz'
import { getState, update } from './storage'

const DAY_MS = 24 * 60 * 60 * 1000
/** Below this share of scored questions the result can't count as a pass (too much was skipped). */
const MIN_SCORED_SHARE = 0.6
/** S0 chunk scenes the gate asks about. */
const CHUNK_SCENES = ['greet', 'rescue', 'polite', 'yesno']
/** Kinds the weak-item review may enroll. */
const REVIEW_KINDS = new Set(['letter', 'word', 'pair', 'chunk'])

const wordText = (w) => w.say || w.en

/* ------------------------------------------------------------------ helpers */

function logPool(label, size, count) {
  if (size < count) {
    console.info(`[gates] ${label}: only ${size} items for ${count} questions; some repeat in this attempt.`)
  } else if (size < count * 3) {
    console.info(`[gates] ${label}: pool of ${size} is under 3× ${count}; items repeat across attempts.`)
  }
}

/**
 * Pick `count` items, preferring ones not seen in the last attempt. When the pool is smaller
 * than `count`, items repeat (and that is logged).
 */
function pickFresh(pool, count, seen, key, label) {
  logPool(label, pool.length, count)
  const fresh = shuffle(pool.filter((x) => !seen.has(key(x))))
  const stale = shuffle(pool.filter((x) => seen.has(key(x))))
  const out = [...fresh, ...stale].slice(0, count)
  while (out.length < count && pool.length) out.push(...shuffle(pool).slice(0, count - out.length))
  return out
}

/** Reorder so the same key never appears twice in a row when that can be avoided. */
function spreadOut(list, key) {
  const a = [...list]
  for (let i = 1; i < a.length; i += 1) {
    if (key(a[i]) !== key(a[i - 1])) continue
    const j = a.findIndex((x, k) => k > i && key(x) !== key(a[i - 1]))
    if (j > 0) [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/* ------------------------------------------------------------------ phonics data */

const lessonOrder = Object.fromEntries(lessons.map((l) => [l.id, l.order]))
const orderOf = (w) => lessonOrder[w.lessonId] ?? Infinity
const allWords = Object.values(wordsById).filter((w) => w.segments?.length)

/** Words that appear together as listenPick options (curated minimal contrasts). */
const listenPeers = {}
for (const lesson of lessons) {
  for (const ex of lesson.exercises || []) {
    if (ex.type !== 'listenPick') continue
    const ids = ex.optionIds || []
    for (const id of ids) {
      listenPeers[id] = listenPeers[id] || new Set()
      for (const other of ids) if (other !== id) listenPeers[id].add(other)
    }
  }
}

/** Curated spellTiles distractors per word id. */
const curatedSpell = {}
for (const lesson of lessons) {
  for (const ex of lesson.exercises || []) {
    if (ex.type === 'spellTiles' && ex.wordId && !curatedSpell[ex.wordId]) curatedSpell[ex.wordId] = ex.distractors || []
  }
}

const graphemeUses = allWords.flatMap((w) =>
  w.segments.filter((s) => s.g).map((s) => ({ g: s.g, phonemeId: s.phonemeId, order: orderOf(w) })),
)

/**
 * Two distractor tiles (same rule as Review): taught graphemes only, never one that can spell a
 * sound of the answer (so "kat" for /kæt/ is never marked wrong). Curated ones first.
 */
function spellDistractors(word) {
  const own = new Set(word.segments.map((s) => s.g))
  const sounds = new Set(word.segments.map((s) => s.phonemeId))
  const banned = new Set(graphemeUses.filter((u) => sounds.has(u.phonemeId)).map((u) => u.g))
  const ok = (g) => !own.has(g) && !banned.has(g)
  const picked = [...new Set((curatedSpell[word.id] || []).filter(ok))].slice(0, 2)
  if (picked.length >= 2) return picked
  const pool = [...new Set(graphemeUses.filter((u) => u.order <= orderOf(word)).map((u) => u.g))].filter(
    (g) => ok(g) && !picked.includes(g),
  )
  return [...picked, ...shuffle(pool).slice(0, 2 - picked.length)]
}

function oneSoundApart(a, b) {
  const x = a.segments.map((s) => s.phonemeId)
  const y = b.segments.map((s) => s.phonemeId)
  if (x.length !== y.length) return false
  let diff = 0
  for (let i = 0; i < x.length; i += 1) if (x[i] !== y[i]) diff += 1
  return diff === 1
}

/**
 * Two contrast words for "看词选读音": curated listenPick peers first, then words one sound
 * apart, then words from the same lesson. Only words from the same or earlier lessons, and
 * recorded ones when the target is recorded (a recording next to TTS would give it away).
 */
function contrastWords(target) {
  const recorded = hasRecording(target.audio)
  const ok = (w) =>
    w &&
    w.id !== target.id &&
    w.en.toLowerCase() !== target.en.toLowerCase() &&
    orderOf(w) <= orderOf(target) &&
    (!recorded || hasRecording(w.audio))
  const peers = shuffle([...(listenPeers[target.id] || [])].map((id) => wordsById[id]).filter(ok))
  const near = shuffle(allWords.filter((w) => ok(w) && oneSoundApart(w, target)))
  const same = shuffle(allWords.filter((w) => ok(w) && w.lessonId === target.lessonId))
  const any = shuffle(allWords.filter(ok))
  const out = []
  for (const w of [...peers, ...near, ...same, ...any]) {
    if (out.length >= 2) break
    if (!out.some((o) => o.id === w.id || o.en === w.en)) out.push(w)
  }
  return out
}

/* ------------------------------------------------------------------ generators */

function letterQuestions(section, seen) {
  const pool = letters.filter((l) => l.example?.en || hasRecording(l.audioSound))
  return pickFresh(pool, section.count, seen, (l) => l.id, `${section.id} (letters)`).map((l, i) => {
    const listen = { audio: l.audioSound, fallbackText: l.example?.en }
    return {
      id: `${section.id}-${i + 1}`,
      sectionId: section.id,
      skill: section.skill,
      type: 'listen-pick',
      itemId: l.id,
      prompt: letterSoundPrompt(l, hasRecording(l.audioSound)),
      listen,
      sounds: [listen],
      options: letterOptions(l).map((o) => ({ id: o.id, label: `${o.upper} ${o.lower}` })),
      answer: l.id,
    }
  })
}

function phonicsQuestions(section, seen) {
  const spellCount = Math.floor(section.count / 2)
  const readCount = section.count - spellCount
  const key = (w) => w.id
  // Spelling uses words with curated tiles; reading uses the rest (falls back to any word).
  const spellPool = allWords.filter((w) => curatedSpell[w.id])
  const spellWords = pickFresh(spellPool.length ? spellPool : allWords, spellCount, seen, key, `${section.id} (spell)`)
  const taken = new Set(spellWords.map(key))
  const readPool = allWords.filter((w) => !taken.has(w.id) && contrastWords(w).length === 2)
  const readWords = pickFresh(readPool, readCount, seen, key, `${section.id} (read)`)

  const read = readWords.map((w) => {
    const options = shuffle([w, ...contrastWords(w)]).map((o, k) => ({
      id: o.id,
      label: 'ABC'[k],
      audio: o.audio,
      fallbackText: wordText(o),
    }))
    return {
      sectionId: section.id,
      skill: section.skill,
      type: 'read-abc',
      itemId: w.id,
      prompt: '看这个词，听 A、B、C 三个读音，选出它的读音。',
      word: { id: w.id, en: w.en },
      sounds: options.map((o) => ({ audio: o.audio, fallbackText: o.fallbackText })),
      options,
      answer: w.id,
    }
  })
  const spell = spellWords.map((w) => ({
    sectionId: section.id,
    skill: section.skill,
    type: 'spell',
    itemId: w.id,
    prompt: '听一听，用字母块拼出这个词。',
    word: w,
    distractors: spellDistractors(w),
    sounds: [{ audio: w.audio, fallbackText: wordText(w) }],
    answer: w.en,
  }))
  // Alternate the two kinds.
  const mixed = []
  for (let i = 0; i < Math.max(read.length, spell.length); i += 1) {
    if (read[i]) mixed.push(read[i])
    if (spell[i]) mixed.push(spell[i])
  }
  return mixed.map((q, i) => ({ id: `${section.id}-${i + 1}`, ...q }))
}

function pairQuestions(section) {
  // Every pair once (random side) first, then the other sides; there are fewer pairs than
  // questions, so "unseen last time" can't apply here.
  const combos = pairs.flatMap((p) => [
    { pair: p, side: 'a' },
    { pair: p, side: 'b' },
  ])
  logPool(`${section.id} (pairs × 2 sides)`, combos.length, section.count)
  const firsts = shuffle(pairs).map((p) => ({ pair: p, side: Math.random() < 0.5 ? 'a' : 'b' }))
  const seconds = shuffle(firsts.map(({ pair, side }) => ({ pair, side: side === 'a' ? 'b' : 'a' })))
  let chosen = [...firsts, ...seconds].slice(0, section.count)
  while (chosen.length < section.count) chosen.push(...shuffle(combos).slice(0, section.count - chosen.length))
  chosen = spreadOut(shuffle(chosen), (c) => c.pair.id)
  return chosen.map(({ pair, side }, i) => {
    const heard = pair[side]
    const listen = { audio: heard.audio, fallbackText: heard.en }
    return {
      id: `${section.id}-${i + 1}`,
      sectionId: section.id,
      skill: section.skill,
      type: 'listen-pick',
      itemId: pair.id,
      prompt: '听一听，选出你听到的词。',
      listen,
      sounds: [listen],
      options: shuffle([
        { id: 'a', label: pair.a.en },
        { id: 'b', label: pair.b.en },
      ]),
      answer: side,
    }
  })
}

/** English with case and punctuation stripped: "Sorry?" and "Sorry." sound alike in TTS. */
const soundKey = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .trim()

function chunkQuestions(section, seen) {
  const pool = chunks.filter((c) => CHUNK_SCENES.includes(c.scene))
  return pickFresh(pool, section.count, seen, (c) => c.id, `${section.id} (chunks)`).map((c, i) => {
    const used = new Set([c.zh])
    const others = []
    for (const o of shuffle(chunks.filter((x) => x.scene !== c.scene))) {
      if (others.length >= 3) break
      if (used.has(o.zh)) continue
      // Differs only in intonation / punctuation: a correct hearing couldn't tell them apart.
      if (soundKey(o.en) === soundKey(c.en)) continue
      used.add(o.zh)
      others.push(o)
    }
    const listen = { audio: c.audio, fallbackText: c.say || c.en }
    return {
      id: `${section.id}-${i + 1}`,
      sectionId: section.id,
      skill: section.skill,
      type: 'listen-pick',
      itemId: c.id,
      prompt: '听这句英语，选出它的意思。',
      listen,
      sounds: [listen],
      options: shuffle([c, ...others]).map((o) => ({ id: o.id, label: o.zh })),
      answer: c.id,
    }
  })
}

const GENERATORS = {
  'letter-sound': letterQuestions,
  phonics: phonicsQuestions,
  pairs: pairQuestions,
  'chunk-meaning': chunkQuestions,
}

/* ------------------------------------------------------------------ contract */

/** Draw a fresh set of questions for a test, avoiding the last attempt's items where possible. */
export function buildTest(testId, state = getState()) {
  const test = testsById[testId]
  if (!test) return null
  const seen = new Set(state?.progress?.tests?.[testId]?.seenItemIds || [])
  const sections = test.sections.map((s) => {
    const gen = GENERATORS[s.skill]
    if (!gen) console.warn(`[gates] unknown skill "${s.skill}" in ${testId}`)
    return {
      id: s.id,
      titleZh: s.titleZh,
      skill: s.skill,
      passSub: s.passSub ?? null,
      questions: gen ? gen(s, seen) : [],
    }
  })
  return { test, sections }
}

function isCorrect(q, given) {
  if (given == null) return false
  if (q.type === 'spell') return String(given).trim().toLowerCase() === String(q.answer).toLowerCase()
  return given === q.answer
}

/**
 * Score a finished attempt. `subs` only has sections with at least one scored question.
 * Extra fields: correct, scored, skipped, questions, tooManySkipped, sections (per-section detail),
 * details (per question), seenItemIds, at.
 */
export function scoreTest(testId, built, answers = {}) {
  const test = testsById[testId] || built?.test
  const sections = []
  const details = []
  let correct = 0
  let scored = 0
  let skipped = 0
  let questions = 0
  for (const s of built?.sections || []) {
    let sc = 0
    let sn = 0
    let sk = 0
    for (const q of s.questions) {
      questions += 1
      const a = answers[q.id]
      let status
      if (a?.skipped) {
        status = 'skipped'
        sk += 1
      } else {
        status = isCorrect(q, a?.value) ? 'ok' : 'wrong'
        sn += 1
        if (status === 'ok') sc += 1
      }
      details.push({ questionId: q.id, sectionId: s.id, itemId: q.itemId, status })
    }
    correct += sc
    scored += sn
    skipped += sk
    sections.push({
      id: s.id,
      titleZh: s.titleZh,
      correct: sc,
      scored: sn,
      skipped: sk,
      score: sn ? sc / sn : null,
      passSub: s.passSub ?? null,
    })
  }
  const total = scored ? correct / scored : 0
  const subs = Object.fromEntries(sections.filter((s) => s.score != null).map((s) => [s.id, s.score]))
  const tooManySkipped = questions > 0 && scored < Math.ceil(questions * MIN_SCORED_SHARE)
  const subsOk = sections.every((s) => s.passSub == null || (s.score != null && s.score >= s.passSub))
  const passed = Boolean(test) && scored > 0 && !tooManySkipped && total >= (test.passTotal ?? 0.8) && subsOk

  // Wrong items, weakest section first, each item once.
  const rank = Object.fromEntries(
    [...sections].sort((a, b) => (a.score ?? 1) - (b.score ?? 1)).map((s, i) => [s.id, i]),
  )
  const weakItemIds = [
    ...new Set(
      details
        .filter((d) => d.status === 'wrong')
        .sort((a, b) => rank[a.sectionId] - rank[b.sectionId])
        .map((d) => d.itemId),
    ),
  ]
  const seenItemIds = [...new Set(details.map((d) => d.itemId))]
  return {
    total,
    subs,
    passed,
    weakItemIds,
    correct,
    scored,
    skipped,
    questions,
    tooManySkipped,
    sections,
    details,
    seenItemIds,
    at: new Date().toISOString(),
  }
}

/** Enroll weak items into SRS and make every face due now (targeted review after a fail). */
export function reviewWeakItems(itemIds, now = new Date()) {
  const ids = []
  for (const id of itemIds) {
    const { kind, item } = itemById(id)
    if (!item || !REVIEW_KINDS.has(kind)) continue
    enrollItem(id, kind)
    ids.push(id)
  }
  if (!ids.length) return 0
  const iso = now.toISOString()
  update((s) => {
    for (const id of ids) {
      const prefix = `${id}:`
      for (const [key, entry] of Object.entries(s.srs)) {
        if (!key.startsWith(prefix)) continue
        if (new Date(entry.card.due) > now) entry.card.due = iso
        delete entry.retired
      }
    }
  })
  return ids.length
}

/**
 * Save an attempt: best / last scores, pass date, retest date after a fail, the items seen
 * (next attempt avoids them), mistakes and pair stats. On a fail the weak items go into SRS.
 */
export function recordAttempt(testId, result, now = new Date()) {
  const test = testsById[testId]
  if (!test || !result) return
  const at = now.toISOString()
  update((s) => {
    const prev = s.progress.tests[testId] || {}
    const rec = {
      ...prev,
      attempts: (prev.attempts || 0) + 1,
      best: Math.max(prev.best || 0, result.total || 0),
      lastScore: result.total || 0,
      subs: result.subs || {},
      lastAt: at,
      firstAt: prev.firstAt || at,
      passedAt: prev.passedAt || null,
      retestAt: prev.retestAt || null,
      softUnlocked: Boolean(prev.softUnlocked),
      fails: prev.fails || 0,
      seenItemIds: result.seenItemIds || [],
      history: [
        ...(Array.isArray(prev.history) ? prev.history : []),
        { at, total: result.total || 0, subs: result.subs || {}, passed: Boolean(result.passed), skipped: result.skipped || 0 },
      ].slice(-20),
    }
    if (result.passed) {
      rec.passedAt = prev.passedAt || at
      rec.retestAt = null
    } else if (!prev.passedAt) {
      rec.fails += 1
      rec.retestAt = new Date(now.getTime() + (test.retestDays ?? 3) * DAY_MS).toISOString()
    }
    s.progress.tests[testId] = rec

    const ts = now.getTime()
    for (const d of result.details || []) {
      if (d.status === 'wrong') s.mistakes.push({ itemId: d.itemId, tag: 'gate', lessonId: null, ts })
    }
    if (s.mistakes.length > 500) s.mistakes.splice(0, s.mistakes.length - 500)
  })
  for (const d of result.details || []) {
    if (d.status !== 'skipped' && d.itemId?.startsWith('pair_')) recordPairAnswer(d.itemId, d.status === 'ok')
  }
  if (!result.passed) reviewWeakItems(result.weakItemIds || [], now)
}

/** Where the learner stands with a test. `best` is null before the first attempt. */
export function testStatus(testId, progress = getState().progress, now = new Date()) {
  const test = testsById[testId]
  const rec = progress?.tests?.[testId] || {}
  const attempts = rec.attempts || 0
  const passed = Boolean(rec.passedAt)
  const retestAt = rec.retestAt ? new Date(rec.retestAt) : null
  const canRetestAt = !passed && retestAt && retestAt > now ? retestAt : null
  const fails = rec.fails ?? (passed ? 0 : attempts)
  const firstAt = rec.firstAt ? new Date(rec.firstAt) : null
  const daysSinceFirst = firstAt ? (now - firstAt) / DAY_MS : 0
  const softUnlocked = Boolean(rec.softUnlocked)
  const rule = test?.softUnlock
  const canSoftUnlock =
    Boolean(rule) && !passed && !softUnlocked && fails >= rule.fails && daysSinceFirst >= rule.days
  return {
    attempts,
    best: attempts ? (rec.best ?? 0) : null,
    lastScore: attempts ? (rec.lastScore ?? null) : null,
    subs: rec.subs || {},
    passed,
    passedAt: rec.passedAt || null,
    lastAt: rec.lastAt || null,
    retestAt,
    canRetestAt,
    fails,
    canSoftUnlock,
    softUnlocked,
    softUnlockAt: rule && firstAt ? new Date(firstAt.getTime() + rule.days * DAY_MS) : null,
  }
}

/** Continue without passing (after enough attempts and days). Returns whether it took effect. */
export function softUnlock(testId, now = new Date()) {
  if (!testStatus(testId, getState().progress, now).canSoftUnlock) return false
  update((s) => {
    const rec = s.progress.tests[testId] || {}
    s.progress.tests[testId] = { ...rec, softUnlocked: true, softUnlockedAt: now.toISOString() }
  })
  return true
}


/** Short Chinese date for retest / unlock dates: "12 月 8 日 09:05". */
export function formatGateDate(date) {
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${hh}:${mm}`
}
