// Mistakes book (#/mistakes, docs/ROADMAP.md: 错题本). Mistakes are stored by storage.recordMistake as
// [{ itemId, tag, lessonId, ts, clearedAt? }] (newest last). This module groups them by category
// (content/README.md, "M3a additions > Mistake tags", "M3b additions > Mistake / grammar tags" and
// "M4a additions > Mistake / grammar tags added for S3"), resolves each to something showable and
// pushes SRS items back into review.
// Stage gates and S3 unit quizzes (lib/gates.recordAttempt) record every wrong question as
// { itemId, tag: 'gate' }: SRS items (words, phrases, chunks, irregular verbs) show as items; grammar-bank
// questions (s1g-…, s2g-…, s3g-…, q3g-…) and appropriateness questions (S3 gate s3a-…, quizzes q3a-…)
// show as exercises the learner can redo here, filed under their own tag. Other gate questions
// (listening dialogues, reading passages, the S3 email and speaking) need their audio / passage / a
// whole text and are skipped.
import { isValidAppropriate } from './appropriate'
import {
  allLessonsById,
  exercisesById,
  FACES,
  itemById,
  quizBank,
  quizzes,
  s1TestBank,
  s2TestBank,
  s3TestBank,
  testsById,
} from '../content'
import { enrollItem } from './learning'
import { irrPastSound, State } from './srs'
import { getState, update } from './storage'

const DAY_MS = 24 * 60 * 60 * 1000
/** pushDueMistakes runs at most this often … */
export const PUSH_EVERY_MS = 3 * DAY_MS
/** … and only for mistakes this recent. */
export const PUSH_WINDOW_MS = 30 * DAY_MS

/** Categories in display order. */
export const CATEGORIES = [
  { id: 'third', zh: '三单', descZh: '第三人称单数：he / she / it 后面的动词加 -s，does / has。' },
  {
    id: 'tense',
    zh: '时态与过去式',
    descZh: '现在、正在、过去，用哪个时态，动词怎么变；did 问句和 didn\'t 否定句；过去进行时 was / were doing 和 when / while。',
  },
  { id: 'future', zh: '将来时', descZh: 'be going to、will，用现在进行时说已经定好的安排；后面的动词用原形。' },
  { id: 'article', zh: '冠词', descZh: 'a / an / the 用不用、用哪个。' },
  { id: 'order', zh: '语序', descZh: '词放在句子里的位置，比如频率副词、时间和地点、问句的顺序。' },
  { id: 'question', zh: '问句', descZh: '完整的问句怎么问：助动词放在前面，Who called you? 这种问主语的问句，Don\'t you…? 怎么回答。' },
  { id: 'prep', zh: '介词', descZh: 'in / on / at / to 这类小词。' },
  { id: 'count', zh: '可数与数量', descZh: '可数和不可数、复数，some / any / a lot of，How much / How many，a bottle of。' },
  { id: 'compare', zh: '比较', descZh: '比较级、最高级、as … as，one / ones。' },
  { id: 'pronoun', zh: '代词与所有格', descZh: 'he / she，me / him / her / us / them，Ben\'s、whose。' },
  {
    id: 'pattern',
    zh: '动词搭配',
    descZh: 'like doing、want to do、feel + 形容词，put on / take off 这类动词短语，make a decision、take a photo 这类固定搭配。',
  },
  { id: 'modal', zh: '情态动词', descZh: 'should、must、have to、don\'t have to、could：意思有什么不同，后面跟动词原形。' },
  {
    id: 'connector',
    zh: '连词和从句',
    descZh:
      'and / but / because / so，first / then / after that / finally；把两句合成一句：if 条件句（If it rains, we\'ll stay home.），who / which / that 引导的从句。',
  },
  { id: 'polite', zh: '礼貌表达', descZh: 'I\'d like…、Would you like…?、Could you…?、Could I…?' },
  { id: 'register', zh: '得体表达', descZh: '同一个意思，哪种说法得体，哪种生硬或不合适：打电话、邀请、请求、拒绝。' },
  { id: 'grammar', zh: '其他语法', descZh: 'be 动词、there be、can、this / that、特殊疑问句、祈使句、形容词和 -ly 副词等。' },
  { id: 'pron', zh: '发音', descZh: '字母音、拼读、容易混的音。' },
  { id: 'vocab', zh: '词汇与语块', descZh: '单词和整句语块的意思、拼写。' },
  { id: 'listen', zh: '听写与听力', descZh: '听音选意、听写句子。' },
  { id: 'reading', zh: '阅读理解', descZh: '读物和小故事后面的问题。' },
  { id: 'other', zh: '其他', descZh: '没有归到上面几类的题。' },
]
export const categoriesById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))

