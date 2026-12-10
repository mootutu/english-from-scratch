// Gate tests (docs/ROADMAP.md, 关卡与补救; content/tests/*.json, content/README.md).
// Questions are drawn from content at run time, so every attempt is different. Each section's
// `skill` picks a generator: S0 uses letter-sound / phonics / pairs / chunk-meaning; S1 uses
// vocab (S1 lexicon + chunks) and grammar / listening / reading / writing (tests/s1-bank.json);
// S2 (README "M3b additions") uses vocab with `draw` (S1 + S2 items), grammar / reading / writing
// with `bank: "s2"` (tests/s2-*-bank.json), irregular (s2/irregular-verbs.json), dialogue and
// speaking. S3 unit quizzes (README "M4a additions > Unit quizzes", `kind: "quiz"`) use vocab with
// `draw: { s3Unit }`, grammar / dialogue with `bank: "quiz-s3"` filtered by the section's `unit`, and
// appropriate (which reply fits). The S3 gate (README "M4b additions > tests/s3.json") uses vocab with
// `draw: { s1, s2, s3 }`, grammar / appropriate / dialogue (section `rate`) / reading (`passages: 3`)
// with `bank: "s3"` (tests/s3-*-bank.json), email (one prompt of the production bank, scored by its
// 8-item checklist) and speaking (read aloud + situations, saved, not scored). Items seen in the last
// attempt are avoided where the pool allows.
//
//   buildTest(testId, state)            → { test, sections: [{ id, titleZh, skill, passSub, questions, passage?, passages?, dialogues? }] } | null
//   scoreTest(testId, built, answers)   → { total, subs, passed, weakItemIds, weakTags, writing, speaking?, ... }
//   recordAttempt(testId, result)       — writes progress.tests[testId]; on a fail (a quiz: always) also puts
//                                         the weak lex / chunk / letter / word / pair / irregular items into SRS, due now
//   testStatus(testId, progress)        → { attempts, best, passed, passedAt, canRetestAt, canSoftUnlock, softUnlocked, ... }
//                                         (works for unit quizzes too: they have no softUnlock rule, so canSoftUnlock is false)
//   softUnlock(testId)                  — continue to the next stage without passing (when allowed)
//   gateOpen(testId, progress)          → whether the learner may take this gate / quiz (its stage is open)
//   weakTagLinks(testId, tags)          → [{ tag, labelZh, cards: [grammar card], lessons: [S1/S2/S3 lesson] }]
//   isQuiz(testId) / quizForUnit(stage, unit) / quizzesForStage(stage)   unit-quiz lookups
//   quizStatus(quizId, progress, now)   → testStatus + { quiz, ready, offer, lit, unitLessonsLeft } (Today / Map)
//   offeredQuizzes(progress, now)       → the quizzes Today should offer now (ready, not passed, not waiting)
//   writingSentences(text) / scoreWriting(text, max)   the S1 writing section's per-sentence check
//   scoreEssay(text, q)                 the S2 writing section's word-based checks (0–5 points)
//   scoreEmail(value, q)                the S3 email's checklist: auto items (checkEmail) + ticked items (≥ minWords)
//   EMAIL_AUTO_ZH                       how the result names the auto checks
//
// Question shape (all questions):
//   { id, sectionId, skill, type, itemId, prompt,
//     sounds: [{ audio, fallbackText }]   every sound the question needs (silence check; [] = none)
//     answer, maxPoints? (default 1; 0 = recorded, not scored), tag?, seenId? (what "seen last time" records; default itemId) }
// Types:
//   listen-pick  listen: { audio, fallbackText }, options: [{ id, label }], answer = option id.
//                S0 letters / pairs / chunks; S1 vocab (hear a lex / chunk item, pick its Chinese
//                meaning; optionsZh) and listening (hear bank say||text by TTS; text shown on the result).
//   read-abc     (S0) word, options with audio, answer = option id
//   spell        (S0) word, distractors, answer = the spelling (letter tiles)
//   type-word    (S1 vocab) zh, pos, hint: { first, length }, answers: accepted spellings; typed
//   choice       (S1 grammar) prompt, options: [{ id, label }] (shuffled), answer = option id
//   cloze        (S1 grammar) sentence with ___, answers; options?: [{ id: label, label }] (tap mode,
//                the value is the label) else typed. Compared with lib/normalize answersMatch.
//   reading      (S1) prompt, options (shuffled), answer = option id; the passage { id, titleEn, titleZh?,
//                sentences } is on the section (`section.passage`), seenId = passage id. With
//                `passages: n` (S2) the section has `passages: [...]` and each question its `passageId`.
//   writing      (S1) promptZh, checklistZh, anchors, sentences (5), maxPoints (5); value = { text, self }
//                with self = 'fail' | 'pass' | 'good' (the self-assessment, recorded, not scored)
//   irregular    (S2) kind 'past' (base + zh shown, type the past form) or 'cloze' (the verb's example
//                sentence with the past form gapped: sentence "I ___ (buy) a coffee …", sentenceZh);
//                answers: [past], typed, case-insensitive; itemId = iv_ id, tag 'past'
//   dialogue-choice / dialogue-cloze   (S2 listening) dialogueId (the dialogue { id, titleZh, lines } is in
//                `section.dialogues`), prompt (Chinese question) + options, or sentence + answers (typed);
//                sounds = the dialogue's lines; seenId = dialogue id
//   speaking     (S2) promptZh, count, hintsZh, checklistZh, sample { en: [], zh: [], noteZh }; maxPoints 0;
//                value = { self, checks: [index ticked], recorded, seconds, mode: 'record' | 'aloud' | 'none' }
//   essay        (S2 writing) promptZh, titleEn, checklistZh, anchors, minWords, targetWords, maxWords,
//                maxPoints (5); value = { text, self }; points = scoreEssay(text, q).points
//   choose-phrase (S3 quiz vocab) zh, pos, options: [{ id, label }] (3 English phrases of the unit,
//                shuffled), answer = option id (the phrase's lx_ id)
//   appropriate  (S3 quiz) situationZh, line (the other person's English line, or null), prompt,
//                options: [{ id, label, level: 'good' | 'blunt' | 'wrong', noteZh }] (shuffled),
//                answer = the good option's id; itemId = the bank item (q3a-…), tag (default register)
//   email        (S3 gate writing) promptId (seenId), kind 'invite' | 'reply', titleEn, titleZh, prompt,
//                email { to, subject, requireSubject }, incoming { from, subject, body: [lines] } | null,
//                anchors, parts | null, checklist: [{ id, zh, auto: 'greeting' | … | null }], minWords,
//                targetWords, maxWords, maxPoints (checklist length, 8); value = { subject, text,
//                ticks: [ids of the items the learner ticked], self: 'fail' | 'pass' | 'good' | null };
//                points = scoreEmail(value, q).points (auto items decided by checkEmail, never by ticks;
//                ticked items count only when the email has minWords words)
//   read-aloud   (S3 gate speaking) en, zh, say, focusZh, index / of; maxPoints 0; seenId = readAloud id;
//                value = { mode: 'speech', heard, score, ok } (speech recognition, lib/roleplay matchSpoken)
//                | { mode: 'self', self: 'good' | 'ok' | 'hard' } (recorded or read aloud, self-checked)
//                | { mode: 'none' } (skipped)
//   situation    (S3 gate speaking) situationZh, line (the other person's English, or null), hintsZh,
//                checklistZh, sample { en, zh }; maxPoints 0; seenId = situation id;
//                value = { recorded, seconds, checks: [index ticked], mode: 'record' | 'aloud' | 'none' }
// Answers: { [questionId]: { value } | { skipped: true } | { draft } }. Skipped questions (nothing
// could be heard on this device) are left out of every score; a draft (unfinished writing) is not
// an answer. Other keys (the dialogue play counts, "plays:<dialogueId>") are ignored here.
// Scoring: points / max points over scored questions (1 point each; writing up to maxPoints: one per
// sentence among the first 5 that passes lib/writingCheck, has at least 2 words and isn't a repeat;
// essay: one per check passed). Questions with maxPoints 0 (speaking) are recorded, never scored.
// passed = total >= passTotal, every passSub met, and at least 60% of the questions scored.
import {
  chunks,
  grammarById,
  irregularVerbs,
  itemById,
  lessons,
  letters,
  pairs,
  quizBank,
  quizzes,
  s1Chunks,
  s1Lessons,
  s1Lexicon,
  s1TestBank,
  s2Chunks,
  s2Lessons,
  s2LessonsById,
  s2Lexicon,
  s2TestBank,
  s3Chunks,
  s3TestBank,
  s3Lessons,
  s3LessonsById,
  s3Lexicon,
  testsById,
  wordsById,
} from '../content'
import { hasRecording } from './audio'
import { meaningZh } from './compare'
import { enrollItem, recordPairAnswer, s1Unlocked, s2Unlocked, s3Unlocked } from './learning'
import { letterOptions, letterSoundPrompt, shuffle } from './letterQuiz'
import { answersMatch } from './normalize'
import { getState, update } from './storage'
import { EMAIL_AUTO_KINDS, checkEssay, checkWriting, emailAutoChecks } from './writingCheck'

const DAY_MS = 24 * 60 * 60 * 1000
/** Dialogue speed in the S3 unit quizzes (README "M4a additions": S3 dialogues play at 0.9–1.0). */
const S3_DIALOGUE_RATE = 0.9
/** Below this share of scored questions the result can't count as a pass (too much was skipped). */
const MIN_SCORED_SHARE = 0.6
/** S0 chunk scenes the gate asks about. */
const CHUNK_SCENES = ['greet', 'rescue', 'polite', 'yesno']
/** Kinds the weak-item review may enroll (irr: S2 irregular verbs). */
const REVIEW_KINDS = new Set(['letter', 'word', 'pair', 'chunk', 'lex', 'irr'])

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

/* ------------------------------------------------------------------ S1 generators */

/** Chinese meaning keys: two options clash when the whole meaning or its first sense match. */
const zhKeys = (zh) => {
  const strip = (x) => String(x || '').replace(/[\s，。？！、；：,.?!;:…“”"'（）()]/g, '')
  return [strip(zh), strip(String(zh || '').split(/[；;]/)[0])].filter(Boolean)
}
const zhClash = (a, b) => zhKeys(a).some((k) => zhKeys(b).includes(k))

/** Words that sound the same: hearing one, the other's meaning would also be right. */
const HOMOPHONES = [
  ['two', 'too', 'to'],
  ['four', 'for'],
  ['eight', 'ate'],
  ['one', 'won'],
  ['hour', 'our'],
  ['i', 'eye'],
  ['right', 'write'],
  ['there', 'their', "they're"],
  ['here', 'hear'],
  ['son', 'sun'],
  ['meet', 'meat'],
  ['buy', 'by', 'bye'],
  ['no', 'know'],
  ['new', 'knew'],
  ['see', 'sea'],
  ['week', 'weak'],
  ['wear', 'where'],
  ['pair', 'pear'],
  ['tea', 't'],
  ['be', 'bee'],
  ['hi', 'high'],
  ['its', "it's"],
  ['whose', "who's"],
  ['your', "you're"],
]
const homophoneOf = {}
for (const group of HOMOPHONES) for (const w of group) homophoneOf[soundKey(w)] = group.map(soundKey)
const soundsAlike = (a, b) => {
  const x = soundKey(a)
  const y = soundKey(b)
  return x === y || Boolean(homophoneOf[x]?.includes(y))
}

const s1Items = [...s1Lexicon, ...s1Chunks]
const kindOf = (id) => (id.startsWith('ch_') ? 'chunk' : 'lex')
const isSingleWord = (w) => /^[A-Za-z]{3,}$/.test(w.en || '') && !w.say
/**
 * The Chinese meaning as the vocab questions show it. For words, notes in brackets with English in
 * them are dropped (学习（三单 studies）→ 学习): they would give the answer away. Chunk notes stay
 * (是的。（回答 Do you…?）tells two answers apart). Options are compared on this label too.
 */
const shownZh = (x) => (kindOf(x.id) === 'lex' ? meaningZh(x.zh) : x.zh)

/**
 * Three meaning distractors: same kind (and same theme for words) first, all meanings different.
 * `lex` / `items` are the words and words + chunks to draw from (S1 by default; the S2 gate passes
 * every S1 and taught S2 item).
 */
function meaningDistractors(target, lex = s1Lexicon, items = s1Items) {
  const ok = (x) => x.id !== target.id && x.zh && !soundsAlike(x.en, target.en)
  const zh = (x) => shownZh(x)
  const kind = kindOf(target.id)
  const sameTheme = shuffle(lex.filter((x) => ok(x) && kind === 'lex' && x.theme && x.theme === target.theme))
  const sameKind = shuffle(items.filter((x) => ok(x) && kindOf(x.id) === kind))
  const any = shuffle(items.filter(ok))
  const out = []
  for (const x of [...sameTheme, ...sameKind, ...any]) {
    if (out.length >= 3) break
    if (zhClash(zh(x), zh(target)) || out.some((o) => o.id === x.id || zhClash(zh(o), zh(x)) || soundsAlike(o.en, x.en))) continue
    out.push(x)
  }
  return out
}

/** Every spelling the "type the word" question accepts: words with the same meaning and first letter. */
function acceptedSpellings(target, lex = s1Lexicon) {
  const first = target.en[0].toLowerCase()
  const same = lex.filter(
    (x) =>
      isSingleWord(x) && x.en[0].toLowerCase() === first && x.en.length === target.en.length && zhClash(shownZh(x), shownZh(target)),
  )
  return [...new Set([target.en, ...same.map((x) => x.en)])]
}

function vocabQuestions(section, seen) {
  if (section.draw?.s3Unit != null) return vocabUnitQuestions(section, seen)
  if (section.draw?.s3) return vocabS3DrawQuestions(section, seen)
  if (section.draw) return vocabDrawQuestions(section, seen)
  const spellCount = Math.round(section.count / 3)
  const listenCount = section.count - spellCount
  const key = (x) => x.id
  const spellPool = s1Lexicon.filter(isSingleWord)
  const spellItems = pickFresh(spellPool, spellCount, seen, key, `${section.id} (type the word)`)
  const taken = new Set(spellItems.map(key))
  const listenPool = s1Items.filter((x) => x.zh && !taken.has(x.id) && meaningDistractors(x).length === 3)
  const listenItems = pickFresh(listenPool, listenCount, seen, key, `${section.id} (listen, pick the meaning)`)

  const listen = listenItems.map((x) => {
    const sound = { audio: x.audio || null, fallbackText: x.say || x.en }
    return {
      sectionId: section.id,
      skill: section.skill,
      type: 'listen-pick',
      itemId: x.id,
      prompt: kindOf(x.id) === 'chunk' ? '听这句英语，选出它的意思。' : '听这个词，选出它的意思。',
      listen: sound,
      sounds: [sound],
      optionsZh: true,
      options: shuffle([x, ...meaningDistractors(x)]).map((o) => ({ id: o.id, label: shownZh(o) })),
      answer: x.id,
    }
  })
  const spell = spellItems.map((w) => ({
    sectionId: section.id,
    skill: section.skill,
    type: 'type-word',
    itemId: w.id,
    prompt: '看中文意思，写出这个英语单词。',
    zh: shownZh(w),
    pos: w.pos || null,
    hint: { first: w.en[0], length: w.en.length },
    sounds: [],
    answers: acceptedSpellings(w),
    answer: w.en,
  }))
  // Two listening questions, then one to type.
  const mixed = []
  let li = 0
  let si = 0
  while (li < listen.length || si < spell.length) {
    for (let k = 0; k < 2 && li < listen.length; k += 1) mixed.push(listen[(li += 1) - 1])
    if (si < spell.length) mixed.push(spell[(si += 1) - 1])
  }
  return mixed.map((q, i) => ({ id: `${section.id}-${i + 1}`, ...q }))
}

/** S2 words and chunks whose lesson exists (the gate never asks about a lesson not written yet). */
const taughtS2 = (list) => list.filter((x) => x?.id && s2LessonsById[x.lessonId])

/**
 * Vocab with `draw: { s1, s2 }` (S2 gate): `s1` questions on S1 items and `s2` on S2 items, each part
 * a third typed spelling and the rest listen-pick, meanings drawn from every S1 + taught S2 item.
 * An English word or chunk is asked at most once per attempt.
 */
function vocabDrawQuestions(section, seen) {
  const s2Lex = taughtS2(s2Lexicon)
  const s2Ch = taughtS2(s2Chunks)
  const allLex = [...s1Lexicon, ...s2Lex]
  const allItems = [...allLex, ...s1Chunks, ...s2Ch]
  const key = (x) => x.id
  const usedEn = new Set()
  const fresh = (x) => !usedEn.has(soundKey(x.en))
  const listen = []
  const spell = []
  const parts = [
    { stage: 's1', n: section.draw.s1 || 0, lex: s1Lexicon, chunks: s1Chunks },
    { stage: 's2', n: section.draw.s2 || 0, lex: s2Lex, chunks: s2Ch },
  ]
  for (const part of parts) {
    if (!part.n) continue
    const spellCount = Math.round(part.n / 3)
    const listenCount = part.n - spellCount
    const spellPool = part.lex.filter((x) => isSingleWord(x) && fresh(x))
    const spellItems = pickFresh(spellPool, spellCount, seen, key, `${section.id} (${part.stage}, type the word)`)
    for (const x of spellItems) usedEn.add(soundKey(x.en))
    const taken = new Set(spellItems.map(key))
    const listenPool = [...part.lex, ...part.chunks].filter(
      (x) => x.zh && x.en && !taken.has(x.id) && fresh(x) && meaningDistractors(x, allLex, allItems).length === 3,
    )
    const listenItems = pickFresh(listenPool, listenCount, seen, key, `${section.id} (${part.stage}, listen, pick the meaning)`)
    for (const x of listenItems) usedEn.add(soundKey(x.en))
    for (const x of listenItems) {
      const sound = { audio: x.audio || null, fallbackText: x.say || x.en }
      listen.push({
        sectionId: section.id,
        skill: section.skill,
        type: 'listen-pick',
        itemId: x.id,
        prompt: kindOf(x.id) === 'chunk' ? '听这句英语，选出它的意思。' : '听这个词，选出它的意思。',
        listen: sound,
        sounds: [sound],
        optionsZh: true,
        options: shuffle([x, ...meaningDistractors(x, allLex, allItems)]).map((o) => ({ id: o.id, label: shownZh(o) })),
        answer: x.id,
      })
    }
    for (const w of spellItems) {
      spell.push({
        sectionId: section.id,
        skill: section.skill,
        type: 'type-word',
        itemId: w.id,
        prompt: '看中文意思，写出这个英语单词。',
        zh: shownZh(w),
        pos: w.pos || null,
        hint: { first: w.en[0], length: w.en.length },
        sounds: [],
        answers: acceptedSpellings(w, allLex),
        answer: w.en,
      })
    }
  }
  // S1 and S2 mixed; two listening questions, then one to type.
  const l = shuffle(listen)
  const t = shuffle(spell)
  const mixed = []
  while (l.length || t.length) {
    mixed.push(...l.splice(0, 2))
    if (t.length) mixed.push(t.shift())
  }
  return mixed.map((q, i) => ({ id: `${section.id}-${i + 1}`, ...q }))
}

/**
 * Pick `count` items spread over their tags: one fresh item per tag in turn, then (when the
 * fresh ones run out) items seen last time, then repeats if the pool is smaller than `count`.
 */
function pickBalanced(pool, count, seen, label) {
  logPool(label, pool.length, count)
  const tags = shuffle([...new Set(pool.map((x) => x.tag))])
  const out = []
  for (const wantSeen of [false, true]) {
    const lists = tags.map((t) => shuffle(pool.filter((x) => x.tag === t && seen.has(x.id) === wantSeen)))
    for (let round = 0; out.length < count && lists.some((l) => l.length > round); round += 1) {
      for (const l of lists) if (out.length < count && l[round]) out.push(l[round])
    }
  }
  while (out.length < count && pool.length) out.push(...shuffle(pool).slice(0, count - out.length))
  return spreadOut(shuffle(out), (x) => x.tag)
}

/**
 * The question bank a section draws from: tests/s1-bank.json, the merged S2 bank (`bank: "s2"`), the
 * merged S3 gate bank (`bank: "s3"`, tests/s3-*-bank.json), or the unit-quiz bank (`bank: "quiz-s3"`,
 * tests/quiz-s3-bank*.json).
 */
const bank = (section) =>
  (section?.bank === 'quiz-s3'
    ? quizBank
    : section?.bank === 's3'
      ? s3TestBank
      : section?.bank === 's2'
        ? s2TestBank
        : s1TestBank) || {}
/** A section with `unit` (unit quizzes) only draws bank items of that unit; others draw everything. */
const inUnit = (section) => (x) => section?.unit == null || Number(x?.unit) === Number(section.unit)
const validOptions = (x) =>
  Array.isArray(x.options) && x.options.length >= 2 && Number.isInteger(x.answer) && x.options[x.answer] != null

function validGrammar(x) {
  if (!x?.id || !x.tag) return false
  if (x.type === 'choice') return Boolean(x.prompt) && validOptions(x)
  if (x.type === 'cloze') return /_{2,}/.test(x.sentence || '') && Array.isArray(x.answers) && x.answers.length > 0
  return false
}

function grammarQuestions(section, seen) {
  const tags = new Set(section.tags || [])
  const unitOk = inUnit(section)
  const pool = (bank(section).grammar || []).filter((x) => validGrammar(x) && unitOk(x) && (!tags.size || tags.has(x.tag)))
  return pickBalanced(pool, section.count, seen, `${section.id} (grammar)`).map((x, i) => {
    const base = {
      id: `${section.id}-${i + 1}`,
      sectionId: section.id,
      skill: section.skill,
      itemId: x.id,
      tag: x.tag,
      sounds: [],
      explainZh: x.explainZh || null,
    }
    if (x.type === 'cloze') {
      const options = Array.isArray(x.options) && x.options.length ? shuffle(x.options).map((o) => ({ id: o, label: o })) : null
      return {
        ...base,
        type: 'cloze',
        prompt: options ? '选一个填进空格。' : '把空格里的词写出来。',
        sentence: x.sentence,
        hintZh: x.hintZh || null,
        answers: x.answers,
        options,
        answer: x.answers[0],
      }
    }
    return {
      ...base,
      type: 'choice',
      prompt: x.prompt,
      options: shuffle(x.options.map((o, k) => ({ id: String(k), label: o }))),
      answer: String(x.answer),
    }
  })
}

const hasZh = (s) => /[㐀-鿿]/.test(String(s || ''))

function listeningQuestions(section, seen) {
  const pool = (bank(section).listening || []).filter((x) => x?.id && (x.say || x.text) && validOptions(x))
  return pickBalanced(pool, section.count, seen, `${section.id} (listening)`).map((x, i) => {
    const sound = { audio: x.audio || null, fallbackText: x.say || x.text }
    return {
      id: `${section.id}-${i + 1}`,
      sectionId: section.id,
      skill: section.skill,
      type: 'listen-pick',
      itemId: x.id,
      tag: x.tag || null,
      prompt: x.promptZh ? `听一听，回答：${x.promptZh}` : '听一听，选出你听到的内容。',
      listen: sound,
      sounds: [sound],
      optionsZh: x.options.some(hasZh),
      options: shuffle(x.options.map((o, k) => ({ id: String(k), label: o }))),
      answer: String(x.answer),
      text: x.text || x.say,
      explainZh: x.explainZh || null,
    }
  })
}

function readingQuestions(section, seen) {
  if ((section.passages || 1) > 1) return readingPassagesQuestions(section, seen)
  const pool = (bank(section).reading || []).filter(
    (p) => p?.id && p.sentences?.length && p.questions?.some((q) => q.prompt && validOptions(q)),
  )
  const [p] = pickFresh(pool, 1, seen, (x) => x.id, `${section.id} (reading passages)`)
  if (!p) return { questions: [] }
  const passage = { id: p.id, titleEn: p.titleEn || '', titleZh: p.titleZh || '', sentences: p.sentences.map((s) => ({ en: s.en })) }
  const questions = p.questions
    .filter((q) => q.prompt && validOptions(q))
    .slice(0, section.count)
    .map((q, i) => ({
      id: `${section.id}-${i + 1}`,
      sectionId: section.id,
      skill: section.skill,
      type: 'reading',
      itemId: q.id || `${p.id}-q${i + 1}`,
      seenId: p.id,
      passageId: p.id,
      prompt: q.prompt,
      sounds: [],
      options: shuffle(q.options.map((o, k) => ({ id: String(k), label: o }))),
      answer: String(q.answer),
      explainZh: q.explainZh || null,
    }))
  return { questions, passage }
}

function writingQuestions(section) {
  if (section.bank === 's2') return essayQuestions(section)
  const w = bank(section).writing
  if (!w?.promptZh) return []
  const sentences = section.count || 5
  return [
    {
      id: `${section.id}-1`,
      sectionId: section.id,
      skill: section.skill,
      type: 'writing',
      itemId: null,
      prompt: w.promptZh,
      checklistZh: w.checklistZh || [],
      anchors: w.anchors || {},
      sentences,
      maxPoints: sentences,
      sounds: [],
      answer: null,
    },
  ]
}

/* ------------------------------------------------------------------ S2 generators */

const validPassage = (p) => p?.id && p.sentences?.length && p.questions?.some((q) => q.prompt && validOptions(q))

/**
 * Reading with `passages: n` (S2): n different passages, `count / n` questions each. The section
 * gets `passages: [{ id, titleEn, titleZh, sentences }]`; each question its `passageId`.
 */
function readingPassagesQuestions(section, seen) {
  const n = section.passages
  const pool = (bank(section).reading || []).filter(validPassage)
  const picked = [...new Map(pickFresh(pool, n, seen, (x) => x.id, `${section.id} (reading passages)`).map((p) => [p.id, p])).values()]
  const per = Math.ceil(section.count / n)
  const passages = []
  const questions = []
  for (const p of picked) {
    passages.push({
      id: p.id,
      titleEn: p.titleEn || '',
      titleZh: p.titleZh || '',
      sentences: p.sentences.map((s) => ({ en: s.en })),
      // S3 passages: an email / notice shows its header above the text (README "M4b additions").
      ...(p.kind ? { kind: p.kind } : {}),
      ...(p.header && typeof p.header === 'object' ? { header: p.header } : {}),
    })
    p.questions
      .filter((q) => q.prompt && validOptions(q))
      .slice(0, per)
      .forEach((q, k) => {
        questions.push({
          id: `${section.id}-${questions.length + 1}`,
          sectionId: section.id,
          skill: section.skill,
          type: 'reading',
          itemId: q.id || `${p.id}-q${k + 1}`,
          seenId: p.id,
          passageId: p.id,
          prompt: q.prompt,
          sounds: [],
          options: shuffle(q.options.map((o, j) => ({ id: String(j), label: o }))),
          answer: String(q.answer),
          explainZh: q.explainZh || null,
        })
      })
  }
  return { questions, passages }
}

const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Every irregular past form (lowercase), for the essay check; was / were are added by the check. */
const PAST_FORMS = [...new Set(irregularVerbs.map((v) => String(v.past || '').toLowerCase()).filter(Boolean))]
/** Past forms spelt like their base (put, cut, read …): not counted after to / can / will / do … */
const PAST_SAME_AS_BASE = PAST_FORMS.filter((p) => irregularVerbs.some((v) => String(v.base || '').toLowerCase() === p))

/** The example sentence with its past form gapped ("I ___ (buy) a coffee this morning."), or null. */
export function irregularCloze(verb) {
  const en = verb?.example?.en
  if (!en || !verb.past) return null
  const re = new RegExp(`(?<![A-Za-z'’])${escapeRe(verb.past)}(?![A-Za-z'’])`, 'gi')
  const hits = en.match(re)
  if (!hits || hits.length !== 1) return null
  return en.replace(re, `___ (${verb.base})`)
}

/**
 * Irregular past forms (S2): half the questions a cloze from the verb's example sentence, the rest
 * "type the past form of buy (买)". Verbs whose past is spelt like the base (put, cut, read …) are
 * left out: typing the base would always be right. Only verbs whose lesson exists (or that no lesson
 * introduces: they are learnt from #/irregular).
 */
function irregularQuestions(section, seen) {
  const pool = irregularVerbs.filter(
    (v) =>
      v?.id &&
      v.base &&
      v.past &&
      v.past.toLowerCase() !== v.base.toLowerCase() &&
      (!v.lessonId || s2LessonsById[v.lessonId]),
  )
  const picked = pickFresh(pool, section.count, seen, (v) => v.id, `${section.id} (irregular verbs)`)
  let clozeLeft = Math.floor(section.count / 2)
  return picked.map((v, i) => {
    const cloze = clozeLeft > 0 ? irregularCloze(v) : null
    if (cloze) clozeLeft -= 1
    const base = {
      id: `${section.id}-${i + 1}`,
      sectionId: section.id,
      skill: section.skill,
      type: 'irregular',
      itemId: v.id,
      tag: 'past',
      base: v.base,
      zh: v.zh || '',
      sounds: [],
      answers: [v.past],
      answer: v.past,
      explainZh: `${v.base} 的过去式是 ${v.past}，不加 -ed。`,
    }
    if (cloze) {
      return {
        ...base,
        kind: 'cloze',
        prompt: `用括号里动词的过去式填空。`,
        sentence: cloze,
        sentenceZh: v.example.zh || null,
      }
    }
    return { ...base, kind: 'past', prompt: '写出这个动词的过去式。' }
  })
}

function validDialogueQuestion(q) {
  if (!q) return false
  if (q.type === 'cloze') return /_{2,}/.test(q.sentence || '') && Array.isArray(q.answers) && q.answers.length > 0
  return Boolean(q.promptZh || q.prompt) && validOptions(q)
}

const validDialogue = (d) =>
  d?.id &&
  Array.isArray(d.lines) &&
  d.lines.length >= 2 &&
  d.lines.every((l) => l?.en) &&
  Array.isArray(d.questions) &&
  d.questions.some(validDialogueQuestion)

/**
 * Listening dialogues (S2): `count` different dialogues from the bank, each with its 2–3 questions.
 * The section gets `dialogues: [{ id, titleZh, lines }]`; each question its `dialogueId`.
 */
function dialogueQuestions(section, seen) {
  // Dialogues and speaking only exist in the S2 bank: that is the default. Unit quizzes: their unit only.
  const unitOk = inUnit(section)
  const pool = (bank({ bank: section.bank || 's2' }).listening || []).filter((d) => validDialogue(d) && unitOk(d))
  // The section's own `rate` (S3 gate 0.95); S3 quizzes play at the S3 rate (README: S3 0.9–1.0);
  // the S2 gate keeps its player default (0.85).
  const rate = Number(section.rate) > 0 ? Number(section.rate) : section.bank === 'quiz-s3' ? S3_DIALOGUE_RATE : null
  const picked = [...new Map(pickBalanced(pool, section.count, seen, `${section.id} (dialogues)`).map((d) => [d.id, d])).values()]
  const dialogues = []
  const questions = []
  for (const d of picked) {
    const lines = d.lines.map((l) => ({ speaker: l.speaker || '', en: l.en, say: l.say || null, audio: l.audio || null }))
    const sounds = lines.map((l) => ({ audio: l.audio, fallbackText: l.say || l.en }))
    const own = d.questions.filter(validDialogueQuestion)
    dialogues.push({
      id: d.id,
      titleZh: d.titleZh || '',
      lines,
      questionIds: own.map((_, k) => `${section.id}-${questions.length + k + 1}`),
      ...(rate ? { rate } : {}),
    })
    own.forEach((q, k) => {
      const base = {
        id: `${section.id}-${questions.length + 1}`,
        sectionId: section.id,
        skill: section.skill,
        itemId: q.id || `${d.id}-q${k + 1}`,
        seenId: d.id,
        dialogueId: d.id,
        tag: d.tag || null,
        sounds,
        explainZh: q.explainZh || null,
      }
      if (q.type === 'cloze') {
        questions.push({
          ...base,
          type: 'dialogue-cloze',
          prompt: q.promptZh || '把空格里的词写出来（一个词或数字）。',
          sentence: q.sentence,
          answers: q.answers,
          answer: q.answers[0],
        })
      } else {
        questions.push({
          ...base,
          type: 'dialogue-choice',
          prompt: q.promptZh || q.prompt,
          optionsZh: q.options.some(hasZh),
          options: shuffle(q.options.map((o, j) => ({ id: String(j), label: o }))),
          answer: String(q.answer),
        })
      }
    })
  }
  return { questions, dialogues }
}

/** Speaking (S2): one question, recorded and self-assessed, never scored (maxPoints 0). */
function speakingQuestions(section, seen) {
  if (section.bank === 's3') return s3SpeakingQuestions(section, seen)
  const sp = bank({ bank: section.bank || 's2' }).speaking
  if (!sp?.promptZh) return []
  return [
    {
      id: `${section.id}-1`,
      sectionId: section.id,
      skill: section.skill,
      type: 'speaking',
      itemId: null,
      prompt: sp.promptZh,
      count: sp.count || section.count || 6,
      hintsZh: sp.hintsZh || [],
      checklistZh: sp.checklistZh || [],
      sample: sp.sample || null,
      maxPoints: 0,
      sounds: [],
      answer: null,
    },
  ]
}

/** S2 writing: one text of about `targetWords` words, scored by scoreEssay (5 checks). */
function essayQuestions(section) {
  const w = bank(section).writing
  if (!w?.promptZh) return []
  return [
    {
      id: `${section.id}-1`,
      sectionId: section.id,
      skill: section.skill,
      type: 'essay',
      itemId: null,
      titleEn: w.titleEn || '',
      prompt: w.promptZh,
      checklistZh: w.checklistZh || [],
      anchors: w.anchors || {},
      minWords: w.minWords || 40,
      targetWords: w.targetWords || 50,
      maxWords: w.maxWords || 80,
      maxPoints: 5,
      sounds: [],
      answer: null,
    },
  ]
}

/**
 * The S2 writing checks (README "M3b additions"): ≥ minWords words; sentences start with a capital;
 * I capitalised; half-width punctuation and final marks; ≥ 4 past-tense verb forms (was / were,
 * -ed, or a past form from irregular-verbs.json). → lib/writingCheck checkEssay's result.
 */
export function scoreEssay(text, q = {}) {
  return checkEssay(text, {
    minWords: q.minWords || 40,
    minPast: 4,
    pastForms: PAST_FORMS,
    sameAsBase: PAST_SAME_AS_BASE,
    title: q.titleEn || '',
  })
}

/* ------------------------------------------------------------------ S3 unit-quiz generators */

/** The S3 unit of a lesson id (s3-u2-l4 → 2), or null. */
const s3UnitOfLesson = (lessonId) => {
  const m = /^s3-u(\d+)-l\d+$/.exec(String(lessonId || ''))
  return m ? Number(m[1]) : null
}
/** S3 words / phrases / chunks whose lesson exists, of units 1..`upTo` (computed at call time). */
const taughtS3 = (list, upTo = Infinity) =>
  list.filter((x) => x?.id && x.en && s3LessonsById[x.lessonId] && (s3UnitOfLesson(x.lessonId) ?? Infinity) <= upTo)
const isPhrase = (x) => x?.type === 'phrase' || (x?.type == null && /\s/.test(String(x?.en || '').trim()))

/**
 * Two English phrases to choose from next to `target` (shown its Chinese): phrases of the same unit
 * first, then other taught S3 phrases, then S2 multi-word entries. Never one that sounds the same or
 * means the same.
 */
function phraseDistractors(target, unitPhrases, otherPhrases) {
  const ok = (x) =>
    x.id !== target.id && x.en && soundKey(x.en) !== soundKey(target.en) && !zhClash(shownZh(x), shownZh(target))
  const out = []
  for (const x of [...shuffle(unitPhrases.filter(ok)), ...shuffle(otherPhrases.filter(ok))]) {
    if (out.length >= 2) break
    if (out.some((o) => o.id === x.id || soundKey(o.en) === soundKey(x.en))) continue
    out.push(x)
  }
  return out
}

/**
 * Vocab with `draw: { s3Unit: N }` (unit quizzes): items of unit N's lexicon and chunks. About a
 * quarter typed spelling (single words), a quarter "see the Chinese, choose the phrase" (type
 * "phrase" entries, 3 phrases of the unit), the rest listen-pick the meaning (words, phrases and
 * chunks). Meaning distractors come from S3 units 1..N and S2. An English item is asked at most once.
 */
function vocabUnitQuestions(section, seen) {
  const unit = Number(section.draw.s3Unit)
  const n = section.count || 0
  const inThisUnit = (x) => s3UnitOfLesson(x.lessonId) === unit
  const s3Lex = taughtS3(s3Lexicon, unit)
  const s3Ch = taughtS3(s3Chunks, unit)
  const unitLex = s3Lex.filter(inThisUnit)
  const unitCh = s3Ch.filter(inThisUnit)
  const s2Lex = taughtS2(s2Lexicon)
  const allLex = [...s3Lex, ...s2Lex]
  const allItems = [...allLex, ...s3Ch, ...taughtS2(s2Chunks)]
  const key = (x) => x.id
  const usedEn = new Set()
  const fresh = (x) => !usedEn.has(soundKey(x.en))
  const markUsed = (list) => list.forEach((x) => usedEn.add(soundKey(x.en)))

  const unitPhrases = unitLex.filter(isPhrase)
  const otherPhrases = [...s3Lex.filter((x) => isPhrase(x) && !inThisUnit(x)), ...s2Lex.filter((x) => /\s/.test(x.en.trim()))]
  const want = Math.round(n / 4)

  const spellPool = unitLex.filter((x) => x.zh && !isPhrase(x) && isSingleWord(x))
  const spellItems = pickFresh(spellPool, Math.min(want, spellPool.length), seen, key, `${section.id} (s3 unit ${unit}, type the word)`)
  markUsed(spellItems)

  const phrasePool = unitPhrases.filter((x) => x.zh && fresh(x) && phraseDistractors(x, unitPhrases, otherPhrases).length === 2)
  const phraseItems = pickFresh(phrasePool, Math.min(want, phrasePool.length), seen, key, `${section.id} (s3 unit ${unit}, choose the phrase)`)
  markUsed(phraseItems)

  const taken = new Set([...spellItems, ...phraseItems].map(key))
  const listenPool = [...unitLex, ...unitCh].filter(
    (x) => x.zh && !taken.has(x.id) && fresh(x) && meaningDistractors(x, allLex, allItems).length === 3,
  )
  const listenCount = n - spellItems.length - phraseItems.length
  // Never more than the pool: a small unit gets fewer listening questions, topped up below.
  // Two pool items can sound the same (a lexicon entry and a chunk differing only in case or
  // punctuation): keep the first, the top-up below fills the gap.
  const listenItems = pickFresh(
    listenPool,
    Math.min(listenCount, listenPool.length),
    seen,
    key,
    `${section.id} (s3 unit ${unit}, listen, pick the meaning)`,
  ).filter((x) => {
    if (!fresh(x)) return false
    markUsed([x])
    taken.add(x.id)
    return true
  })
  // Too few items to listen to: more listening, then spelling and phrase questions, still each
  // English item once.
  for (const [pool, out] of [
    [listenPool, listenItems],
    [spellPool, spellItems],
    [phrasePool, phraseItems],
  ]) {
    const extra = shuffle(pool.filter((x) => !taken.has(x.id) && fresh(x)))
    while (spellItems.length + phraseItems.length + listenItems.length < n && extra.length) {
      const x = extra.shift()
      if (!fresh(x)) continue
      out.push(x)
      taken.add(x.id)
      markUsed([x])
    }
  }

  const base = (x) => ({ sectionId: section.id, skill: section.skill, itemId: x.id })
  const listen = listenItems.map((x) => {
    const sound = { audio: x.audio || null, fallbackText: x.say || x.en }
    return {
      ...base(x),
      type: 'listen-pick',
      prompt: kindOf(x.id) === 'chunk' ? '听这句英语，选出它的意思。' : isPhrase(x) ? '听这个短语，选出它的意思。' : '听这个词，选出它的意思。',
      listen: sound,
      sounds: [sound],
      optionsZh: true,
      options: shuffle([x, ...meaningDistractors(x, allLex, allItems)]).map((o) => ({ id: o.id, label: shownZh(o) })),
      answer: x.id,
    }
  })
  const spell = spellItems.map((w) => ({
    ...base(w),
    type: 'type-word',
    prompt: '看中文意思，写出这个英语单词。',
    zh: shownZh(w),
    pos: w.pos || null,
    hint: { first: w.en[0], length: w.en.length },
    sounds: [],
    answers: acceptedSpellings(w, allLex),
    answer: w.en,
  }))
  const phrase = phraseItems.map((x) => ({
    ...base(x),
    type: 'choose-phrase',
    prompt: '看中文意思，选出对应的英语短语。',
    zh: shownZh(x),
    pos: x.pos || null,
    sounds: [],
    options: shuffle([x, ...phraseDistractors(x, unitPhrases, otherPhrases)]).map((o) => ({ id: o.id, label: o.en })),
    answer: x.id,
  }))
  // Listening and the other two kinds take turns.
  const l = shuffle(listen)
  const r = shuffle([...spell, ...phrase])
  const mixed = []
  while (l.length || r.length) {
    if (l.length && l.length >= r.length) mixed.push(l.shift())
    if (r.length) mixed.push(r.shift())
  }
  return mixed.map((q, i) => ({ id: `${section.id}-${i + 1}`, ...q }))
}

const APPROPRIATE_LEVELS = new Set(['good', 'blunt', 'wrong'])
const validAppropriate = (x) =>
  Boolean(x?.id && x.situationZh) &&
  Array.isArray(x.options) &&
  x.options.length === 3 &&
  x.options.every((o) => o?.en && APPROPRIATE_LEVELS.has(o.level)) &&
  x.options.filter((o) => o.level === 'good').length === 1

/**
 * 怎么说更得体 (S3 quizzes): `count` items of the bank's `appropriate` list for the section's unit.
 * The situation, the other person's line (or none) and the 3 replies, shuffled; 1 point for the good one.
 * Each option keeps its level and note for the result page.
 */
function appropriateQuestions(section, seen) {
  const unitOk = inUnit(section)
  const pool = (bank(section).appropriate || []).filter((x) => validAppropriate(x) && unitOk(x))
  // Each situation at most once per attempt (a short pool gives fewer questions, not repeats).
  const count = Math.min(section.count || 0, pool.length)
  return pickFresh(pool, count, seen, (x) => x.id, `${section.id} (appropriate)`).map((x, i) => {
    const line = typeof x.prompt === 'string' && x.prompt.trim() ? x.prompt.trim() : null
    const options = shuffle(
      x.options.map((o, k) => ({ id: String(k), label: o.en, level: o.level, noteZh: o.noteZh || '' })),
    )
    return {
      id: `${section.id}-${i + 1}`,
      sectionId: section.id,
      skill: section.skill,
      type: 'appropriate',
      itemId: x.id,
      tag: x.tag || 'register',
      situationZh: x.situationZh,
      line,
      lineAudio: x.promptAudio || null,
      prompt: line ? '你怎么回答最得体？' : '你怎么说最得体？',
      // The line is shown as text too, so a device without sound can still answer.
      sounds: [],
      options,
      answer: options.find((o) => o.level === 'good').id,
      explainZh: x.explainZh || null,
    }
  })
}

/* ------------------------------------------------------------------ S3 gate generators */

/**
 * Vocab with `draw: { s1, s2, s3 }` (S3 gate): `s1` and `s2` questions as in the S2 gate (a third typed
 * spelling, the rest listen-pick), `s3` questions on taught S3 items like a unit quiz (a quarter typed
 * spelling of single words, a quarter "see the Chinese, choose the phrase" for `type: "phrase"`
 * entries, the rest listen-pick on words, phrases and chunks). Meanings are drawn from every S1 and
 * taught S2 / S3 item. An English item is asked at most once per attempt; a part short of items is
 * topped up from its other kinds.
 */
function vocabS3DrawQuestions(section, seen) {
  const s2Lex = taughtS2(s2Lexicon)
  const s2Ch = taughtS2(s2Chunks)
  const s3Lex = taughtS3(s3Lexicon)
  const s3Ch = taughtS3(s3Chunks)
  const allLex = [...s1Lexicon, ...s2Lex, ...s3Lex]
  const allItems = [...allLex, ...s1Chunks, ...s2Ch, ...s3Ch]
  const s3Phrases = s3Lex.filter(isPhrase)
  const s2Phrases = s2Lex.filter((x) => /\s/.test(String(x.en || '').trim()))
  const key = (x) => x.id
  const usedEn = new Set()
  const fresh = (x) => !usedEn.has(soundKey(x.en))
  const markUsed = (x) => usedEn.add(soundKey(x.en))
  // Whether an item has 3 clean meaning distractors. Checked lazily (memoized) while walking a shuffled
  // pool: running it on the whole S1–S3 pool up front made building this test slow on phones.
  const listenOk = new Map()
  const canListen = (x) => {
    if (!listenOk.has(x.id)) listenOk.set(x.id, Boolean(x.zh && x.en && meaningDistractors(x, allLex, allItems).length === 3))
    return listenOk.get(x.id)
  }
  const always = () => true
  const listen = []
  const other = []
  const parts = [
    { stage: 's1', n: section.draw.s1 || 0, lex: s1Lexicon, chunks: s1Chunks, spellShare: 1 / 3, phraseShare: 0 },
    { stage: 's2', n: section.draw.s2 || 0, lex: s2Lex, chunks: s2Ch, spellShare: 1 / 3, phraseShare: 0 },
    { stage: 's3', n: section.draw.s3 || 0, lex: s3Lex, chunks: s3Ch, spellShare: 1 / 4, phraseShare: 1 / 4 },
  ]
  for (const part of parts) {
    if (!part.n) continue
    const label = (what) => `${section.id} (${part.stage}, ${what})`
    // Up to `count` items of `pool` that pass `ok`, items not seen in the last attempt first; each
    // English item once per attempt.
    const take = (pool, count, what, ok = always) => {
      logPool(label(what), pool.length, count)
      const order = [...shuffle(pool.filter((x) => !seen.has(key(x)))), ...shuffle(pool.filter((x) => seen.has(key(x))))]
      const out = []
      for (const x of order) {
        if (out.length >= count) break
        if (!fresh(x) || !ok(x)) continue
        markUsed(x)
        out.push(x)
      }
      return out
    }
    const spellPool = part.lex.filter((x) => x.zh && !isPhrase(x) && isSingleWord(x) && fresh(x))
    const spellItems = take(spellPool, Math.round(part.n * part.spellShare), 'type the word')
    const phrasePool = part.phraseShare
      ? part.lex.filter((x) => isPhrase(x) && x.zh && fresh(x) && phraseDistractors(x, s3Phrases, s2Phrases).length === 2)
      : []
    const phraseItems = take(phrasePool, Math.round(part.n * part.phraseShare), 'choose the phrase')
    const taken = new Set([...spellItems, ...phraseItems].map(key))
    const listenPool = [...part.lex, ...part.chunks].filter((x) => !taken.has(x.id) && fresh(x))
    const listenItems = take(listenPool, part.n - spellItems.length - phraseItems.length, 'listen, pick the meaning', canListen)
    for (const x of listenItems) taken.add(x.id)
    // Too few of one kind: more listening, then spelling, then phrases (each English item once).
    for (const [pool, out, ok] of [
      [listenPool, listenItems, canListen],
      [spellPool, spellItems, always],
      [phrasePool, phraseItems, always],
    ]) {
      const extra = shuffle(pool.filter((x) => !taken.has(x.id)))
      while (spellItems.length + phraseItems.length + listenItems.length < part.n && extra.length) {
        const x = extra.shift()
        if (!fresh(x) || !ok(x)) continue
        markUsed(x)
        taken.add(x.id)
        out.push(x)
      }
    }
    const base = (x) => ({ sectionId: section.id, skill: section.skill, itemId: x.id })
    for (const x of listenItems) {
      const sound = { audio: x.audio || null, fallbackText: x.say || x.en }
      listen.push({
        ...base(x),
        type: 'listen-pick',
        prompt: kindOf(x.id) === 'chunk' ? '听这句英语，选出它的意思。' : isPhrase(x) ? '听这个短语，选出它的意思。' : '听这个词，选出它的意思。',
        listen: sound,
        sounds: [sound],
        optionsZh: true,
        options: shuffle([x, ...meaningDistractors(x, allLex, allItems)]).map((o) => ({ id: o.id, label: shownZh(o) })),
        answer: x.id,
      })
    }
    for (const w of spellItems) {
      other.push({
        ...base(w),
        type: 'type-word',
        prompt: '看中文意思，写出这个英语单词。',
        zh: shownZh(w),
        pos: w.pos || null,
        hint: { first: w.en[0], length: w.en.length },
        sounds: [],
        answers: acceptedSpellings(w, allLex),
        answer: w.en,
      })
    }
    for (const x of phraseItems) {
      other.push({
        ...base(x),
        type: 'choose-phrase',
        prompt: '看中文意思，选出对应的英语短语。',
        zh: shownZh(x),
        pos: x.pos || null,
        sounds: [],
        options: shuffle([x, ...phraseDistractors(x, s3Phrases, s2Phrases)]).map((o) => ({ id: o.id, label: o.en })),
        answer: x.id,
      })
    }
  }
  // All stages mixed; listening and the other kinds take turns.
  const l = shuffle(listen)
  const r = shuffle(other)
  const mixed = []
  while (l.length || r.length) {
    if (l.length && l.length >= r.length) mixed.push(l.shift())
    if (r.length) mixed.push(r.shift())
  }
  return mixed.map((q, i) => ({ id: `${section.id}-${i + 1}`, ...q }))
}

const validAnchor = (a) => Boolean(a && typeof a.en === 'string' && a.en.trim())
const validEmailPrompt = (p) =>
  Boolean(p?.id && p.promptZh && p.email && typeof p.email === 'object' && p.anchors && ['fail', 'pass', 'good'].some((k) => validAnchor(p.anchors[k])))

/** The checklist of the S3 email: [{ id, zh, auto }] (auto: a kind lib/writingCheck decides, or null). */
function emailChecklist(w) {
  return (Array.isArray(w?.checklist) ? w.checklist : [])
    .filter((c) => c?.id && c.zh)
    .map((c) => ({ id: String(c.id), zh: c.zh, auto: EMAIL_AUTO_KINDS.includes(c.auto) ? c.auto : null }))
}

/**
 * S3 gate writing (`skill: "email"`): one prompt of the production bank's `writing.prompts`, one not
 * written last time where possible (an invitation to write, or an incoming email to reply to).
 */
function emailQuestions(section, seen) {
  const w = bank(section).writing
  const prompts = (Array.isArray(w?.prompts) ? w.prompts : []).filter(validEmailPrompt)
  const checklist = emailChecklist(w)
  if (!prompts.length || !checklist.length) return []
  const [p] = pickFresh(prompts, 1, seen, (x) => x.id, `${section.id} (email prompts)`)
  const inc = p.incoming && typeof p.incoming === 'object' ? p.incoming : null
  return [
    {
      id: `${section.id}-1`,
      sectionId: section.id,
      skill: section.skill,
      type: 'email',
      itemId: null,
      seenId: p.id,
      promptId: p.id,
      kind: p.kind || (inc ? 'reply' : 'invite'),
      titleEn: p.titleEn || '',
      titleZh: p.titleZh || '',
      prompt: p.promptZh,
      email: { to: p.email.to || '', subject: p.email.subject || null, requireSubject: p.email.requireSubject !== false },
      incoming: inc
        ? {
            from: inc.from || '',
            to: inc.to || '',
            subject: inc.subject || '',
            body: Array.isArray(inc.body) ? inc.body.map(String) : String(inc.body || '').split('\n'),
          }
        : null,
      anchors: p.anchors,
      parts: Array.isArray(p.parts) && p.parts.length ? p.parts : null,
      checklist,
      minWords: w.minWords || 60,
      targetWords: w.targetWords || 70,
      maxWords: w.maxWords || 90,
      maxPoints: checklist.length,
      sounds: [],
      answer: null,
    },
  ]
}

/** How the result and the editor name the automatic checks. */
export const EMAIL_AUTO_ZH = {
  greeting: '称呼',
  closing: '结束语和名字',
  subject: '主题',
  words: '字数',
  mechanics: '大小写和标点',
}

/**
 * The S3 email's checklist for an answer { subject, text, ticks }: an item with `auto` is met when
 * lib/writingCheck emailAutoChecks says so (ticks don't count for it); the others when the learner
 * ticked them, and only once the email has q.minWords words: the self-checked items (purpose,
 * details, …) can't be met by a few lines, and without this a 12-word email with every box ticked
 * passed the section. `short` says the ticks were not counted.
 * → { points, max, words, short, items: [{ id, zh, auto, ok, ticked, detailZh }] }
 */
export function scoreEmail(value, q = {}) {
  const text = String(value?.text ?? '')
  const ticks = new Set((Array.isArray(value?.ticks) ? value.ticks : []).map(String))
  const auto = emailAutoChecks(text, { email: q.email, minWords: q.minWords, maxWords: q.maxWords }, { subject: value?.subject ?? '' })
  const minWords = Number(q.minWords) || 0
  const short = minWords > 0 && auto.words < minWords
  const items = (q.checklist || []).map((c) => {
    if (c.auto) {
      const r = auto.items[c.auto] || { ok: false, detailZh: '' }
      return { id: c.id, zh: c.zh, auto: c.auto, ok: Boolean(r.ok), ticked: false, detailZh: r.detailZh }
    }
    const ticked = ticks.has(c.id)
    return {
      id: c.id,
      zh: c.zh,
      auto: null,
      ok: ticked && !short,
      ticked,
      detailZh: ticked && short ? `邮件不到 ${minWords} 个词，这一项勾了也不算分。` : '',
    }
  })
  return { points: items.filter((i) => i.ok).length, max: items.length, words: auto.words, short, items }
}

/**
 * S3 gate speaking (README "M4b additions"): `readAloud` sentences to read (5) and `situations` to
 * answer (the rest of `count`, 2), each its own question; recorded and self-checked, never scored.
 */
function s3SpeakingQuestions(section, seen) {
  const sp = s3TestBank?.speaking
  if (!sp) return []
  const readCount = Number.isInteger(section.readAloud) ? section.readAloud : 5
  const sitCount = Number.isInteger(section.situations) ? section.situations : Math.max(0, (section.count || 7) - readCount)
  const readPool = (Array.isArray(sp.readAloud) ? sp.readAloud : []).filter((r) => r?.id && r.en)
  const sitPool = (Array.isArray(sp.situations) ? sp.situations : []).filter((x) => x?.id && x.situationZh)
  const reads = pickFresh(readPool, Math.min(readCount, readPool.length), seen, (x) => x.id, `${section.id} (read aloud)`)
  const sits = pickFresh(sitPool, Math.min(sitCount, sitPool.length), seen, (x) => x.id, `${section.id} (situations)`)
  const base = (i) => ({ id: `${section.id}-${i}`, sectionId: section.id, skill: section.skill, itemId: null, maxPoints: 0, sounds: [], answer: null })
  const out = reads.map((r, k) => ({
    ...base(k + 1),
    type: 'read-aloud',
    seenId: r.id,
    prompt: '大声读出这句话。',
    en: r.en,
    zh: r.zh || '',
    say: r.say || null,
    focusZh: r.focusZh || '',
    index: k + 1,
    of: reads.length,
  }))
  sits.forEach((x, k) => {
    out.push({
      ...base(out.length + 1),
      type: 'situation',
      seenId: x.id,
      prompt: '用英语回答。',
      situationZh: x.situationZh,
      line: typeof x.prompt === 'string' && x.prompt.trim() ? x.prompt.trim() : null,
      say: x.say || null,
      hintsZh: Array.isArray(x.hintsZh) ? x.hintsZh : [],
      checklistZh: Array.isArray(x.checklistZh) ? x.checklistZh : [],
      sample: x.sample || null,
      index: k + 1,
      of: sits.length,
    })
  })
  return out
}

/* ------------------------------------------------------------------ writing check */

// A dot after these doesn't end the sentence ("7 a.m. every day", "Mr. Smith").
const ABBREV_END = /(?:\b(?:a\.m|p\.m|e\.g|i\.e|etc|vs|Mr|Mrs|Ms|Dr|St))\.["'”’)]?$/i
// …except these, which often end a sentence: "I get up at 7 a.m. I go to work." is two sentences.
const FINAL_ABBREV_END = /\b(?:a\.m|p\.m|etc)\.["'”’)]?$/i
// A new sentence after such an abbreviation: I or a capitalised word, but not a day or month name
// ("at 7 a.m. Monday to Friday" goes on).
const NEW_SENTENCE_AFTER =
  /^[ \t　]*(?:I\b|(?!(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December)\b)[A-Z][a-z])/

/** Does the dot that ends `piece` (followed by `rest`) belong to an abbreviation inside the sentence? */
function abbrevInside(piece, rest) {
  if (!ABBREV_END.test(piece)) return false
  return !(FINAL_ABBREV_END.test(piece) && NEW_SENTENCE_AFTER.test(rest))
}
// End of a sentence: . ? ! (also full-width) and an optional closing quote, then spaces / a newline,
// or straight on to a capital letter ("Lee.I'm" — the missing space is reported for that sentence).
const SENTENCE_END = /[.?!。？！]+["'”’)]?(?=[ \t　]*(\n|$)|[ \t　]+|I\b|[A-Z][a-z])/g

/**
 * Split a text into sentences, the way the writing section scores it.
 * → [{ text, glued, issues: [{ type, titleZh }] , ok }]  (`glued`: no space before this sentence)
 */
export function writingSentences(text) {
  const t = String(text ?? '')
  const pieces = []
  for (const line of t.split('\n')) {
    let from = 0
    SENTENCE_END.lastIndex = 0
    let m = SENTENCE_END.exec(line)
    while (m) {
      const to = m.index + m[0].length
      if (!abbrevInside(line.slice(Math.max(0, from), to), line.slice(to))) {
        pieces.push({ raw: line.slice(from, to), glued: from > 0 && !/^[ \t　]/.test(line.slice(from)) })
        from = to
      }
      m = SENTENCE_END.exec(line)
    }
    if (from < line.length) pieces.push({ raw: line.slice(from), glued: from > 0 && !/^[ \t　]/.test(line.slice(from)) })
  }
  const seenText = new Set()
  return pieces
    .map((p) => ({ ...p, text: p.raw.replace(/^[\s　]+|[\s　]+$/g, '') }))
    .filter((p) => /[\p{L}]{2,}|\bI\b/u.test(p.text))
    .map(({ text: s, glued }) => {
      const check = checkWriting(s)
      const issues = check.issues.map((i) => ({ type: i.type, titleZh: i.titleZh, detailZh: i.detailZh }))
      if (glued) issues.push({ type: 'spaceAfter', titleZh: '和上一句之间少了空格', detailZh: '句号后面空一格再写下一句。' })
      const words = s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
      if (words < 2) issues.push({ type: 'short', titleZh: '这句太短', detailZh: '每句至少写两个词，比如 I\'m Lee.' })
      const norm = s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
      if (seenText.has(norm)) issues.push({ type: 'repeat', titleZh: '和前面的句子一样', detailZh: '换一句新的内容。' })
      seenText.add(norm)
      return { text: s, glued, issues, ok: issues.length === 0 }
    })
}

/** The three anchor levels a writing is self-assessed against (anchors.fail / pass / good). */
export const WRITING_LEVELS = [
  { key: 'fail', zh: '未达标' },
  { key: 'pass', zh: '达标' },
  { key: 'good', zh: '优秀' },
]

/** Writing points: one per sentence among the first `max` that passes the check. */
export function scoreWriting(text, max = 5) {
  const sentences = writingSentences(text)
  const counted = sentences.slice(0, max)
  return { points: counted.filter((s) => s.ok).length, max, count: sentences.length, sentences }
}

/* ------------------------------------------------------------------ S1 remedy links */

/** Grammar tags (tests/s1-bank.json) in Chinese, for the result screen. */
export const GRAMMAR_TAG_ZH = {
  be: 'be 动词 am / is / are',
  'third-person-s': '三单 -s（she works）',
  'do-does': 'do / does 提问和否定',
  'there-be': 'there is / there are',
  can: 'can 的用法',
  'a-an': 'a / an',
  plural: '名词复数',
  'this-that': 'this / that / these / those',
  'have-has': 'have / has',
  wh: '特殊疑问词 what / where / who …',
  prep: '介词 in / on / at …',
  imperative: '祈使句',
  // S2 (README "M3b additions", tests/s2-grammar-bank.json)
  tense: '时态：平时 / 正在 / 过去',
  past: '过去式：was / were、-ed 和不规则动词',
  did: 'did 提问和 didn\'t 否定',
  countable: '可数和不可数、how much / how many',
  'some-any': 'some / any / a lot of',
  article: '冠词 a / an / the',
  'object-pron': '宾格代词 me / him / her / us / them',
  possessive: '所有格 \'s 和 whose',
  'verb-pattern': '动词搭配：like doing、want to、feel + 形容词',
  connector: '连接词：because / so、first / then',
  'word-order': '语序：频率副词和时间状语的位置',
  'phrasal-verb': '短语动词 get up、turn on …',
  polite: '礼貌说法：I\'d like、Could you …',
  // S3 (README "M4a additions", tests/quiz-s3-bank.json)
  future: '将来：be going to、will、现在进行时表示安排',
  comparison: '比较级、最高级、as … as',
  modal: '情态动词 should / must / have to / could',
  'past-continuous': '过去进行时、when / while',
  adverb: '副词 -ly、good / well',
  question: '疑问句语序、主语疑问句',
  conditional: '条件句 if …',
  relative: '定语从句 who / which / that',
  register: '说话得体：邀请、建议、请求',
  collocation: '固定搭配 make / do / take / have',
  'negative-question': '否定疑问句和回答',
}

/** S3 wording for S2 tags whose S3 items test other patterns (suggestions and invitations in U1, verb + to do / doing in U3 and U5, discourse markers in U6). */
const GRAMMAR_TAG_ZH_S3 = {
  'verb-pattern': '动词搭配：Let\'s / Why don\'t we + 原形、How about + -ing、动词 + to do / doing',
  polite: '礼貌说法：Would you like to …、I\'d love to、I\'m afraid …',
  // S3 gate (tests/s3.json tagCards): connectors and discourse markers, phrasal verbs of S3.
  connector: '连接词和话语标记：because / so、actually / by the way / anyway',
  'phrasal-verb': '短语动词：check in、log in、run out of …',
}

/**
 * Where to review weak grammar tags: grammar cards from the test's `tagCards`, and the lessons that
 * teach one of those cards (their `grammarCardId`): S1 lessons for the S1 gate; S2 lessons, then S1
 * ones, for the S2 gate; S3, S2, then S1 lessons for S3 quizzes and later.
 */
export function weakTagLinks(testId, tags = []) {
  const test = testsById[testId]
  const map = test?.tagCards || {}
  const stage = test?.stage ?? 1
  const pool = stage >= 3 ? [...s3Lessons, ...s2Lessons, ...s1Lessons] : stage >= 2 ? [...s2Lessons, ...s1Lessons] : s1Lessons
  return tags.map((tag) => {
    const cardIds = (map[tag] || []).filter((id) => grammarById[id])
    return {
      tag,
      labelZh: (stage >= 3 && GRAMMAR_TAG_ZH_S3[tag]) || GRAMMAR_TAG_ZH[tag] || tag,
      cards: cardIds.map((id) => grammarById[id]),
      lessons: pool.filter((l) => cardIds.includes(l.grammarCardId)),
    }
  })
}

/**
 * May the learner take this gate now? S0 always; S1 once S1 is open (S0 passed or soft-unlocked);
 * S2 once S2 is open (S1 passed or soft-unlocked); S3 quizzes (and the S3 gate) once S3 is open.
 * Unknown tests: false.
 */
export function gateOpen(testId, progress = getState().progress) {
  const test = testsById[testId]
  if (!test) return false
  if (test.stage === 1) return s1Unlocked(progress)
  if (test.stage === 2) return s2Unlocked(progress)
  if (test.stage === 3) return s3Unlocked(progress)
  return true
}

/* ------------------------------------------------------------------ unit quizzes */

/** Is this a unit quiz (`kind: "quiz"`) rather than a stage gate? */
export const isQuiz = (testId) => testsById[testId]?.kind === 'quiz'

/** The unit quiz of a stage's unit (quizForUnit(3, 1) → quiz_s3_u1 config), or null. */
export function quizForUnit(stage, unit) {
  return quizzes.find((q) => q.kind === 'quiz' && Number(q.stage) === Number(stage) && Number(q.unit) === Number(unit)) || null
}

/** Every unit quiz of a stage, in unit order. */
export function quizzesForStage(stage) {
  return quizzes.filter((q) => q.kind === 'quiz' && Number(q.stage) === Number(stage))
}

/** The lessons of a quiz's unit (s3-u1-l1 … for quiz_s3_u1) that exist. */
function quizUnitLessons(quiz) {
  const prefix = `s${quiz.stage}-u${quiz.unit}-`
  const list = quiz.stage === 3 ? s3Lessons : quiz.stage === 2 ? s2Lessons : quiz.stage === 1 ? s1Lessons : []
  return list.filter((l) => l.id.startsWith(prefix))
}

/**
 * Where the learner stands with a unit quiz: everything testStatus gives (attempts, best, passed,
 * passedAt, canRetestAt, …; canSoftUnlock is always false) plus
 *   quiz             the config
 *   ready            its `afterLessonId` is done (Today may offer it from then on)
 *   offer            Today should show the quiz step now: ready, the stage is open, not passed, and
 *                    not waiting for a retest (retestDays after a fail)
 *   lit              passed: the Map lights the unit (show `best` as the score)
 *   unitLessonsLeft  lessons of the unit not done yet (the quiz page suggests finishing them first)
 * Unknown ids: null. Quizzes block nothing; nothing else depends on this.
 */
export function quizStatus(quizId, progress = getState().progress, now = new Date()) {
  const quiz = testsById[quizId]
  if (!quiz || quiz.kind !== 'quiz') return null
  const st = testStatus(quizId, progress, now)
  const ready = Boolean(quiz.afterLessonId && progress?.lessons?.[quiz.afterLessonId]?.status === 'done')
  const unitLessonsLeft = quizUnitLessons(quiz).filter((l) => progress?.lessons?.[l.id]?.status !== 'done').length
  return {
    ...st,
    quiz,
    ready,
    offer: ready && gateOpen(quizId, progress) && !st.passed && !st.canRetestAt,
    lit: st.passed,
    unitLessonsLeft,
  }
}

/** The unit quizzes Today should offer now (quizStatus(…).offer), in stage and unit order. */
export function offeredQuizzes(progress = getState().progress, now = new Date()) {
  return quizzes.filter((q) => quizStatus(q.id, progress, now)?.offer)
}

const GENERATORS = {
  appropriate: appropriateQuestions,
  email: emailQuestions,
  irregular: irregularQuestions,
  dialogue: dialogueQuestions,
  speaking: speakingQuestions,
  'letter-sound': letterQuestions,
  phonics: phonicsQuestions,
  pairs: pairQuestions,
  'chunk-meaning': chunkQuestions,
  vocab: vocabQuestions,
  grammar: grammarQuestions,
  listening: listeningQuestions,
  reading: readingQuestions,
  writing: writingQuestions,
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
    const out = gen ? gen(s, seen) : []
    // A generator returns the questions, or { questions, passage | passages | dialogues }.
    const questions = Array.isArray(out) ? out : out.questions || []
    // (writing / speaking: one question for `count` sentences; dialogue: `count` dialogues)
    if (gen && questions.length < (s.skill === 'writing' || s.skill === 'speaking' || s.skill === 'email' ? 1 : s.count)) {
      console.info(`[gates] ${testId} / ${s.id}: ${questions.length} of ${s.count} questions (content missing?).`)
    }
    return {
      id: s.id,
      titleZh: s.titleZh,
      skill: s.skill,
      passSub: s.passSub ?? null,
      ...(Array.isArray(out) || !out.passage ? {} : { passage: out.passage }),
      ...(Array.isArray(out) || !out.passages ? {} : { passages: out.passages }),
      ...(Array.isArray(out) || !out.dialogues ? {} : { dialogues: out.dialogues }),
      questions,
    }
  })
  return { test, sections }
}

const maxPointsOf = (q) => q.maxPoints ?? 1

const TYPED = new Set(['type-word', 'cloze', 'irregular', 'dialogue-cloze'])
/** Skills whose wrong answers count toward weakTags (grammar cards to review). */
const TAGGED_SKILLS = new Set(['grammar', 'irregular', 'appropriate'])

function isCorrect(q, given) {
  if (given == null) return false
  if (q.type === 'spell') return String(given).trim().toLowerCase() === String(q.answer).toLowerCase()
  if (TYPED.has(q.type)) return answersMatch(given, q.answers || [q.answer])
  return given === q.answer
}

/** Points for one answered question (0 … maxPoints). */
function pointsFor(q, given) {
  if (q.type === 'writing') return given?.text ? scoreWriting(given.text, maxPointsOf(q)).points : 0
  if (q.type === 'essay') return given?.text ? Math.min(maxPointsOf(q), scoreEssay(given.text, q).points) : 0
  if (q.type === 'email') return given ? Math.min(maxPointsOf(q), scoreEmail(given, q).points) : 0
  return isCorrect(q, given) ? 1 : 0
}

/**
 * Score a finished attempt: total = points / max points over the scored (not skipped) questions.
 * `subs` only has sections with at least one scored question.
 * Extra fields: correct (questions with full points), scored, skipped, questions, points, maxPoints,
 * tooManySkipped, sections (per-section detail), details (per question: status 'ok' | 'partial' |
 * 'wrong' | 'skipped', points, max, tag), weakTags (grammar tags with wrong answers, most first:
 * [{ tag, wrong, total }]), writing ({ questionId, text, self, points, max } | null), seenItemIds, at.
 */
export function scoreTest(testId, built, answers = {}) {
  const test = testsById[testId] || built?.test
  const sections = []
  const details = []
  let correct = 0
  let scored = 0
  let skipped = 0
  let questions = 0
  let points = 0
  let maxPoints = 0
  let writing = null
  let speaking = null
  for (const s of built?.sections || []) {
    let sc = 0
    let sn = 0
    let sk = 0
    let sp = 0
    let sm = 0
    let unscored = 0
    for (const q of s.questions) {
      // Recorded, never scored (speaking): no point, no question count, no skip.
      if (maxPointsOf(q) === 0) {
        unscored += 1
        const v = answers[q.id]?.value || null
        if (q.type === 'speaking') {
          speaking = {
            questionId: q.id,
            self: v?.self || null,
            checks: Array.isArray(v?.checks) ? v.checks : [],
            checkCount: q.checklistZh?.length || 0,
            recorded: Boolean(v?.recorded),
            seconds: v?.seconds ?? null,
            mode: v?.mode || null,
          }
        }
        if (q.type === 'read-aloud' || q.type === 'situation') {
          speaking = speaking?.kind === 's3' ? speaking : { kind: 's3', readAloud: [], situations: [] }
          if (q.type === 'read-aloud') {
            speaking.readAloud.push({
              questionId: q.id,
              id: q.seenId || null,
              en: q.en,
              mode: v?.mode || null,
              score: typeof v?.score === 'number' ? v.score : null,
              ok: typeof v?.ok === 'boolean' ? v.ok : null,
              heard: v?.heard || '',
              self: v?.self || null,
            })
          } else {
            speaking.situations.push({
              questionId: q.id,
              id: q.seenId || null,
              situationZh: q.situationZh,
              mode: v?.mode || null,
              recorded: Boolean(v?.recorded),
              seconds: v?.seconds ?? null,
              checks: Array.isArray(v?.checks) ? v.checks : [],
              checkCount: q.checklistZh?.length || 0,
            })
          }
        }
        details.push({
          questionId: q.id,
          sectionId: s.id,
          skill: q.skill,
          itemId: q.itemId,
          seenId: q.seenId ?? q.itemId,
          tag: q.tag ?? null,
          status: 'unscored',
          points: 0,
          max: 0,
        })
        continue
      }
      questions += 1
      const a = answers[q.id]
      const max = maxPointsOf(q)
      let status
      let got = 0
      if (a?.skipped) {
        status = 'skipped'
        sk += 1
      } else {
        got = pointsFor(q, a?.value)
        status = got >= max ? 'ok' : got > 0 ? 'partial' : 'wrong'
        sn += 1
        sp += got
        sm += max
        if (status === 'ok') sc += 1
      }
      if (q.type === 'writing') {
        writing = { questionId: q.id, text: a?.value?.text || '', self: a?.value?.self || null, points: got, max }
      }
      if (q.type === 'essay') {
        writing = { questionId: q.id, kind: 'essay', text: a?.value?.text || '', self: a?.value?.self || null, points: got, max }
      }
      if (q.type === 'email') {
        const v = a?.value || null
        writing = {
          questionId: q.id,
          kind: 'email',
          promptId: q.promptId || null,
          subject: v?.subject || '',
          text: v?.text || '',
          self: v?.self || null,
          ticks: Array.isArray(v?.ticks) ? v.ticks : [],
          met: v ? scoreEmail(v, q).items.filter((i) => i.ok).map((i) => i.id) : [],
          points: got,
          max,
        }
      }
      details.push({
        questionId: q.id,
        sectionId: s.id,
        skill: q.skill,
        itemId: q.itemId,
        seenId: q.seenId ?? q.itemId,
        tag: q.tag ?? null,
        status,
        points: got,
        max,
      })
    }
    correct += sc
    scored += sn
    skipped += sk
    points += sp
    maxPoints += sm
    sections.push({
      id: s.id,
      titleZh: s.titleZh,
      skill: s.skill,
      correct: sc,
      scored: sn,
      skipped: sk,
      points: sp,
      maxPoints: sm,
      score: sm ? sp / sm : null,
      passSub: s.passSub ?? null,
      ...(unscored && !sn && !sk ? { unscored: true } : {}),
    })
  }
  const total = maxPoints ? points / maxPoints : 0
  const subs = Object.fromEntries(sections.filter((s) => s.score != null).map((s) => [s.id, s.score]))
  const tooManySkipped = questions > 0 && scored < Math.ceil(questions * MIN_SCORED_SHARE)
  const subsOk = sections.every((s) => s.passSub == null || (s.score != null && s.score >= s.passSub))
  const passed = Boolean(test) && scored > 0 && !tooManySkipped && total >= (test.passTotal ?? 0.8) && subsOk

  // Wrong SRS items (letters, words, pairs, chunks, S1 words), weakest section first, each once.
  const rank = Object.fromEntries(
    [...sections].sort((a, b) => (a.score ?? 1) - (b.score ?? 1)).map((s, i) => [s.id, i]),
  )
  const weakItemIds = [
    ...new Set(
      details
        .filter((d) => d.status === 'wrong' && d.itemId && itemById(d.itemId).kind)
        .sort((a, b) => rank[a.sectionId] - rank[b.sectionId])
        .map((d) => d.itemId),
    ),
  ]

  // Grammar tags with mistakes, most mistakes (then lowest share right) first. S2 irregular-verb
  // questions count under their tag (past); S3 appropriateness questions under theirs (register).
  const byTag = {}
  for (const d of details) {
    if (!TAGGED_SKILLS.has(d.skill) || !d.tag || d.status === 'skipped' || d.status === 'unscored') continue
    const t = (byTag[d.tag] = byTag[d.tag] || { tag: d.tag, wrong: 0, total: 0 })
    t.total += 1
    if (d.status !== 'ok') t.wrong += 1
  }
  const weakTags = Object.values(byTag)
    .filter((t) => t.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || b.wrong / b.total - a.wrong / a.total)

  const seenItemIds = [...new Set(details.map((d) => d.seenId).filter(Boolean))]
  return {
    total,
    subs,
    passed,
    weakItemIds,
    weakTags,
    writing,
    correct,
    scored,
    skipped,
    questions,
    points,
    maxPoints,
    tooManySkipped,
    sections,
    details,
    seenItemIds,
    ...(speaking ? { speaking } : {}),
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
 * (next attempt avoids them), the weak grammar tags (weakTags: [tag]), the writing and its
 * self-assessment (lastWriting: { text, self, points, max, at }), mistakes and pair stats.
 * On a fail the weak items go into SRS; after a unit quiz they always do (passed or not, the
 * missed words and phrases are worth a review).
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
      weakTags: (result.weakTags || []).map((t) => t.tag),
      history: [
        ...(Array.isArray(prev.history) ? prev.history : []),
        { at, total: result.total || 0, subs: result.subs || {}, passed: Boolean(result.passed), skipped: result.skipped || 0 },
      ].slice(-20),
    }
    if (result.writing) {
      const w = result.writing
      rec.lastWriting = { text: w.text, self: w.self, points: w.points, max: w.max, at }
      if (w.kind) rec.lastWriting.kind = w.kind
      // S3 email: the subject, the prompt and which checklist items were met.
      if (w.kind === 'email') Object.assign(rec.lastWriting, { subject: w.subject, promptId: w.promptId, met: w.met })
    }
    // S2 speaking: the self-assessment only (the recording stays in lib/recordings, on this device).
    if (result.speaking) rec.lastSpeaking = { ...result.speaking, at }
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
      if (d.status === 'wrong' && d.itemId) s.mistakes.push({ itemId: d.itemId, tag: 'gate', lessonId: null, ts })
    }
    if (s.mistakes.length > 500) s.mistakes.splice(0, s.mistakes.length - 500)
  })
  for (const d of result.details || []) {
    if (d.status !== 'skipped' && d.itemId?.startsWith('pair_')) recordPairAnswer(d.itemId, d.status === 'ok')
  }
  if (!result.passed || test.kind === 'quiz') reviewWeakItems(result.weakItemIds || [], now)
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