/** Exercise / content tags → category. `a-an` counts as article (content/README.md). */
const TAG_CATEGORY = {
  'third-person-s': 'third',
  'do-does': 'third',
  'have-has': 'third',
  tense: 'tense',
  past: 'tense',
  did: 'tense',
  'present-simple': 'tense',
  'present-continuous': 'tense',
  article: 'article',
  'a-an': 'article',
  'word-order': 'order',
  frequency: 'order',
  prep: 'prep',
  countable: 'count',
  'some-any': 'count',
  plural: 'count',
  'object-pron': 'pronoun',
  possessive: 'pronoun',
  'he-she': 'pronoun',
  'verb-pattern': 'pattern',
  'phrasal-verb': 'pattern',
  connector: 'connector',
  'and-but': 'connector',
  polite: 'polite',
  // S3 (README "M4a additions > Mistake / grammar tags added for S3"). The syllabus files
  // when / while with past-continuous and one / ones with comparison. if / who / which / that clauses
  // join the S2 connectors (连词和从句): both are what sentence combining practises.
  future: 'future',
  comparison: 'compare',
  modal: 'modal',
  'past-continuous': 'tense',
  adverb: 'grammar',
  question: 'question',
  'negative-question': 'question',
  conditional: 'connector',
  relative: 'connector',
  register: 'register',
  collocation: 'pattern',
  be: 'grammar',
  'there-be': 'grammar',
  can: 'grammar',
  'this-that': 'grammar',
  wh: 'grammar',
  imperative: 'grammar',
  adjective: 'grammar',
  pron: 'pron',
  phonics: 'pron',
  pair: 'pron',
  'letter-sound': 'pron',
  vocab: 'vocab',
  chunk: 'vocab',
  time: 'vocab',
  number: 'vocab',
  price: 'vocab',
  personal: 'vocab',
  'sight-flash': 'vocab',
  listening: 'listen',
  dictation: 'listen',
  listenPick: 'listen',
  reading: 'reading',
  // Untagged lesson exercises are recorded with their type as the tag.
  builder: 'order',
  matching: 'vocab',
  transform: 'grammar',
  combine: 'connector',
  appropriate: 'register',
}

/** When the tag says nothing about the skill (review, gate, choice, cloze, …): go by the SRS item kind. */
const KIND_CATEGORY = {
  letter: 'pron',
  word: 'pron',
  pair: 'pron',
  irr: 'tense',
  lex: 'vocab',
  chunk: 'vocab',
  sight: 'vocab',
  rw: 'vocab',
}

/**
 * Category id for one mistake record. `kind` is the SRS item kind, if the mistake is an item;
 * `ownTag` the tag of the exercise itself, used when the record's tag says nothing (a gate miss is
 * recorded with tag 'gate'; its bank question keeps its grammar tag).
 */
export function categoryOf(tag, kind = null, ownTag = null) {
  if (tag && TAG_CATEGORY[tag]) return TAG_CATEGORY[tag]
  if (ownTag && TAG_CATEGORY[ownTag]) return TAG_CATEGORY[ownTag]
  if (kind && KIND_CATEGORY[kind]) return KIND_CATEGORY[kind]
  return 'other'
}

const validChoice = (x) =>
  Array.isArray(x.options) && x.options.length >= 2 && Number.isInteger(x.answer) && x.options[x.answer] != null

/** The unit quiz that draws from a quiz-bank item (`unit`), e.g. quiz_s3_u1. */
function quizIdOf(x, stage = 3) {
  return quizzes.find((q) => q.stage === stage && q.unit === x?.unit)?.id || `quiz_s${stage}_u${x?.unit}`
}

/**
 * Gate and unit-quiz bank questions by id, as exercises ExerciseRenderer can show: grammar
 * (content/tests/s1-bank.json, s2-grammar-bank.json, s3-grammar-bank.json, quiz-s3-bank-uN.json) as
 * choice { prompt, options, answer } or cloze { sentence, answers, options? }, and appropriateness
 * questions (s3-grammar-bank.json and quiz-s3-bank-uN.json `appropriate`, type appropriate), plus gateId
 * (the gate or quiz id). Only well-formed ones (a broken item is skipped, not shown).
 */
const gateExercises = (() => {
  const out = {}
  const add = (list, gateIdOf, type = null) => {
    for (const x of Array.isArray(list) ? list : []) {
      if (!x?.id || out[x.id]) continue
      const ex = type && !x.type ? { ...x, type } : x
      const ok =
        (ex.type === 'choice' && ex.prompt && validChoice(ex)) ||
        (ex.type === 'cloze' && /_{2,}/.test(ex.sentence || '') && Array.isArray(ex.answers) && ex.answers.length > 0) ||
        (ex.type === 'appropriate' && isValidAppropriate(ex.options))
      if (ok) out[x.id] = { ...ex, gateId: gateIdOf(x) }
    }
  }
  add(s1TestBank?.grammar, () => 'test_s1')
  add(s2TestBank?.grammar, () => 'test_s2')
  // S3 gate (README "M4b additions"): grammar items and its own appropriateness items (s3a-…).
  add(s3TestBank?.grammar, () => 'test_s3')
  add(s3TestBank?.appropriate, () => 'test_s3', 'appropriate')
  add(quizBank?.grammar, (x) => quizIdOf(x))
  add(quizBank?.appropriate, (x) => quizIdOf(x), 'appropriate')
  return out
})()

/**
 * What a mistake points at: an SRS item ({ type: 'item', kind, item }), a lesson exercise or a gate
 * grammar question ({ type: 'exercise', exercise }), or null (content that no longer exists, other
 * gate questions: skipped).
 */
export function resolveMistake(itemId) {
  if (typeof itemId !== 'string' || !itemId) return null
  const { kind, item } = itemById(itemId)
  if (item && FACES[kind]) return { type: 'item', kind, item }
  const exercise = exercisesById[itemId] || gateExercises[itemId]
  if (exercise) return { type: 'exercise', exercise }
  return null
}

/** Is this gate-bank exercise from a unit quiz (not a stage gate)? */
export function isQuizExercise(exercise) {
  const id = exercise?.gateId
  if (!id) return false
  const test = testsById[id]
  return test ? test.kind === 'quiz' : id.startsWith('quiz_')
}

/** 「S2 关卡」 / 「S3 第 1 单元小测」 for a gate or quiz question's exercise, or null. */
export function gateLabel(exercise) {
  const id = exercise?.gateId
  if (!id) return null
  const test = testsById[id]
  if (isQuizExercise(exercise)) return test?.titleZh || '单元小测'
  return test?.stage != null ? `S${test.stage} 关卡` : '关卡'
}

/** Where an exercise in the book comes from: 关卡题 / 小测题 / 题目 (a lesson exercise). */
export function sourceZh(exercise) {
  if (!exercise?.gateId) return '题目'
  return isQuizExercise(exercise) ? '小测题' : '关卡题'
}

/**
 * Has the learner got this item right in review since `sinceTs`? True when one of its cards was
 * reviewed after the mistake and is now in the Review state, and no card reviewed after the mistake
 * is still in Learning / Relearning. The face that was missed (iv_buy:spell, rated Again) sits in
 * Relearning until it is answered right, so a correct answer on another face (iv_buy:listen) does not
 * clear the mistake on its own.
 */
export function recoveredInSrs(itemId, sinceTs, srs = getState().srs) {
  const prefix = `${itemId}:`
  let right = false
  for (const [key, entry] of Object.entries(srs || {})) {
    if (!key.startsWith(prefix)) continue
    const last = entry?.card?.last_review ? new Date(entry.card.last_review).getTime() : 0
    if (last <= sinceTs) continue
    const state = entry.card.state
    if (state === State.Learning || state === State.Relearning) return false
    if (state === State.Review) right = true
  }
  return right
}

/** Is any card of the item due now (so it is already in today's review)? */
export function isDueNow(itemId, srs = getState().srs, now = new Date()) {
  const prefix = `${itemId}:`
  return Object.entries(srs || {}).some(
    ([key, entry]) => key.startsWith(prefix) && !entry.retired && new Date(entry.card?.due) <= now,
  )
}

export function isEnrolledIn(itemId, srs = getState().srs) {
  const prefix = `${itemId}:`
  return Object.keys(srs || {}).some((k) => k.startsWith(prefix))
}

/**
 * Group mistake records into book entries: one entry per item / exercise, newest first, in the
 * category most of its mistakes fall into (ties: the newest). Unknown ids are skipped quietly.
 * Entry: { key, itemId, category, type: 'item'|'exercise', kind?, item?, exercise?, count,
 *          firstTs, lastTs, lessonId, tags, cleared: false | 'redo' | 'review', clearedAt }
 * @returns {{ entries: object[], byCategory: Record<string, object[]> }}
 */
export function groupMistakes(mistakes = getState().mistakes, srs = getState().srs) {
  const byId = new Map()
  for (const m of Array.isArray(mistakes) ? mistakes : []) {
    if (!m || typeof m !== 'object') continue
    const resolved = resolveMistake(m.itemId)
    if (!resolved) continue
    const ts = Number(m.ts) || 0
    let e = byId.get(m.itemId)
    if (!e) {
      e = {
        key: m.itemId,
        itemId: m.itemId,
        type: resolved.type,
        kind: resolved.kind || null,
        item: resolved.item || null,
        exercise: resolved.exercise || null,
        count: 0,
        firstTs: ts,
        lastTs: ts,
        lessonId: null,
        tags: [],
        catVotes: {},
        unclearedLastTs: 0,
        uncleared: 0,
        clearedAt: 0,
      }
      byId.set(m.itemId, e)
    }
    e.count += 1
    e.firstTs = Math.min(e.firstTs, ts)
    if (ts >= e.lastTs) {
      e.lastTs = ts
      e.lessonId = m.lessonId || e.lessonId
    }
    if (!e.lessonId && m.lessonId) e.lessonId = m.lessonId
    if (m.tag && !e.tags.includes(m.tag)) e.tags.push(m.tag)
    // An untagged quiz appropriateness question still files under 得体表达 (its type; choice / cloze map to nothing).
    const cat = categoryOf(m.tag, e.kind, e.exercise?.tag || e.exercise?.type)
    const vote = (e.catVotes[cat] = e.catVotes[cat] || { n: 0, ts: 0 })
    vote.n += 1
    vote.ts = Math.max(vote.ts, ts)
    if (m.clearedAt) e.clearedAt = Math.max(e.clearedAt, Number(m.clearedAt) || 0)
    else {
      e.uncleared += 1
      e.unclearedLastTs = Math.max(e.unclearedLastTs, ts)
    }
  }

  const entries = []
  for (const e of byId.values()) {
    const [category] = Object.entries(e.catVotes).sort((a, b) => b[1].n - a[1].n || b[1].ts - a[1].ts)[0]
    let cleared = false
    if (!e.uncleared) cleared = 'redo'
    else if (e.type === 'item' && recoveredInSrs(e.itemId, e.unclearedLastTs, srs)) cleared = 'review'
    if (!e.lessonId && e.exercise) e.lessonId = e.exercise.lessonId
    entries.push({
      key: e.key,
      itemId: e.itemId,
      type: e.type,
      kind: e.kind,
      item: e.item,
      exercise: e.exercise,
      count: e.count,
      firstTs: e.firstTs,
      lastTs: e.lastTs,
      lessonId: e.lessonId,
      tags: e.tags,
      clearedAt: e.clearedAt,
      category,
      cleared,
    })
  }
  entries.sort((a, b) => b.lastTs - a.lastTs)

  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c.id, []]))
  for (const e of entries) byCategory[e.category].push(e)
  return { entries, byCategory }
}

/** Mark every mistake record of this item / exercise up to `now` as cleared (a correct redo). */
export function markCleared(itemId, now = new Date()) {
  const t = now.getTime()
  update((s) => {
    for (const m of s.mistakes) {
      if (m && m.itemId === itemId && !m.clearedAt && (Number(m.ts) || 0) <= t) m.clearedAt = t
    }
  })
}

/** Make every card of these items due now (un-retiring them); returns the ids changed. Inside update(). */
function makeDue(s, itemIds, now) {
  const iso = now.toISOString()
  const changed = new Set()
  const wanted = new Set(itemIds)
  for (const [key, entry] of Object.entries(s.srs)) {
    const itemId = key.slice(0, key.lastIndexOf(':'))
    if (!wanted.has(itemId) || !entry?.card) continue
    if (new Date(entry.card.due) > now || entry.retired) {
      entry.card.due = iso
      delete entry.retired
      changed.add(itemId)
    }
  }
  return changed
}

/**
 * 推回复习: put these SRS items into today's review. Enrolled items get every card due now;
 * items not enrolled yet are enrolled (new cards are due at once).
 * @returns {{ pushed: number, enrolled: number }} items made due / newly enrolled
 */
export function pushToReview(itemIds, now = new Date()) {
  const ids = [...new Set(itemIds)].filter((id) => {
    const r = resolveMistake(id)
    return r?.type === 'item'
  })
  const srs = getState().srs
  const fresh = ids.filter((id) => !isEnrolledIn(id, srs))
  const known = ids.filter((id) => isEnrolledIn(id, srs))
  let enrolled = 0
  for (const id of fresh) {
    if (enrollItem(id, itemById(id).kind)) enrolled += 1
  }
  let pushed = 0
  if (known.length) {
    update((s) => {
      pushed = makeDue(s, known, now).size
    })
  }
  return { pushed, enrolled }
}

/**
 * What pushDueMistakes(now) would do, without doing it: null when it ran less than 3 days ago,
 * otherwise the ids of enrolled items with uncleared mistakes from the last 30 days whose cards
 * are not all due already. Pure (reads the state only), so a page can show the count at render.
 */
export function duePushPreview(now = new Date(), state = getState()) {
  const t = now.getTime()
  const last = Date.parse(state.settings?.mistakesPushedAt || '')
  if (Number.isFinite(last) && t - last < PUSH_EVERY_MS && last <= t) return null
  const recent = (state.mistakes || []).filter((m) => m && !m.clearedAt && t - (Number(m.ts) || 0) <= PUSH_WINDOW_MS)
  const { entries } = groupMistakes(recent, state.srs)
  return entries
    .filter((e) => e.type === 'item' && !e.cleared && isEnrolledIn(e.itemId, state.srs))
    .filter((e) => !isFullyDue(e.itemId, state.srs, now))
    .map((e) => e.itemId)
}

/** Every live card of the item is due by `now` (nothing for makeDue to change). */
function isFullyDue(itemId, srs, now) {
  const prefix = `${itemId}:`
  return Object.entries(srs || {}).every(
    ([key, entry]) => !key.startsWith(prefix) || (!entry.retired && new Date(entry.card?.due) <= now),
  )
}

/**
 * 定期推回: at most once every 3 days, make the cards of items with mistakes from the last 30 days
 * that are not cleared yet (no correct redo, not answered right in review since) due now.
 * Only items already in SRS are touched; nothing is enrolled automatically.
 * Safe to call on every visit (Today, #/mistakes). Returns the number of items made due.
 */
export function pushDueMistakes(now = new Date()) {
  const ids = duePushPreview(now)
  if (!ids) return 0
  let pushed = 0
  update((s) => {
    if (ids.length) pushed = makeDue(s, ids, now).size
    s.settings.mistakesPushedAt = now.toISOString()
  })
  return pushed
}

/* ------------------------------------------------------------------ display helpers */

const STAGE_LABEL = { 1: 'S1', 2: 'S2', 3: 'S3' }

/** 「S1 · 认识新朋友」 / 「拼读 · 短元音 a …」 for a lesson id, or null. */
export function lessonLabel(lessonId) {
  const l = lessonId ? allLessonsById[lessonId] : null
  if (!l) return null
  return `${STAGE_LABEL[l.stage] || '拼读'} · ${l.titleZh}`
}

/** The question an exercise asked, short enough for a list. */
export function exercisePrompt(ex) {
  if (!ex) return ''
  switch (ex.type) {
    case 'choice':
      return ex.prompt || ex.promptAudio?.text || '选择题'
    case 'cloze':
      return ex.sentence || '填空题'
    case 'builder':
      return ex.zh ? `用英语说：${ex.zh}` : '句子积木'
    case 'matching':
      return ex.promptZh || '配对题'
    case 'dictation':
      return ex.hintZh ? `听写：${ex.hintZh}` : '听写：听一句话，把它写下来'
    case 'transform':
      return [ex.from, ex.instructionZh].filter(Boolean).join(' → ') || '句子变形'
    case 'combine': {
      const parts = (ex.parts || []).filter(Boolean).join(' ')
      return [parts, ex.instructionZh].filter(Boolean).join(' → ') || '句子合并'
    }
    case 'appropriate':
      return ex.situationZh || ex.prompt || '怎么说更得体'
    case 'listenPick':
      return '听音选意'
    default:
      return ex.prompt || ex.promptZh || '练习题'
  }
}

export const EXERCISE_TYPE_ZH = {
  choice: '选择',
  cloze: '填空',
  builder: '句子积木',
  matching: '配对',
  dictation: '听写',
  listenPick: '听音选意',
  transform: '句子变形',
  combine: '句子合并',
  appropriate: '得体表达',
}

export const KIND_ZH = {
  letter: '字母',
  word: '拼读词',
  pair: '易混音',
  chunk: '语块',
  sight: '高频词',
  lex: '单词',
  irr: '不规则动词',
  rw: '读物生词',
}

/** { en, zh, sub? , audio?, say?, audioLabel? } for an SRS item (audioLabel: the play button's label). */
export function itemDisplay(kind, item) {
  if (!item) return { en: '', zh: '' }
  switch (kind) {
    case 'letter':
      // The play button plays what the line names: the letter's sound (/æ/), not its name (A /eɪ/).
      return { en: `${item.upper} ${item.lower}`, zh: `字母音 ${item.sound}`, audio: item.audioSound, say: item.example?.en, audioLabel: `播放字母音 ${item.sound}` }
    case 'pair':
      return {
        en: `${item.a?.en} / ${item.b?.en}`,
        zh: item.focusZh || `${item.a?.zh} / ${item.b?.zh}`,
      }
    case 'irr': {
      // The past form's own sound (read → /red/ never plays the base recording).
      const past = irrPastSound(item)
      return { en: `${item.base} → ${item.past}`, zh: item.zh, audio: past.audio, say: past.say, audioLabel: `播放过去式 ${item.past}` }
    }
    default:
      return { en: item.en, zh: item.zh, audio: item.audio, say: item.say || item.en }
  }
}

/** 「今天」「昨天」「3 天前」「11 月 2 日」 */
export function whenZh(ts, now = new Date()) {
  if (!ts) return ''
  const d = new Date(ts)
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const days = Math.round((startOf(now) - startOf(d)) / DAY_MS)
  if (days <= 0) return '今天'
  if (days === 1) return '昨天'
  if (days < 7) return `${days} 天前`
  const md = `${d.getMonth() + 1} 月 ${d.getDate()} 日`
  return d.getFullYear() === now.getFullYear() ? md : `${d.getFullYear()} 年 ${md}`
}
