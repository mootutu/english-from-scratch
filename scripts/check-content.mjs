#!/usr/bin/env node
// Validates content/ cross-references (see content/README.md). No dependencies.
// Usage: node scripts/check-content.mjs            check everything
//        node scripts/check-content.mjs --write-manifest   also add new ids to id-manifest.json
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
// The page's own matcher (pure ESM, no React / DOM): a glossary word passes here only if the reader
// page will find, underline and open it.
import { missingGlossary } from '../src/components/reader/glossary.js'
// M3b: the S2 gate's essay check (pure, no imports), so the pass anchor is scored as the gate scores it.
import { checkEssay, pastTenseHits } from '../src/lib/writingCheck.js'
// M4a: the email check (checkEmail) when lib/writingCheck.js has it; a fallback mirrors the README rules.
import * as writingCheck from '../src/lib/writingCheck.js'
// M3b: lib/lemma.js (the reader's word matcher) with its content import stubbed; S2 plan tables.
import { loadLemma } from './lemma-node.mjs'
import { readS2Syllabus } from './s2-syllabus.mjs'
// M4a: S3 plan tables (content/s3/SYLLABUS.md).
import { readS3Syllabus } from './s3-syllabus.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'content')
const errors = []
const warnings = []
const err = (msg) => errors.push(msg)
const warn = (msg) => warnings.push(msg)
// Repeated messages of one kind are printed as one line: `${category}: n — a, b, c …`.
const grouped = new Map() // category → { level, items: [] }
function group(level, category, item) {
  if (!grouped.has(category)) grouped.set(category, { level, items: [] })
  grouped.get(category).items.push(item)
}
const GROUP_SHOW = 12
function flushGroups() {
  for (const [category, { level, items }] of grouped) {
    const shown = items.slice(0, GROUP_SHOW).join(', ')
    const more = items.length > GROUP_SHOW ? ` … (+${items.length - GROUP_SHOW} more)` : ''
    ;(level === 'error' ? err : warn)(`${category} (${items.length}): ${shown}${more}`)
  }
  grouped.clear()
}

let lemma = null
try {
  lemma = await loadLemma(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'lib', 'lemma.js'))
} catch (e) {
  err(`src/lib/lemma.js: cannot load it for the word checks (${e.message})`)
}
const syllabus = readS2Syllabus(join(dirname(fileURLToPath(import.meta.url)), '..', 'content', 's2', 'SYLLABUS.md'))
const s3Syllabus = readS3Syllabus(join(dirname(fileURLToPath(import.meta.url)), '..', 'content', 's3', 'SYLLABUS.md'))
if (!s3Syllabus.found) warn('content/s3/SYLLABUS.md: missing (the S3 plan checks are skipped)')
for (const p of s3Syllabus.problems) warn(`content/s3/SYLLABUS.md: ${p} (format changed? update scripts/s3-syllabus.mjs)`)

function readJson(rel) {
  const file = join(root, rel)
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch (e) {
    err(`${rel}: cannot parse JSON (${e.message})`)
    return null
  }
}

const letters = readJson('letters.json') || []
const phonemes = readJson('phonemes.json') || []
const pairs = readJson('pairs.json') || []
const chunks = readJson('chunks.json') || []
const audioManifest = readJson('audio-manifest.json')
const lessonFiles = readdirSync(join(root, 'phonics'))
  .filter((f) => /^p\d+\.json$/.test(f))
  .sort()
const lessons = lessonFiles
  .map((f) => ({ file: `phonics/${f}`, data: readJson(`phonics/${f}`) }))
  .filter((l) => l.data)

/** Every *.json in a content sub-folder (sorted), parsed; [] when the folder does not exist. */
function readDir(rel, pattern = /\.json$/) {
  const dir = join(root, rel)
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => pattern.test(f))
    .sort()
    .map((f) => ({ file: `${rel}/${f}`, name: f.replace(/\.json$/, ''), data: readJson(`${rel}/${f}`) }))
    .filter((x) => x.data)
}

// M2a (stage S1 pilot)
const sightWords = existsSync(join(root, 'sight-words.json')) ? readJson('sight-words.json') || [] : []
// S1 words and chunks are split per unit: s1/lexicon/uN.json, s1/chunks/uN.json (each an array).
const flatDir = (rel) => readDir(rel).flatMap(({ file, data }) => (Array.isArray(data) ? data : (err(`${file}: must be an array`), [])))
const s1Lexicon = flatDir('s1/lexicon')
const s1Chunks = flatDir('s1/chunks')
const s1Lessons = readDir('s1/lessons').sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
const grammarCards = readDir('grammar')
// M2b: tests/*-bank.json are question banks (tests/s1-bank.json), not gate configs.
const isBankFile = (name) => /-bank(-u\d+)?$/.test(name)
// M4a: tests/quiz-s3-uN.json are unit quizzes (kind "quiz"), checked apart from the stage gates.
const isQuizFile = (name) => /^quiz-/.test(name)
const tests = readDir('tests').filter((t) => !isBankFile(t.name) && !isQuizFile(t.name))
const quizConfigs = readDir('tests').filter((t) => !isBankFile(t.name) && isQuizFile(t.name))
const s1Bank = existsSync(join(root, 'tests', 's1-bank.json')) ? readJson('tests/s1-bank.json') : null
const s1Readers = readDir('s1/readers').sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
// M3a (stage S2 framework): lessons, per-unit words/chunks, series stories, irregular verbs, writing tasks, links.
const s2Lexicon = flatDir('s2/lexicon')
const s2Chunks = flatDir('s2/chunks')
const s2Lessons = readDir('s2/lessons').sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
const s2Stories = readDir('s2/stories').sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
const optionalJson = (rel) => (existsSync(join(root, rel)) ? readJson(rel) : null)
const irregularRaw = optionalJson('s2/irregular-verbs.json')
// M4a (stage S3 framework): lessons, per-unit words + phrases and chunks, readers, unit-quiz bank.
const s3Lexicon = flatDir('s3/lexicon')
const s3Chunks = flatDir('s3/chunks')
const s3Lessons = readDir('s3/lessons').sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
const s3Readers = readDir('s3/readers').sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
// Unit-quiz bank, one file per unit (tests/quiz-s3-bank-uN.json, README "M4b additions"); arrays concatenate.
const quizBankFiles = existsSync(join(root, 'tests'))
  ? readdirSync(join(root, 'tests')).filter((f) => /^quiz-s3-bank.*\.json$/.test(f)).sort()
  : []
const quizBankRaw = quizBankFiles.length
  ? quizBankFiles.reduce((bank, f) => {
      const part = readJson(`tests/${f}`)
      for (const [k, v] of Object.entries(part && typeof part === 'object' ? part : {})) {
        if (Array.isArray(v)) bank[k] = [...(bank[k] || []), ...v]
      }
      return bank
    }, {})
  : null
const writeTasksRaw = optionalJson('write/tasks.json')
const linksRaw = optionalJson('links.json')
const irregularVerbs = Array.isArray(irregularRaw) ? irregularRaw : []
const writeTasks = Array.isArray(writeTasksRaw) ? writeTasksRaw : []
const links = Array.isArray(linksRaw) ? linksRaw : []
for (const [name, list] of [
  ['sight-words.json', sightWords],
  ['s2/irregular-verbs.json', irregularRaw ?? []],
  ['write/tasks.json', writeTasksRaw ?? []],
  ['links.json', linksRaw ?? []],
]) {
  if (!Array.isArray(list)) err(`${name}: must be an array`)
}

/* ---------- id uniqueness ---------- */
const idOwner = new Map()
function claim(id, where, prefix) {
  if (typeof id !== 'string' || !id) return err(`${where}: missing id`)
  if (prefix && !id.startsWith(prefix)) err(`${where}: id "${id}" should start with "${prefix}"`)
  if (idOwner.has(id)) err(`${where}: duplicate id "${id}" (also in ${idOwner.get(id)})`)
  else idOwner.set(id, where)
}

for (const l of letters) claim(l.id, 'letters.json', 'letter_')
for (const p of phonemes) claim(p.id, 'phonemes.json', 'ph_')
for (const p of pairs) claim(p.id, 'pairs.json', 'pair_')
for (const c of chunks) claim(c.id, 'chunks.json', 'ch_')
for (const { file, data } of lessons) {
  claim(data.id, file, 'p')
  for (const w of data.words || []) claim(w.id, file, 'w_')
}

for (const w of sightWords) claim(w.id, 'sight-words.json', 'sw_')
for (const w of s1Lexicon) claim(w.id, 's1/lexicon/', 'lx_')
for (const c of s1Chunks) claim(c.id, 's1/chunks/', 'ch_')
for (const { file, data } of s1Lessons) {
  claim(data.id, file, 's1-')
  for (const ex of data.exercises || []) claim(ex.id, `${file} exercises`, `${data.id}-`)
}
for (const { file, data } of grammarCards) claim(data.id, file, 'g_')
// Reader ids are progress ids (progress.readers[id]); question ids are only checked for uniqueness below.
for (const { file, data } of s1Readers) claim(data.id, file, 's1-r')
for (const { file, data } of tests) claim(data.id, file, 'test_')
// M3a: S2 ids are progress / SRS / portfolio ids too, so they go into id-manifest.json.
for (const w of s2Lexicon) claim(w.id, 's2/lexicon/', 'lx_')
for (const c of s2Chunks) claim(c.id, 's2/chunks/', 'ch_')
for (const { file, data } of s2Lessons) {
  claim(data.id, file, 's2-')
  for (const ex of data.exercises || []) claim(ex.id, `${file} exercises`, `${data.id}-`)
}
for (const { file, data } of s2Stories) claim(data.id, file, 's2-st')
for (const v of irregularVerbs) claim(v?.id, 's2/irregular-verbs.json', 'iv_')
for (const t of writeTasks) claim(t?.id, 'write/tasks.json', 'wt_')
// M4a: S3 ids (progress / SRS / portfolio ids).
for (const w of s3Lexicon) claim(w.id, 's3/lexicon/', 'lx_')
for (const c of s3Chunks) claim(c.id, 's3/chunks/', 'ch_')
for (const { file, data } of s3Lessons) {
  claim(data.id, file, 's3-')
  for (const ex of data.exercises || []) claim(ex.id, `${file} exercises`, `${data.id}-`)
}
for (const { file, data } of s3Readers) claim(data.id, file, 's3-r')
for (const { file, data } of quizConfigs) claim(data.id, file, 'quiz_')

const phonemesById = new Map(phonemes.map((p) => [p.id, p]))
const lettersByLower = new Map(letters.map((l) => [l.lower, l]))
const wordsById = new Map()
for (const { data } of lessons) for (const w of data.words || []) wordsById.set(w.id, { ...w, lessonId: data.id })

function needPhoneme(id, where) {
  if (!phonemesById.has(id)) err(`${where}: unknown phoneme id "${id}"`)
}

/* ---------- phonemes ---------- */
for (const p of phonemes) {
  if (!['vowel', 'consonant'].includes(p.type)) err(`phonemes.json ${p.id}: bad type "${p.type}"`)
  if (!p.ipa) err(`phonemes.json ${p.id}: missing ipa`)
  if (!p.example) err(`phonemes.json ${p.id}: missing example (TTS fallback word)`)
}
const keyCount = phonemes.filter((p) => p.key).length
if (keyCount !== 8) err(`phonemes.json: expected 8 key phonemes, found ${keyCount}`)

/* ---------- letters ---------- */
if (letters.length !== 26) err(`letters.json: expected 26 letters, found ${letters.length}`)
letters.forEach((l, i) => {
  const where = `letters.json ${l.id}`
  const expected = String.fromCharCode(97 + i)
  if (l.lower !== expected) err(`${where}: expected letter "${expected}" at position ${i + 1}`)
  if (l.id !== `letter_${l.lower}`) err(`${where}: id should be "letter_${l.lower}"`)
  if (l.upper !== String(l.lower).toUpperCase()) err(`${where}: upper/lower mismatch`)
  needPhoneme(l.soundPhonemeId, where)
  const ph = phonemesById.get(l.soundPhonemeId)
  if (ph && ph.ipa !== l.sound) err(`${where}: sound ${l.sound} differs from ${ph.id} ipa ${ph.ipa}`)
  if (!l.example?.en) err(`${where}: missing example.en`)
  for (const c of l.confusable || []) {
    if (!lettersByLower.has(c)) err(`${where}: confusable "${c}" is not a lowercase letter`)
    if (c === l.lower) err(`${where}: confusable lists itself`)
  }
})

/* ---------- phonics lessons ---------- */
lessons.forEach(({ file, data }, i) => {
  const where = `${file}`
  const num = String(i + 1).padStart(2, '0')
  if (data.id !== `p${num}`) err(`${where}: id "${data.id}" should be "p${num}"`)
  if (data.order !== i + 1) err(`${where}: order ${data.order} should be ${i + 1}`)
  for (const id of data.focusPhonemes || []) needPhoneme(id, `${where} focusPhonemes`)
  for (const g of data.graphemes || []) needPhoneme(g.phonemeId, `${where} grapheme "${g.g}"`)
  for (const b of data.blends || []) for (const id of b.phonemeIds || []) needPhoneme(id, `${where} blend "${b.g}"`)
  const ownWords = new Set((data.words || []).map((w) => w.id))
  if (!ownWords.size) err(`${where}: no words`)

  for (const w of data.words || []) {
    const ww = `${where} ${w.id}`
    if (w.id !== `w_${w.en}`) warn(`${ww}: id does not match "w_${w.en}"`)
    if (!w.zh) err(`${ww}: missing zh`)
    if (!w.ipa) err(`${ww}: missing ipa`)
    const segs = w.segments || []
    if (!segs.length) err(`${ww}: no segments`)
    const joined = segs.map((s) => s.g).join('')
    if (joined !== w.en) err(`${ww}: segments join to "${joined}", not "${w.en}"`)
    segs.forEach((s, k) => needPhoneme(s.phonemeId, `${ww} segment ${k + 1} "${s.g}"`))
  }

  for (const f of data.families || []) {
    for (const id of f.wordIds || []) {
      if (!wordsById.has(id)) err(`${where} family ${f.rime}: unknown word "${id}"`)
    }
  }

  ;(data.exercises || []).forEach((ex, k) => {
    const ew = `${where} exercise ${k + 1} (${ex.type})`
    if (!wordsById.has(ex.wordId)) err(`${ew}: unknown wordId "${ex.wordId}"`)
    else if (!ownWords.has(ex.wordId)) warn(`${ew}: target "${ex.wordId}" is from another lesson`)
    if (ex.type === 'spellTiles') {
      const word = wordsById.get(ex.wordId)
      const own = new Set((word?.segments || []).map((s) => s.g))
      for (const d of ex.distractors || []) {
        if (own.has(d)) err(`${ew}: distractor "${d}" is also a tile of the answer`)
      }
    } else if (ex.type === 'listenPick') {
      const opts = ex.optionIds || []
      if (opts.length < 2) err(`${ew}: needs at least 2 options`)
      if (!opts.includes(ex.wordId)) err(`${ew}: options do not include the target "${ex.wordId}"`)
      if (new Set(opts).size !== opts.length) err(`${ew}: duplicate options`)
      for (const id of opts) if (!wordsById.has(id)) err(`${ew}: unknown optionId "${id}"`)
      const labels = opts.map((id) => wordsById.get(id)?.en).filter(Boolean)
      if (new Set(labels).size !== labels.length) err(`${ew}: two options have the same spelling`)
    } else {
      err(`${ew}: unknown exercise type`)
    }
  })
})

/* ---------- pairs ---------- */
for (const p of pairs) {
  for (const side of ['a', 'b']) {
    const s = p[side]
    if (!s?.en || !s?.zh || !s?.ipa) err(`pairs.json ${p.id}: side ${side} needs en, zh and ipa`)
  }
  if (p.a?.en && p.a.en === p.b?.en) err(`pairs.json ${p.id}: both sides are "${p.a.en}"`)
  if (!p.focusZh || !p.contrastZh) err(`pairs.json ${p.id}: missing focusZh or contrastZh`)
}

/* ---------- chunks ---------- */
const SCENES = new Set(['greet', 'intro', 'polite', 'numbers', 'rescue', 'yesno'])
const chunkZh = new Map()
for (const c of chunks) {
  if (!SCENES.has(c.scene)) err(`chunks.json ${c.id}: unknown scene "${c.scene}"`)
  if (!c.en || !c.zh) err(`chunks.json ${c.id}: missing en or zh`)
  if (chunkZh.has(c.zh)) warn(`chunks.json ${c.id}: same zh as ${chunkZh.get(c.zh)} ("${c.zh}")`)
  else chunkZh.set(c.zh, c.id)
}

/* ---------- M2a: sight words, S1 lexicon + chunks ---------- */
const isText = (x) => typeof x === 'string' && x.trim().length > 0
const isTextList = (x, min = 1) => Array.isArray(x) && x.length >= min && x.every(isText)
const norm = (x) =>
  String(x ?? '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.!?,;:]+$/g, '')
    .trim()
const sightById = new Map(sightWords.map((w) => [w.id, w]))
const lexById = new Map(s1Lexicon.map((w) => [w.id, w]))
const allChunksById = new Map([...chunks, ...s1Chunks].map((c) => [c.id, c]))
const s1LessonIds = new Set(s1Lessons.map((l) => l.data.id))
const grammarIds = new Set(grammarCards.map((g) => g.data.id))
/** S1 lessons may introduce / quiz these kinds of items. */
const learnable = (id) => lexById.get(id) || allChunksById.get(id) || sightById.get(id) || null
// S2 lessons may also use S2 words / chunks and irregular verbs (iv_).
const s2LexById = new Map(s2Lexicon.map((w) => [w.id, w]))
const s2ChunksById = new Map(s2Chunks.map((c) => [c.id, c]))
const irregularById = new Map(irregularVerbs.filter((v) => v && typeof v.id === 'string').map((v) => [v.id, v]))
const s2LessonIds = new Set(s2Lessons.map((l) => l.data.id))
const learnableS2 = (id) =>
  learnable(id) || s2LexById.get(id) || s2ChunksById.get(id) || irregularById.get(id) || null
// S3 lessons may also use S3 words, phrases and chunks.
const s3LexById = new Map(s3Lexicon.map((w) => [w.id, w]))
const s3ChunksById = new Map(s3Chunks.map((c) => [c.id, c]))
const s3LessonIds = new Set(s3Lessons.map((l) => l.data.id))
// Lessons that exist or that content/s3/SYLLABUS.md plans: S3 words may name a lesson not written yet.
const s3PlannedLessonIds = new Set([...s3LessonIds, ...s3Syllabus.lessons.keys()])
const learnableS3 = (id) => learnableS2(id) || s3LexById.get(id) || s3ChunksById.get(id) || null

for (const w of sightWords) {
  const where = `sight-words.json ${w.id}`
  if (!isText(w.en) || !isText(w.zh) || !isText(w.ipa)) err(`${where}: needs en, zh and ipa`)
  if (isText(w.en) && w.id !== `sw_${w.en.toLowerCase()}`) warn(`${where}: id does not match "sw_${String(w.en).toLowerCase()}"`)
  if (!isText(w.example?.en) || !isText(w.example?.zh)) err(`${where}: needs example.en and example.zh`)
}

const phonicsEn = new Set([...wordsById.values()].map((w) => norm(w.en)))
const sightEn = new Map(sightWords.map((w) => [norm(w.en), w.id]))
const lexSense = new Map()
// M2b lexicon conventions (content/README.md "M2b additions").
const LEX_THEMES = new Set(
  'personal country job family number time object room place-prep pet adjective action hobby frequency food drink shopping clothes color body health ability town direction'.split(' '),
)
// M3a: S2 adds these themes (content/README.md "M3a additions").
const S2_LEX_THEMES = new Set([
  ...LEX_THEMES,
  ...'routine meal restaurant transport city weather season emotion phrasal-verb connector'.split(' '),
])
/** Digits, prices and times need a say field so TTS reads them right. */
const needsSay = (en) => /[\d$:]/.test(String(en ?? ''))
/** S1 / S2 lexicon entries (same rules; S2 has more themes and a `forms` list). */
function checkLexicon(list, { label, lessonIds, themes, forms }) {
  for (const w of list) {
    const where = `${label} ${w.id}`
    if (!isText(w.en) || !isText(w.zh) || !isText(w.ipa)) err(`${where}: needs en, zh and ipa`)
    if (!isText(w.pos)) err(`${where}: missing pos`)
    if (needsSay(w.en) && !isText(w.say)) err(`${where}: "${w.en}" has digits, $ or : and needs a say field`)
    if (w.theme == null) warn(`${where}: missing theme`)
    else if (!themes.has(w.theme)) warn(`${where}: theme "${w.theme}" is not in the README list`)
    if (isText(w.en) && w.audio != null) {
      const single = !/\s/.test(w.en.trim())
      const asWritten = `words/${w.en.trim()}.mp3`
      const safe = `words/${w.en.trim().replace(/[^A-Za-z0-9-]+/g, '_')}.mp3`
      // (S3 phrases: an error of their own below.)
      if (!single && w.type !== 'phrase') warn(`${where}: multi-word entry should have audio null (got "${w.audio}")`)
      else if (w.audio !== asWritten && w.audio !== safe) err(`${where}: audio should be null or "${asWritten}" (got "${w.audio}")`)
    }
    if (!lessonIds.has(w.lessonId)) err(`${where}: unknown lessonId "${w.lessonId}"`)
    if (sightEn.has(norm(w.en))) warn(`${where}: "${w.en}" is also sight word ${sightEn.get(norm(w.en))} (taught twice)`)
    if (phonicsEn.has(norm(w.en))) warn(`${where}: "${w.en}" is already an S0 phonics word`)
    const sense = `${norm(w.en)}|${w.zh}`
    if (lexSense.has(sense)) err(`${where}: same word and meaning as ${lexSense.get(sense)}`)
    else lexSense.set(sense, w.id)
    if (forms) {
      if (w.forms == null) warn(`${where}: missing forms (use [] when every form is regular)`)
      else if (!Array.isArray(w.forms) || !w.forms.every(isText)) err(`${where}: forms must be a list of strings`)
      else {
        if (new Set(w.forms.map(norm)).size !== w.forms.length) warn(`${where}: forms lists a form twice`)
        if (isText(w.en) && w.forms.some((f) => norm(f) === norm(w.en))) warn(`${where}: forms repeats the word itself`)
        // The past of the 50 irregular verbs belongs to their iv_ entry (content/s2/SYLLABUS.md).
        const iv = irregularVerbs.find((v) => v && norm(v.base) === norm(w.en))
        if (iv && w.pos === 'v' && w.forms.some((f) => norm(f) === norm(iv.past))) {
          warn(`${where}: forms lists "${iv.past}", the past of ${iv.id} (the iv_ entry owns it)`)
        }
      }
    }
  }
}
function checkChunkList(list, { label, lessonIds }) {
  for (const c of list) {
    const where = `${label} ${c.id}`
    if (!isText(c.en) || !isText(c.zh)) err(`${where}: missing en or zh`)
    if (!lessonIds.has(c.lessonId)) err(`${where}: unknown lessonId "${c.lessonId}"`)
    if (needsSay(c.en) && !isText(c.say)) err(`${where}: "${c.en}" has digits, $ or : and needs a say field`)
    if (chunkZh.has(c.zh)) warn(`${where}: same zh as ${chunkZh.get(c.zh)} ("${c.zh}")`)
    else chunkZh.set(c.zh, c.id)
  }
}
checkLexicon(s1Lexicon, { label: 's1/lexicon', lessonIds: s1LessonIds, themes: LEX_THEMES, forms: false })
checkChunkList(s1Chunks, { label: 's1/chunks', lessonIds: s1LessonIds })
checkLexicon(s2Lexicon, { label: 's2/lexicon', lessonIds: s2LessonIds, themes: S2_LEX_THEMES, forms: true })
checkChunkList(s2Chunks, { label: 's2/chunks', lessonIds: s2LessonIds })

/* ---------- M4a: S3 lexicon (words + phrases) and chunks ---------- */
// README "M4a additions": S2 themes plus these.
const S3_LEX_THEMES = new Set([
  ...S2_LEX_THEMES,
  ...'travel booking health work study personality appearance nature technology collocation discourse'.split(' '),
])
const LEX_TYPES = new Set(['word', 'phrase'])
/** lx_ id of a phrase: its words joined by _ (find out → lx_find_out, by the way → lx_by_the_way). */
const phraseId = (en) =>
  `lx_${String(en ?? '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')}`
// Ids that mark a second sense of an English word already taught (lx_light_adj, lx_plan_v, lx_well_dm).
const SENSE_SUFFIX = /_(adj|n|v|adv|dm|prep|noun|verb)$/
/** Han characters of a Chinese gloss, without the ones every gloss shares (的, 地 …). */
const zhChars = (zh) => new Set([...String(zh ?? '').replace(/[的地得了个一（）()；;，,、…\s]/g, '')].filter((ch) => /\p{Script=Han}/u.test(ch)))
const zhOverlap = (a, b) => {
  const B = zhChars(b)
  return [...zhChars(a)].some((ch) => B.has(ch))
}
const zhContains = (a, b) => {
  const parts = (x) => String(x ?? '').split(/[；;，,]/).map((p) => p.replace(/[（(][^）)]*[）)]/g, '').trim()).filter(Boolean)
  const pb = parts(b)
  return parts(a).some((x) => pb.includes(x))
}
checkLexicon(s3Lexicon, { label: 's3/lexicon', lessonIds: s3PlannedLessonIds, themes: S3_LEX_THEMES, forms: true })
checkChunkList(s3Chunks, { label: 's3/chunks', lessonIds: s3PlannedLessonIds })
{
  // What earlier stages already teach, by normalised English.
  const earlierLex = new Map() // en → [{ id, zh }]
  for (const w of [...s1Lexicon, ...s2Lexicon]) {
    const k = norm(w.en)
    if (!earlierLex.has(k)) earlierLex.set(k, [])
    earlierLex.get(k).push(w)
  }
  const ivByForm = new Map()
  for (const v of irregularVerbs) {
    if (isText(v?.base)) ivByForm.set(norm(v.base), v)
    if (isText(v?.past) && !ivByForm.has(norm(v.past))) ivByForm.set(norm(v.past), v)
  }
  const earlierChunkEn = new Map([...chunks, ...s1Chunks, ...s2Chunks].filter((c) => isText(c?.en)).map((c) => [norm(c.en), c.id]))
  // Glossary words of S1 readers and S2 stories (rw_ twins share their SRS item by English only).
  const glossaryZh = new Map()
  for (const { data: r } of [...s1Readers, ...s2Stories]) {
    for (const g of r.glossary || []) if (isText(g?.en) && !glossaryZh.has(norm(g.en))) glossaryZh.set(norm(g.en), { zh: g.zh, reader: r.id })
  }
  const s3En = new Map()
  for (const w of s3Lexicon) {
    const where = `s3/lexicon ${w.id}`
    if (!LEX_TYPES.has(w.type)) {
      err(`${where}: type must be "word" or "phrase" (got ${JSON.stringify(w.type)})`)
      continue
    }
    if (!isText(w.en)) continue
    const k = norm(w.en)
    const multi = /\s/.test(w.en.trim())
    if (w.type === 'phrase') {
      if (!multi) warn(`${where}: type "phrase" but "${w.en}" is one word (phrases are phrasal verbs and collocations)`)
      if (w.id !== phraseId(w.en)) warn(`${where}: phrase id should be "${phraseId(w.en)}" (the words joined by _)`)
      if (w.audio != null) err(`${where}: phrases have audio null (TTS reads them; got "${w.audio}")`)
      if (!['v', 'phrase'].includes(w.pos)) warn(`${where}: pos "${w.pos}" (README: v for verb phrases, phrase for the others)`)
      for (const f of Array.isArray(w.forms) ? w.forms.filter(isText) : []) {
        const n = f.trim().split(/\s+/).length
        if (n < 2) err(`${where}: form "${f}" is one word; a phrase's forms are whole phrases ("found out")`)
        else if (multi && n !== w.en.trim().split(/\s+/).length) warn(`${where}: form "${f}" has a different number of words than "${w.en}"`)
      }
    } else if (w.forms?.some?.((f) => isText(f) && /\s/.test(f.trim())) && !multi) {
      warn(`${where}: a one-word entry lists a multi-word form`)
    }
    // Within S3: one entry per English and meaning (lexSense covers same en + zh).
    if (s3En.has(k) && !SENSE_SUFFIX.test(w.id) && !SENSE_SUFFIX.test(s3En.get(k))) warn(`${where}: "${w.en}" is also ${s3En.get(k)} in S3`)
    else if (!s3En.has(k)) s3En.set(k, w.id)
    // Earlier stages: a sense the earlier entry already covers is not taught again; a new sense
    // needs a suffixed id (lx_light_adj next to lx_light).
    for (const old of earlierLex.get(k) || []) {
      if (old.zh === w.zh) continue // reported above (same word and meaning)
      if (zhContains(old.zh, w.zh)) err(`${where}: "${w.en}" (${w.zh}) is already taught as ${old.id} (${old.zh}); review that item instead`)
      else if (!SENSE_SUFFIX.test(w.id)) warn(`${where}: "${w.en}" is also ${old.id} (${old.zh}); a new sense needs a suffixed id (lx_light_adj)`)
    }
    const iv = ivByForm.get(k)
    if (iv && (w.pos === 'v' || w.type === 'phrase')) err(`${where}: "${w.en}" is the irregular verb ${iv.id} (the iv_ entry owns it)`)
    if (earlierChunkEn.has(k)) warn(`${where}: "${w.en}" is already the chunk ${earlierChunkEn.get(k)}`)
    // Twins (README "Reader words"): a glossary word with the same English must have the same sense.
    const gl = glossaryZh.get(k)
    if (gl && isText(w.zh) && isText(gl.zh) && !zhOverlap(w.zh, gl.zh)) {
      warn(`${where}: "${w.en}" means "${w.zh}" but the ${gl.reader} glossary word means "${gl.zh}"; the rw_ twin would enrol the wrong sense (choose another word)`)
    }
  }
  const s3ChunkEn = new Map()
  for (const c of s3Chunks) {
    if (!isText(c?.en)) continue
    const k = norm(c.en)
    if (earlierChunkEn.has(k)) err(`s3/chunks ${c.id}: "${c.en}" is already the chunk ${earlierChunkEn.get(k)} (review it instead)`)
    if (s3ChunkEn.has(k)) err(`s3/chunks ${c.id}: "${c.en}" is also ${s3ChunkEn.get(k)}`)
    else s3ChunkEn.set(k, c.id)
  }
}

/* ---------- M2a: grammar cards ---------- */
function checkChoice(q, where) {
  if (!isText(q.prompt)) err(`${where}: missing prompt`)
  if (!isTextList(q.options, 2)) err(`${where}: needs at least 2 options (strings)`)
  else {
    if (new Set(q.options.map(norm)).size !== q.options.length) err(`${where}: duplicate options`)
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) {
      err(`${where}: answer ${q.answer} is not an option index`)
    }
  }
  if (q.promptAudio != null && !isText(q.promptAudio.text)) err(`${where}: promptAudio needs text`)
}

/** M3a: optional grammar-card timeline (GrammarCard draws it as an inline SVG). */
const TIMELINE_KINDS = new Set(['habit', 'now', 'past', 'future'])
function checkTimeline(t, where) {
  if (typeof t !== 'object' || Array.isArray(t)) return err(`${where}: must be an object`)
  if (t.now != null && !isText(t.now)) err(`${where}: now must be a string (the label of the now point)`)
  if (t.now == null) warn(`${where}: missing now label (e.g. "现在")`)
  const marks = t.marks
  if (!Array.isArray(marks) || !marks.length) return err(`${where}: marks must be a non-empty list`)
  marks.forEach((m, k) => {
    const mw = `${where} mark ${k + 1}`
    if (!m || typeof m !== 'object') return err(`${mw}: must be an object`)
    if (!isText(m.label)) err(`${mw}: missing label`)
    if (!TIMELINE_KINDS.has(m.kind)) err(`${mw}: kind "${m.kind}" should be habit, now, past or future`)
    if (!isText(m.zh)) err(`${mw}: missing zh`)
  })
  if (marks.length > 4) warn(`${where}: ${marks.length} marks (more than 4 crowd the line)`)
}

for (const { file, name, data: g } of grammarCards) {
  const where = file
  if (g.id !== name) err(`${where}: id "${g.id}" should match the file name "${name}"`)
  if (!Number.isInteger(g.stage)) err(`${where}: stage must be an integer`)
  if (!isText(g.titleZh)) err(`${where}: missing titleZh`)
  if (!isTextList(g.explainZh)) err(`${where}: explainZh must be a non-empty list of strings`)
  if (g.table != null) {
    const head = g.table.head || []
    const rows = g.table.rows
    if (!Array.isArray(rows) || !rows.length) err(`${where}: table needs rows`)
    else {
      rows.forEach((row, r) => {
        if (!isTextList(row)) err(`${where}: table row ${r + 1} must be a list of strings`)
        else if (head.length && row.length !== head.length) err(`${where}: table row ${r + 1} has ${row.length} cells, head has ${head.length}`)
      })
    }
  }
  const exs = g.examples || []
  if (!exs.length) err(`${where}: no examples`)
  exs.forEach((ex, k) => {
    if (!isText(ex.en) || !isText(ex.zh)) err(`${where}: example ${k + 1} needs en and zh`)
  })
  if (!isText(g.pitfallZh)) warn(`${where}: missing pitfallZh`)
  if (g.timeline != null) checkTimeline(g.timeline, `${where} timeline`)
  ;(g.quick || []).forEach((q, k) => {
    const qw = `${where} quick ${k + 1}`
    if (q.type && q.type !== 'choice') err(`${qw}: only "choice" quick items are rendered (got "${q.type}")`)
    else checkChoice(q, qw)
  })
}

/* ---------- M2a: S1 lessons ---------- */
const DAYS = ['A', 'B', 'C']
const MAX_NEW_PER_DAY = 8
const MAX_NEW_PER_LESSON = 16
const introducedIn = new Map() // item id → lesson id
const gapCount = (s) => (String(s ?? '').match(/_{2,}/g) || []).length

/** Comparison key of a full sentence (close to the Transform matcher: spaces, quotes, final mark). */
const sentenceKey = (x) =>
  String(x ?? '')
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.?!。？！]+$/, '')
    .toLowerCase()
const finalMark = (x) => {
  const m = /([.?!。？！])\s*$/.exec(String(x ?? ''))
  return m ? { '。': '.', '？': '?', '！': '!' }[m[1]] || m[1] : null
}

/**
 * Key of a sentence as lib/compare.js transformMatch compares it: full-width punctuation and curly
 * quotes normalised, spaces collapsed (also before punctuation), the final . ? ! dropped, the first
 * letter case-insensitive (the rest is case-sensitive).
 */
const compareKey = (x) =>
  String(x ?? '')
    .replace(/[！-～]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/　/g, ' ')
    .replace(/[‘’′]/g, "'")
    .replace(/[“”″]/g, '"')
    .replace(/。/g, '.')
    .replace(/、/g, ',')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/[.?!]+$/, '')
    .trimEnd()
    .replace(/\p{L}/u, (c) => c.toLowerCase())

/** M4a: appropriateness options ({ en, level, noteZh } × 3, exactly one good). */
const LEVELS = new Set(['good', 'blunt', 'wrong'])
function checkAppropriateOptions(options, where) {
  if (!Array.isArray(options) || options.length !== 3) return err(`${where}: needs exactly 3 options (found ${Array.isArray(options) ? options.length : 0})`)
  options.forEach((o, k) => {
    const ow = `${where} option ${k + 1}`
    if (!o || typeof o !== 'object') return err(`${ow}: must be an object { en, level, noteZh }`)
    if (!isText(o.en)) err(`${ow}: missing en`)
    if (!LEVELS.has(o.level)) err(`${ow}: level "${o.level}" should be good, blunt or wrong`)
    if (!isText(o.noteZh)) err(`${ow}: missing noteZh (why it is appropriate, blunt or wrong)`)
    else if (/错误/.test(o.noteZh)) warn(`${ow}: noteZh says 错误 (SYLLABUS: explain why, do not say 错误)`)
  })
  const good = options.filter((o) => o?.level === 'good').length
  if (good !== 1) err(`${where}: needs exactly one good option (found ${good})`)
  const keys = options.map((o) => compareKey(o?.en)).filter(Boolean)
  if (new Set(keys).size !== keys.length) err(`${where}: two options have the same English`)
  const levels = options.map((o) => o?.level)
  if (good === 1 && !(levels.includes('blunt') && levels.includes('wrong'))) warn(`${where}: levels are ${levels.join(' / ')} (SYLLABUS: one good, one blunt, one wrong)`)
}
/** The `appropriate` exercise / quiz-bank item (README "Exercise type appropriate"). */
function checkAppropriate(ex, ew) {
  if (!isText(ex.situationZh)) err(`${ew}: missing situationZh`)
  if (ex.prompt != null && !isText(ex.prompt)) err(`${ew}: prompt must be the other person's line or null`)
  if (ex.prompt === undefined) warn(`${ew}: missing prompt (use null when nobody speaks first)`)
  checkAppropriateOptions(ex.options, ew)
}

function checkExercise(ex, ew, lookup = learnable) {
  switch (ex.type) {
    case 'choice':
      checkChoice(ex, ew)
      break
    case 'cloze':
      if (gapCount(ex.sentence) !== 1) err(`${ew}: sentence must contain exactly one ___ (found ${gapCount(ex.sentence)})`)
      if (!isTextList(ex.answers)) err(`${ew}: answers must be a non-empty list of strings`)
      if (ex.options != null) {
        if (!isTextList(ex.options, 2)) err(`${ew}: options needs at least 2 strings`)
        else {
          if (new Set(ex.options.map(norm)).size !== ex.options.length) err(`${ew}: duplicate options`)
          const ok = new Set((ex.answers || []).map(norm))
          if (!ex.options.some((o) => ok.has(norm(o)))) err(`${ew}: no option is an accepted answer`)
        }
      }
      break
    case 'builder': {
      if (!isText(ex.zh)) err(`${ew}: missing zh`)
      if (!isTextList(ex.words)) err(`${ew}: words must be a non-empty list of strings`)
      if (ex.extra != null && !isTextList(ex.extra, 0)) err(`${ew}: extra must be a list of strings`)
      if (ex.alternatives != null && !isTextList(ex.alternatives, 0)) err(`${ew}: alternatives must be a list of strings`)
      const own = new Set((ex.words || []).map(norm))
      for (const x of ex.extra || []) if (own.has(norm(x))) warn(`${ew}: extra tile "${x}" is also an answer word`)
      break
    }
    case 'matching': {
      if (!isText(ex.promptZh)) err(`${ew}: missing promptZh`)
      const ps = ex.pairs || []
      if (ps.length < 3 || ps.length > 5) err(`${ew}: needs 3–5 pairs (found ${ps.length})`)
      if (!ps.every((p) => isText(p.left) && isText(p.right))) err(`${ew}: every pair needs left and right`)
      if (new Set(ps.map((p) => norm(p.left))).size !== ps.length) err(`${ew}: duplicate left side`)
      if (new Set(ps.map((p) => norm(p.right))).size !== ps.length) err(`${ew}: duplicate right side`)
      break
    }
    case 'dictation':
      if (!isText(ex.text)) err(`${ew}: text is empty`)
      break
    case 'listenPick': {
      // The renderer (LessonListenPick) plays item.audio and shows item.en: lexicon words and chunks
      // only. An irregular verb (base/past, no en) or a glossary word would render without its English.
      const shapeOk = (id) => typeof id === 'string' && /^(lx|ch)_/.test(id)
      if (!lookup(ex.itemId)) err(`${ew}: unknown itemId "${ex.itemId}"`)
      else if (!shapeOk(ex.itemId)) err(`${ew}: itemId "${ex.itemId}" must be an lx_ or ch_ item (README: listenPick)`)
      const opts = ex.optionIds || []
      for (const id of opts) if (lookup(id) && !shapeOk(id)) err(`${ew}: optionId "${id}" must be an lx_ or ch_ item (README: listenPick)`)
      if (opts.length < 2) err(`${ew}: needs at least 2 options`)
      if (!opts.includes(ex.itemId)) err(`${ew}: optionIds do not include the target "${ex.itemId}"`)
      if (new Set(opts).size !== opts.length) err(`${ew}: duplicate options`)
      for (const id of opts) if (!lookup(id)) err(`${ew}: unknown optionId "${id}"`)
      const zhs = opts.map((id) => lookup(id)?.zh).filter(Boolean)
      if (new Set(zhs).size !== zhs.length) err(`${ew}: two options have the same Chinese meaning`)
      break
    }
    case 'transform': {
      // M3a: rewrite a sentence (README "Exercise type transform").
      if (!isText(ex.from)) err(`${ew}: missing from`)
      if (!isText(ex.instructionZh)) err(`${ew}: missing instructionZh`)
      if (!isTextList(ex.answers)) err(`${ew}: answers must be a non-empty list of strings`)
      else {
        const keys = ex.answers.map(sentenceKey)
        if (new Set(keys).size !== keys.length) warn(`${ew}: answers lists the same sentence twice`)
        if (isText(ex.from) && keys.includes(sentenceKey(ex.from))) err(`${ew}: an accepted answer is the same as "from"`)
        // The final . ? ! of an answer must match the first answer's (missing punctuation is accepted).
        const end = finalMark(ex.answers[0])
        for (const a of ex.answers.slice(1)) {
          const m = finalMark(a)
          if (end && m && m !== end) warn(`${ew}: answer "${a}" ends with "${m}" but the first answer ends with "${end}" (it can never match)`)
        }
      }
      if (!isText(ex.explainZh)) warn(`${ew}: missing explainZh (shown after a wrong answer)`)
      break
    }
    case 'combine': {
      // M4a: join two (or more) sentences (README "Exercise type combine"); compared like transform.
      if (!isTextList(ex.parts, 2)) err(`${ew}: parts must be at least 2 sentences`)
      if (!isText(ex.instructionZh)) err(`${ew}: missing instructionZh`)
      if (!isTextList(ex.answers)) err(`${ew}: answers must be a non-empty list of strings`)
      else {
        const keys = ex.answers.map(compareKey)
        const dup = ex.answers.filter((a, k) => keys.indexOf(compareKey(a)) !== k)
        if (dup.length) warn(`${ew}: answers lists the same sentence twice (as the page compares them): ${dup.map((a) => `"${a}"`).join(', ')}`)
        for (const part of isTextList(ex.parts) ? ex.parts : []) {
          if (keys.includes(compareKey(part))) err(`${ew}: an accepted answer is the same as the part "${part}"`)
        }
        const end = finalMark(ex.answers[0])
        for (const a of ex.answers.slice(1)) {
          const m = finalMark(a)
          if (end && m && m !== end) warn(`${ew}: answer "${a}" ends with "${m}" but the first answer ends with "${end}" (it can never match)`)
        }
      }
      if (!isText(ex.explainZh)) warn(`${ew}: missing explainZh (shown after a wrong answer)`)
      break
    }
    case 'appropriate':
      checkAppropriate(ex, ew)
      break
    default:
      err(`${ew}: unknown exercise type "${ex.type}"`)
  }
}

// README "M3a additions > Mistake tags": the tags the mistakes book groups by.
const MISTAKE_TAGS = new Set(
  'third-person-s tense past article word-order prep plural pron vocab chunk listening dictation reading be do-does there-be can a-an this-that have-has wh imperative'.split(' '),
)
// Older S1 tags (written before the list); lib/mistakes.js maps each of them to a category. S1 only.
const S1_LEGACY_TAGS = new Set('he-she time present-simple frequency some-any adjective and-but'.split(' '))
// README "M3b additions > Mistake / grammar tags added for S2": valid in S2 lessons and the S2 gate bank.
const S2_ADDED_TAGS = new Set('did countable some-any object-pron possessive verb-pattern connector phrasal-verb polite'.split(' '))
const S2_TAGS = new Set([...MISTAKE_TAGS, ...S2_ADDED_TAGS])
// README "M4a additions > Mistake / grammar tags added for S3": valid in S3 lessons and the quiz bank.
const S3_ADDED_TAGS = new Set(
  'future comparison modal past-continuous adverb question conditional relative register collocation negative-question'.split(' '),
)
const S3_TAGS = new Set([...S2_TAGS, ...S3_ADDED_TAGS])
const tagAllowed = (tag, stage) =>
  MISTAKE_TAGS.has(tag) ||
  (stage === 1 ? S1_LEGACY_TAGS.has(tag) : S2_ADDED_TAGS.has(tag) || (stage >= 3 && S3_ADDED_TAGS.has(tag)))
const unknownTags = new Map() // "S1|tag" -> count
/** S2: lessons per unit (content/s2/SYLLABUS.md: order = (U-1)*4 + L). */
const S2_LESSONS_PER_UNIT = 4
/** S2 has 28 lessons (7 units x 4). */
const S2_BUDGET_LESSONS = 28
/** S3: 6 units x 5 lessons (content/s3/SYLLABUS.md: order = (U-1)*5 + L). */
const S3_LESSONS_PER_UNIT = 5
const S3_BUDGET_LESSONS = 30
const LESSONS_PER_UNIT = { 2: S2_LESSONS_PER_UNIT, 3: S3_LESSONS_PER_UNIT }

const S3_DIALOGUE_LINES = [8, 10]
const S3_DIALOGUE_WORDS = [80, 130]
/**
 * M4a: an S3 dialogue and its role-play (README "M4a additions > s3/lessons", SYLLABUS 角色扮演):
 * exactly two named speakers, 8–10 lines, `roleplay` with a learner side, and at least 2 learner
 * lines with an appropriateness choice whose good option is the line (or one of its alts).
 */
function checkS3Dialogue(l, where) {
  const lines = (l.dialogue?.lines || []).filter((ln) => ln && typeof ln === 'object')
  if (!lines.length) return
  const names = new Map() // speaker → Set of names
  for (const ln of lines) {
    if (!isText(ln.speaker)) continue
    if (!names.has(ln.speaker)) names.set(ln.speaker, new Set())
    if (isText(ln.name)) names.get(ln.speaker).add(ln.name)
  }
  const speakers = [...names.keys()]
  if (speakers.length !== 2) err(`${where}: dialogue has ${speakers.length} speakers (S3: exactly two)`)
  else if (!speakers.every((sp) => sp === 'A' || sp === 'B')) warn(`${where}: speakers are ${speakers.join(' / ')} (README: speaker "A" / "B" with a name)`)
  for (const [sp, ns] of names) {
    if (!ns.size) warn(`${where}: speaker ${sp} has no name (S3 dialogues have two named speakers)`)
    else if (ns.size > 1) err(`${where}: speaker ${sp} has several names (${[...ns].join(', ')})`)
  }
  const nameList = [...names.values()].map((ns) => [...ns][0]).filter(Boolean)
  if (nameList.length === 2 && nameList[0] === nameList[1]) err(`${where}: both speakers are called ${nameList[0]}`)
  if (lines.length < S3_DIALOGUE_LINES[0] || lines.length > S3_DIALOGUE_LINES[1]) {
    warn(`${where}: dialogue has ${lines.length} lines (S3: ${S3_DIALOGUE_LINES[0]}–${S3_DIALOGUE_LINES[1]})`)
  }
  const words = lines.reduce((n, ln) => n + String(ln.en ?? '').trim().split(/\s+/).filter(Boolean).length, 0)
  if (words < S3_DIALOGUE_WORDS[0] || words > S3_DIALOGUE_WORDS[1]) {
    warn(`${where}: dialogue has ${words} words (SYLLABUS: about ${S3_DIALOGUE_WORDS[0]}–${S3_DIALOGUE_WORDS[1]})`)
  }
  lines.forEach((ln, k) => {
    if (needsSay(ln.en) && !isText(ln.say)) err(`${where}: dialogue line ${k + 1} "${ln.en}" has digits, $ or : and needs a say field`)
  })

  const rp = l.roleplay
  if (!rp || typeof rp !== 'object') return err(`${where}: missing roleplay ({ learner, sceneZh, goalsZh })`)
  if (!speakers.includes(rp.learner)) return err(`${where}: roleplay.learner "${rp.learner}" is not a dialogue speaker (${speakers.join(', ')})`)
  if (!isText(rp.sceneZh)) err(`${where}: roleplay needs sceneZh`)
  if (!isTextList(rp.goalsZh)) err(`${where}: roleplay.goalsZh must be a non-empty list`)
  const plan = s3Syllabus.roleplay.get(l.id)
  const learnerName = [...(names.get(rp.learner) || [])][0]
  if (plan?.learnerName && learnerName && plan.learnerName !== learnerName) {
    warn(`${where}: the learner plays ${learnerName} but content/s3/SYLLABUS.md plans ${plan.learnerName}`)
  }
  let learnerLines = 0
  let withChoices = 0
  lines.forEach((ln, k) => {
    const lw = `${where} dialogue line ${k + 1}`
    const own = ln.speaker === rp.learner
    if (own) learnerLines += 1
    if (ln.alts != null) {
      if (!isTextList(ln.alts, 0)) err(`${lw}: alts must be a list of sentences`)
      else {
        if (!own) warn(`${lw}: alts on the partner's line are ignored (only learner lines take alts)`)
        const keys = [compareKey(ln.en), ...ln.alts.map(compareKey)]
        if (new Set(keys).size !== keys.length) warn(`${lw}: alts repeats the line or another alt`)
      }
    }
    if (ln.choices == null) return
    if (!own) return err(`${lw}: choices on the partner's line (only learner lines carry appropriateness choices)`)
    checkAppropriateOptions(ln.choices, `${lw} choices`)
    const good = Array.isArray(ln.choices) ? ln.choices.find((c) => c?.level === 'good') : null
    if (good && isText(good.en)) {
      const accepted = [ln.en, ...(isTextList(ln.alts, 0) ? ln.alts : [])].map(compareKey)
      if (!accepted.includes(compareKey(good.en))) err(`${lw}: the good choice "${good.en}" is not the line's en (or one of its alts)`)
    }
    withChoices += 1
  })
  if (withChoices < 2) err(`${where}: ${withChoices} learner line(s) with choices (S3: at least 2)`)
  if (learnerLines < 4) warn(`${where}: the learner says ${learnerLines} line(s) (SYLLABUS: at least 4)`)
  if (plan && plan.points > withChoices) warn(`${where}: content/s3/SYLLABUS.md plans ${plan.points} appropriateness choices, the dialogue has ${withChoices}`)
}

/**
 * One standard lesson (S1 or S2, same schema). S1: order is the position in the sorted list;
 * S2: order = (U-1)*4 + L, items may be iv_ verbs, and day B/C has at least 2 transform exercises.
 */
function checkStageLesson({ file, name, data: l }, i, stage) {
  const where = file
  const lookup = stage === 3 ? learnableS3 : stage === 2 ? learnableS2 : learnable
  const perUnit = LESSONS_PER_UNIT[stage]
  const m = /^u(\d+)-l(\d+)$/.exec(name)
  if (!m) err(`${where}: file name should be uU-lL.json`)
  else {
    if (l.id !== `s${stage}-u${m[1]}-l${m[2]}`) err(`${where}: id "${l.id}" should be "s${stage}-u${m[1]}-l${m[2]}"`)
    if (l.unit !== Number(m[1])) err(`${where}: unit ${l.unit} should be ${Number(m[1])}`)
  }
  if (l.stage !== stage) err(`${where}: stage should be ${stage}`)
  if (stage === 1) {
    if (l.order !== i + 1) err(`${where}: order ${l.order} should be ${i + 1}`)
  } else if (m) {
    const want = (Number(m[1]) - 1) * perUnit + Number(m[2])
    if (Number(m[2]) > perUnit) err(`${where}: S${stage} units have ${perUnit} lessons`)
    if (l.order !== want) err(`${where}: order ${l.order} should be ${want} ((unit - 1) x ${perUnit} + lesson)`)
    else if (l.order !== i + 1) warn(`${where}: order ${l.order}, but it is lesson ${i + 1} of the S${stage} lessons that exist (one is missing before it)`)
  }
  if (!isText(l.titleZh) || !isText(l.titleEn)) err(`${where}: needs titleZh and titleEn`)
  if (!isTextList(l.canDo)) err(`${where}: canDo must be a non-empty list`)

  const lines = l.dialogue?.lines || []
  if (!lines.length) err(`${where}: dialogue has no lines`)
  lines.forEach((ln, k) => {
    if (!isText(ln.speaker) || !isText(ln.en) || !isText(ln.zh)) err(`${where}: dialogue line ${k + 1} needs speaker, en and zh`)
  })
  if (stage === 3) checkS3Dialogue(l, where)

  // new items
  const ni = l.newItems || {}
  let total = 0
  const seen = new Set()
  for (const day of Object.keys(ni)) {
    if (!['A', 'B'].includes(day)) err(`${where}: newItems day "${day}" (only A and B introduce items)`)
    const ids = ni[day] || []
    if (ids.length > MAX_NEW_PER_DAY) err(`${where}: newItems.${day} has ${ids.length} items (max ${MAX_NEW_PER_DAY})`)
    total += ids.length
    for (const id of ids) {
      if (!lookup(id)) err(`${where}: newItems.${day} unknown id "${id}"`)
      if (seen.has(id)) {
        err(`${where}: newItems lists "${id}" twice`)
        continue
      }
      seen.add(id)
      if (introducedIn.has(id)) err(`${where}: "${id}" was already introduced in ${introducedIn.get(id)}`)
      else introducedIn.set(id, l.id)
    }
  }
  if (total > MAX_NEW_PER_LESSON) err(`${where}: ${total} new items (max ${MAX_NEW_PER_LESSON})`)

  if (!grammarIds.has(l.grammarCardId)) err(`${where}: unknown grammarCardId "${l.grammarCardId}"`)
  if (stage === 2) {
    // content/s2/SYLLABUS.md lesson table: the planned grammar card.
    const plan = syllabus.lessons.get(l.id)
    if (syllabus.found && !plan) warn(`${where}: ${l.id} is not in the SYLLABUS.md lesson table`)
    else if (plan?.grammarCardId && l.grammarCardId !== plan.grammarCardId) {
      warn(`${where}: grammarCardId "${l.grammarCardId}" but SYLLABUS.md plans "${plan.grammarCardId}"`)
    }
  }
  if (stage === 3) {
    // content/s3/SYLLABUS.md lesson table: the lesson, its order and its grammar card.
    const plan = s3Syllabus.lessons.get(l.id)
    if (s3Syllabus.lessons.size && !plan) err(`${where}: ${l.id} is not in the content/s3/SYLLABUS.md lesson table`)
    else if (plan) {
      if (l.order !== plan.order) err(`${where}: order ${l.order} but content/s3/SYLLABUS.md has ${l.id} as lesson ${plan.order}`)
      if (plan.grammarCardId && l.grammarCardId !== plan.grammarCardId) {
        err(`${where}: grammarCardId "${l.grammarCardId}" but content/s3/SYLLABUS.md plans "${plan.grammarCardId}"`)
      }
    }
  }
  if (l.pron != null) {
    if (!isText(l.pron.titleZh) || !isTextList(l.pron.pointsZh)) err(`${where}: pron needs titleZh and pointsZh`)
    for (const ex of l.pron.examples || []) if (!isText(ex.en)) err(`${where}: pron example without en`)
  }

  // exercises
  const exs = l.exercises || []
  if (!exs.length) err(`${where}: no exercises`)
  for (const day of DAYS) if (!exs.some((ex) => ex.day === day)) warn(`${where}: no exercises on day ${day}`)
  exs.forEach((ex, k) => {
    const ew = `${where} ${ex.id || `exercise ${k + 1}`} (${ex.type})`
    if (!DAYS.includes(ex.day)) err(`${ew}: day must be A, B or C`)
    checkExercise(ex, ew, lookup)
    if (ex.tag != null && !tagAllowed(ex.tag, stage)) {
      const key = `S${stage}|${ex.tag}`
      unknownTags.set(key, (unknownTags.get(key) || 0) + 1)
    }
  })
  if (stage === 2) {
    const n = exs.filter((ex) => ex.type === 'transform' && (ex.day === 'B' || ex.day === 'C')).length
    if (n < 2) err(`${where}: S2 lessons need at least 2 transform exercises on day B or C (found ${n})`)
  }
  if (stage === 3) {
    const bc = exs.filter((ex) => ex.day === 'B' || ex.day === 'C')
    const n = bc.filter((ex) => ex.type === 'transform' || ex.type === 'combine').length
    if (n < 2) err(`${where}: S3 lessons need at least 2 transform or combine exercises on day B or C (found ${n})`)
    const a = exs.filter((ex) => ex.type === 'appropriate').length
    if (a < 1) err(`${where}: S3 lessons need at least 1 appropriate exercise`)
    const c = exs.filter((ex) => ex.type === 'combine').length
    if (s3Syllabus.combineLessons.has(l.id) && c < 2) err(`${where}: content/s3/SYLLABUS.md asks for at least 2 combine exercises here (found ${c})`)
    for (const ex of exs) {
      if (ex.type === 'appropriate' && ex.tag != null && ex.tag !== 'register') warn(`${where} ${ex.id}: appropriate exercises use tag "register" (got "${ex.tag}")`)
      if (ex.type === 'appropriate' && ex.tag == null) warn(`${where} ${ex.id}: appropriate exercise without tag (use "register")`)
    }
  }

  // reader + output
  const r = l.reader
  if (!r) err(`${where}: missing reader`)
  else {
    if (!isText(r.titleEn)) err(`${where}: reader needs titleEn`)
    const ss = r.sentences || []
    if (!ss.length) err(`${where}: reader has no sentences`)
    ss.forEach((s, k) => {
      if (!isText(s.en) || !isText(s.zh)) err(`${where}: reader sentence ${k + 1} needs en and zh`)
    })
  }
  const o = l.output
  if (!o) err(`${where}: missing output`)
  else if (stage === 3 && o.writeTaskId != null) {
    // M4a: day C links to an email task instead of templates.
    const task = writeTasks.find((t) => t?.id === o.writeTaskId)
    if (!task) err(`${where}: output.writeTaskId "${o.writeTaskId}" is not a task in write/tasks.json`)
    else {
      if (task.kind !== 'email') warn(`${where}: output.writeTaskId ${o.writeTaskId} is a ${task.kind} task (S3 lessons link email tasks)`)
      if (task.afterLessonId !== l.id) warn(`${where}: output.writeTaskId ${o.writeTaskId} opens after ${task.afterLessonId}, not after this lesson`)
    }
  } else {
    if (!isText(o.promptZh)) err(`${where}: output needs promptZh`)
    if (!isTextList(o.templates)) err(`${where}: output needs templates`)
    if (!isTextList(o.checklistZh)) err(`${where}: output needs checklistZh`)
    for (const k of ['fail', 'pass', 'good']) {
      const a = o.anchors?.[k]
      if (!isText(a?.en) || !isText(a?.noteZh)) err(`${where}: output anchor "${k}" needs en and noteZh`)
    }
  }
}

s1Lessons.forEach((entry, i) => checkStageLesson(entry, i, 1))
s2Lessons.forEach((entry, i) => checkStageLesson(entry, i, 2))
s3Lessons.forEach((entry, i) => checkStageLesson(entry, i, 3))
{
  const orders = s3Lessons.map((l) => l.data.order)
  if (new Set(orders).size !== orders.length) err('s3/lessons: two lessons have the same order')
}
{
  const orders = s2Lessons.map((l) => l.data.order)
  if (new Set(orders).size !== orders.length) err('s2/lessons: two lessons have the same order')
}
{
  // S1 predates the README tag list (lib/mistakes.js maps its older tags), so it gets one summary line.
  const byStage = new Map()
  for (const [key, n] of unknownTags) {
    const [stage, tag] = key.split('|')
    if (!byStage.has(stage)) byStage.set(stage, [])
    byStage.get(stage).push(`${tag} (${n})`)
  }
  for (const [stage, tags] of byStage) {
    if (stage === 'S1') warn(`S1 lessons: ${tags.length} tag(s) not in the README mistake-tag list: ${tags.join(', ')}`)
    // S3 (M4a): new content uses the README list only (the mistakes book groups by it).
    else if (stage === 'S3') for (const t of tags) err(`S3 lessons: tag ${t} is not in the README mistake-tag list`)
    else for (const t of tags) warn(`${stage} lessons: tag ${t} is not in the README mistake-tag list`)
  }
}

for (const w of s1Lexicon) if (!introducedIn.has(w.id)) warn(`s1/lexicon ${w.id}: not in any lesson's newItems`)
for (const c of s1Chunks) {
  const at = introducedIn.get(c.id)
  if (!at) warn(`s1/chunks ${c.id}: not in any lesson's newItems`)
  else if (at !== c.lessonId) warn(`s1/chunks ${c.id}: lessonId ${c.lessonId} but introduced in ${at}`)
}
for (const w of s1Lexicon) {
  const at = introducedIn.get(w.id)
  if (at && at !== w.lessonId) warn(`s1/lexicon ${w.id}: lessonId ${w.lessonId} but introduced in ${at}`)
}
// S2 words and chunks: same rules. Only lessons that exist can introduce them, so a word of a
// lesson not written yet is reported once that lesson exists.
for (const [label, list] of [
  ['s2/lexicon', s2Lexicon],
  ['s2/chunks', s2Chunks],
]) {
  for (const x of list) {
    const at = introducedIn.get(x.id)
    if (!at) {
      if (s2LessonIds.has(x.lessonId)) warn(`${label} ${x.id}: not in any lesson's newItems`)
    } else if (at !== x.lessonId) warn(`${label} ${x.id}: lessonId ${x.lessonId} but introduced in ${at}`)
  }
}
// S3 (M4a): the same, and the file a word sits in is its unit (lexicon/uN.json: lessons s3-uN-*).
for (const [label, list] of [
  ['s3/lexicon', s3Lexicon],
  ['s3/chunks', s3Chunks],
]) {
  for (const x of list) {
    const at = introducedIn.get(x.id)
    if (!at) {
      if (s3LessonIds.has(x.lessonId)) err(`${label} ${x.id}: not in any lesson's newItems (its lesson ${x.lessonId} exists)`)
    } else if (at !== x.lessonId) err(`${label} ${x.id}: lessonId ${x.lessonId} but introduced in ${at}`)
  }
}
for (const [dir, label] of [
  ['s3/lexicon', 's3/lexicon'],
  ['s3/chunks', 's3/chunks'],
]) {
  for (const { file, name, data } of readDir(dir)) {
    const m = /^u(\d+)$/.exec(name)
    if (!m) {
      err(`${file}: file name should be uN.json`)
      continue
    }
    for (const x of Array.isArray(data) ? data : []) {
      const u = /^s3-u(\d+)-l\d+$/.exec(String(x?.lessonId ?? ''))
      if (u && u[1] !== m[1]) err(`${label} ${x.id}: lessonId ${x.lessonId} is in unit ${u[1]} but the entry is in ${file}`)
    }
  }
}

/* ---------- M2b: S1 graded readers ---------- */
const READER_WORDS = [50, 80]
const GLOSSARY_SIZE = [4, 8]
const plainWordCount = (text) => String(text ?? '').trim().split(/\s+/).filter(Boolean).length
const wordCount = (sentences) =>
  (sentences || []).reduce((n, s) => n + String(s?.en ?? '').trim().split(/\s+/).filter(Boolean).length, 0)
function checkSentences(sentences, where, { minWords, maxWords }) {
  const ss = sentences || []
  if (!ss.length) err(`${where}: no sentences`)
  ss.forEach((s, k) => {
    if (!isText(s?.en) || !isText(s?.zh)) err(`${where}: sentence ${k + 1} needs en and zh`)
    else if (/\d/.test(s.en) && !isText(s.say)) err(`${where}: sentence ${k + 1} "${s.en}" has digits and needs a say field`)
  })
  const n = wordCount(ss)
  if (ss.length && (n < minWords || n > maxWords)) err(`${where}: ${n} words (should be ${minWords}–${maxWords})`)
  return n
}

function checkQuestions(questions, where, { count, idPrefix, seenIds }) {
  const qs = questions || []
  // count: a number (exactly) or [min, max]
  if (Array.isArray(count)) {
    if (qs.length < count[0] || qs.length > count[1]) err(`${where}: needs ${count[0]}–${count[1]} questions (found ${qs.length})`)
  } else if (qs.length !== count) err(`${where}: needs exactly ${count} questions (found ${qs.length})`)
  qs.forEach((q, k) => {
    const qw = `${where} question ${k + 1}`
    if (!isText(q.id)) err(`${qw}: missing id`)
    else {
      if (seenIds.has(q.id)) err(`${qw}: duplicate id "${q.id}"`)
      seenIds.add(q.id)
      if (idPrefix && q.id !== `${idPrefix}-q${k + 1}`) warn(`${qw}: id "${q.id}" should be "${idPrefix}-q${k + 1}"`)
    }
    checkChoice(q, qw)
    if (Array.isArray(q.options) && (q.options.length < 2 || q.options.length > 4)) err(`${qw}: needs 2–4 options`)
  })
}

const s1LessonById = new Map(s1Lessons.map((l) => [l.data.id, l.data]))
const lexEn = new Map(s1Lexicon.map((w) => [norm(w.en), w.id]))
const readerQuestionIds = new Set()
const readerAfter = new Map()
let readerGlossaryWords = 0
for (const { file, name, data: r } of s1Readers) {
  const where = file
  const m = /^r(\d{2})$/.exec(name)
  if (!m) err(`${where}: file name should be rNN.json`)
  else {
    if (r.id !== `s1-r${m[1]}`) err(`${where}: id "${r.id}" should be "s1-r${m[1]}"`)
    if (r.order !== Number(m[1])) err(`${where}: order ${r.order} should be ${Number(m[1])}`)
  }
  if (r.stage !== 1) err(`${where}: stage should be 1`)
  if (!isText(r.titleEn) || !isText(r.titleZh)) err(`${where}: needs titleEn and titleZh`)
  const lesson = s1LessonById.get(r.afterLessonId)
  if (!lesson) err(`${where}: afterLessonId "${r.afterLessonId}" is not an S1 lesson`)
  else {
    if (r.unit !== lesson.unit) err(`${where}: unit ${r.unit} but ${lesson.id} is in unit ${lesson.unit}`)
    if (readerAfter.has(r.afterLessonId)) err(`${where}: ${r.afterLessonId} already has reader ${readerAfter.get(r.afterLessonId)}`)
    else readerAfter.set(r.afterLessonId, r.id)
  }
  if (!Number.isInteger(r.unit)) err(`${where}: unit must be an integer`)

  checkSentences(r.sentences, where, { minWords: READER_WORDS[0], maxWords: READER_WORDS[1] })

  const gl = r.glossary || []
  readerGlossaryWords += gl.length
  if (gl.length < GLOSSARY_SIZE[0] || gl.length > GLOSSARY_SIZE[1]) {
    err(`${where}: glossary has ${gl.length} words (should be ${GLOSSARY_SIZE[0]}–${GLOSSARY_SIZE[1]})`)
  }
  if (new Set(gl.map((g) => norm(g?.en))).size !== gl.length) err(`${where}: glossary lists a word twice`)
  const notInText = new Set(missingGlossary(r.sentences || [], gl.filter((g) => isText(g?.en))))
  gl.forEach((g, k) => {
    const gw = `${where} glossary ${k + 1}${isText(g?.en) ? ` "${g.en}"` : ''}`
    if (!isText(g?.en) || !isText(g?.zh) || !isText(g?.ipa)) err(`${gw}: needs en, zh and ipa`)
    if (isText(g?.en) && notInText.has(g.en)) err(`${gw}: not found in the text (the page highlights a phrase only when its words stand together; only its first word may change form)`)
    if (isText(g?.en) && lexEn.has(norm(g.en))) warn(`${gw}: also in the S1 lexicon (${lexEn.get(norm(g.en))}); glossary words are recognition only`)
  })

  checkQuestions(r.questions, where, { count: 3, idPrefix: r.id, seenIds: readerQuestionIds })
}
// Readers follow the lesson order.
for (let i = 1; i < s1Readers.length; i++) {
  const a = s1LessonById.get(s1Readers[i - 1].data.afterLessonId)
  const b = s1LessonById.get(s1Readers[i].data.afterLessonId)
  if (a && b && b.order < a.order) err(`${s1Readers[i].file}: comes after ${s1Readers[i - 1].data.id} but its lesson is earlier`)
}

/* ---------- M3a: S2 series stories (s2/stories/stNN.json) ---------- */
const STORY_WORDS = [100, 150]
const STORY_GLOSSARY = [3, 7]
const STORY_QUESTIONS = [4, 5]
const s2LessonById = new Map(s2Lessons.map((l) => [l.data.id, l.data]))
const allLexEn = new Map([...s1Lexicon, ...s2Lexicon].map((w) => [norm(w.en), w.id]))

/* ---------- M3b: what the learner knows after an S2 lesson (lib/lemma.js rules) ---------- */
// Lesson order of an S2 lesson id (Infinity when it does not exist). An S2 item counts as taught from
// the lesson whose newItems lists it (or its lessonId while no lesson lists it).
const s2Order = (id) => s2LessonById.get(id)?.order ?? Infinity
const itemOrder = (x) => s2Order(introducedIn.get(x.id) || x.lessonId)
// Names the story bible and the course cast use (content/s2/SYLLABUS.md); not new words.
const STORY_NAMES = "Mei Chen Tofu Sam Miller Jun Mom Tao Jenny Lily Lee Anna Ben Mia Nina Chengdu Seattle Qingcheng Sichuan Xi'an".split(' ')
const nameEntries = STORY_NAMES.map((n) => ({ id: `name_${n}`, en: n, pos: 'name' }))
/** Each word of a chunk as a pseudo lexicon entry: a word taught inside a chunk (please, sorry) is known. */
const chunkWords = (list) =>
  lemma
    ? list.flatMap((c) =>
        lemma
          .tokenize(c.en)
          .filter((t) => t.type === 'word')
          .map((t) => ({ id: c.id, en: t.text, pos: null })),
      )
    : []
// Multi-word lexicon items teach their words too (have dinner → dinner).
const phraseWords = (list) => chunkWords(list.filter((x) => /\s/.test(String(x.en ?? '').trim())))
const s0s1ChunkWords = [...chunkWords([...chunks, ...s1Chunks]), ...phraseWords(s1Lexicon)]
const glossEntries = (glossary, tag) => glossary.filter((g) => isText(g?.en)).map((g) => ({ id: `${tag}_${norm(g.en)}`, en: g.en }))
// S1 reader glossary words: S1 is finished before S2, and the reader page makes them tappable (rw_).
const s1ReaderWords = s1Readers.flatMap((r) => glossEntries(r.data.glossary || [], 'rw'))
/**
 * lemma index of everything taught up to S2 lesson order `order` (Infinity: all of S0–S2), plus the
 * story names, S1 reader words, the glossaries of the S2 stories before `storyOrder` (tappable rw_
 * words the learner has met) and the given glossary (the text's own recognition words).
 */
function knownIndex(order, glossary = [], storyOrder = Infinity) {
  if (!lemma) return null
  const s2Taught = s2Lexicon.filter((x) => itemOrder(x) <= order)
  return lemma.createLemmaIndex({
    words: [...wordsById.values()],
    sightWords,
    lexicon: [
      ...s1Lexicon,
      ...s2Taught,
      ...s0s1ChunkWords,
      ...phraseWords(s2Taught),
      ...chunkWords(s2Chunks.filter((c) => itemOrder(c) <= order)),
      ...nameEntries,
    ],
    irregularVerbs: irregularVerbs.filter((v) => v && itemOrder(v) <= order),
    readerWords: [
      ...s1ReaderWords,
      ...s2Stories.filter((s) => (s.data.order ?? Infinity) < storyOrder).flatMap((s) => glossEntries(s.data.glossary || [], 'rw')),
      ...glossEntries(glossary, 'gl'),
    ],
  })
}
const enOf = (s) => (typeof s === 'string' ? s : s?.en || '')
/** Word tokens of some sentences and the ones that map to no known item (digits are known). */
function unknownWords(sentences, index) {
  const unknown = []
  let total = 0
  if (!index) return { total, unknown }
  for (const s of sentences || []) {
    for (const tok of lemma.annotate(enOf(s), index)) {
      if (tok.type !== 'word') continue
      total += 1
      if (/^\d/.test(tok.norm) || lemma.tokenCandidates(tok).length) continue
      unknown.push(tok.norm)
    }
  }
  return { total, unknown }
}
const uniq = (xs) => [...new Set(xs)]

// Tense progression (README "M3b additions", SYLLABUS.md): U1–U3 and st01–st07 stay in the present;
// was/were from s2-u4-l1, regular -ed from s2-u4-l2, did (questions / negatives) from s2-u5-l1, an
// irregular past only from the lesson that introduces its iv_ verb (or in a glossary).
const orderOf = (id, fallback) => syllabus.lessons.get(id)?.order ?? s2LessonById.get(id)?.order ?? fallback
const PAST_FROM = {
  be: { lessonId: 's2-u4-l1', order: orderOf('s2-u4-l1', 13) },
  ed: { lessonId: 's2-u4-l2', order: orderOf('s2-u4-l2', 14) },
  did: { lessonId: 's2-u5-l1', order: orderOf('s2-u5-l1', 17) },
}
const lexForms = new Set() // every single-word lexicon / sight / phonics spelling and listed form
const nonVerbLex = new Set() // lexicon words that are not verbs (left, lost …): not a past form
const verbBases = new Set() // verbs a regular -ed can come from
for (const w of [...s1Lexicon, ...s2Lexicon]) {
  const words = String(w.en ?? '').toLowerCase().trim().split(/\s+/)
  if (words.length === 1) {
    lexForms.add(words[0])
    if (w.pos !== 'v') nonVerbLex.add(words[0])
    for (const f of w.forms || []) lexForms.add(String(f).toLowerCase())
  }
  if (w.pos === 'v') verbBases.add(words[0]) // look for → look
}
for (const w of [...sightWords, ...wordsById.values()]) lexForms.add(String(w.en ?? '').toLowerCase())
const irregularPast = new Map() // past → verb (only pasts spelt unlike the base)
for (const v of irregularVerbs) {
  if (!isText(v?.past) || !isText(v?.base)) continue
  verbBases.add(norm(v.base))
  if (norm(v.past) !== norm(v.base)) irregularPast.set(norm(v.past), v)
}
// After these an -ed word is an adjective or passive (is closed, feel tired), not a past verb.
const ADJ_PREV = new Set('am is are be been being feel feels look looks get gets got very so too really quite a an the'.split(' '))
const BE_FORMS = new Set('am is are was were be been being'.split(' '))
const SUBJECTS = new Set('i you he she it we they this that there'.split(' '))
// p: the word before; p2: the one before that ("are you lost", "is it closed": be + subject + adjective).
const adjPrev = (p, p2 = '') => ADJ_PREV.has(p) || /'(s|re|m)$/.test(p) || (SUBJECTS.has(p) && BE_FORMS.has(p2))

/**
 * Past forms in a text that come before they are taught at S2 lesson order `order`.
 * @returns {{ form: string, why: string }[]}
 */
function earlyPast(text, order, glossed = new Set()) {
  if (!lemma) return []
  const out = []
  let prev = ''
  let prev2 = ''
  for (const tok of lemma.tokenize(text)) {
    if (tok.type === 'space') continue
    if (tok.type === 'punct') {
      prev = ''
      prev2 = ''
      continue
    }
    const raw = lemma.normWord(tok.text)
    const w = raw.endsWith("n't") ? raw.slice(0, -3) : raw
    const p = prev
    const p2 = prev2
    prev2 = prev
    prev = raw
    if (glossed.has(w)) continue
    if (w === 'was' || w === 'were') {
      if (order < PAST_FROM.be.order) out.push({ form: w, why: `from ${PAST_FROM.be.lessonId}` })
    } else if (w === 'did') {
      if (order < PAST_FROM.did.order) out.push({ form: w, why: `from ${PAST_FROM.did.lessonId}` })
    } else if (irregularPast.has(w)) {
      const v = irregularPast.get(w)
      const from = itemOrder(v)
      // "I'm lost", "it's made in …": an adjective / passive after be, feel, get …, not a past verb.
      if (!nonVerbLex.has(w) && !adjPrev(p, p2) && order < from) {
        const at = introducedIn.get(v.id) || v.lessonId
        out.push({ form: w, why: at ? `${v.id} from ${at}` : `${v.id}, in no lesson` })
      }
    } else if (/^[a-z]{3,}ed$/.test(w) && !lexForms.has(w) && !adjPrev(p, p2) && order < PAST_FROM.ed.order) {
      if (lemma.deriveLemmas(w).some((d) => d.rule === 'ed' && verbBases.has(d.lemma))) {
        out.push({ form: w, why: `-ed from ${PAST_FROM.ed.lessonId}` })
      }
    }
  }
  return out
}
/** The English an S2 lesson shows (dialogue, reader, exercises, output, pron), as [where, text]. */
function lessonTexts(l) {
  const out = []
  const add = (where, x) => {
    if (isText(x)) out.push([where, x])
  }
  add('titleEn', l.titleEn)
  ;(l.dialogue?.lines || []).forEach((ln, k) => add(`dialogue ${k + 1}`, ln?.en))
  add('reader', l.reader?.titleEn)
  ;(l.reader?.sentences || []).forEach((s, k) => add(`reader ${k + 1}`, s?.en))
  for (const ex of l.exercises || []) {
    const w = ex?.id || ex?.type
    for (const f of ['prompt', 'sentence', 'text', 'from']) add(w, ex?.[f])
    add(w, ex?.promptAudio?.text)
    for (const f of ['options', 'answers', 'alternatives', 'words', 'extra']) for (const x of ex?.[f] || []) add(w, x)
    for (const pr of ex?.pairs || []) {
      add(w, pr?.left)
      add(w, pr?.right)
    }
  }
  for (const x of l.output?.templates || []) add('output', x)
  for (const k of ['fail', 'pass', 'good']) add(`output ${k}`, l.output?.anchors?.[k]?.en)
  for (const ex of l.pron?.examples || []) add('pron', ex?.en)
  return out
}
/** One warning per file: the past forms used before they are taught, with where each first occurs. */
function reportEarlyPast(where, texts, order, glossed) {
  const first = new Map()
  for (const [at, text] of texts) {
    for (const h of earlyPast(text, order, glossed)) if (!first.has(h.form)) first.set(h.form, `${h.form} (${h.why}; ${at})`)
  }
  if (first.size) warn(`${where}: past forms before they are taught: ${[...first.values()].join(', ')}`)
}
for (const { file, data: l } of s2Lessons) {
  if (Number.isInteger(l.order)) reportEarlyPast(file, lessonTexts(l), l.order, new Set())
}

const STORY_NEW_WORDS = 0.05
const storyAfter = new Map()
let storyWords = 0
let storyGlossaryWords = 0
for (const { file, name, data: r } of s2Stories) {
  const where = file
  const m = /^st(\d{2})$/.exec(name)
  if (!m) err(`${where}: file name should be stNN.json`)
  else {
    if (r.id !== `s2-st${m[1]}`) err(`${where}: id "${r.id}" should be "s2-st${m[1]}"`)
    if (r.order !== Number(m[1])) err(`${where}: order ${r.order} should be ${Number(m[1])}`)
  }
  if (r.stage !== 2) err(`${where}: stage should be 2`)
  if (!isText(r.titleEn) || !isText(r.titleZh)) err(`${where}: needs titleEn and titleZh`)
  if (!Number.isInteger(r.unit)) err(`${where}: unit must be an integer`)
  if (r.episode != null && !Number.isInteger(r.episode)) err(`${where}: episode must be an integer`)
  else if (r.episode == null) warn(`${where}: missing episode`)
  else if (r.episode !== r.order) warn(`${where}: episode ${r.episode} differs from order ${r.order}`)
  const lesson = s2LessonById.get(r.afterLessonId)
  if (!lesson) err(`${where}: afterLessonId "${r.afterLessonId}" is not an S2 lesson`)
  else {
    if (r.unit !== lesson.unit) err(`${where}: unit ${r.unit} but ${lesson.id} is in unit ${lesson.unit}`)
    if (storyAfter.has(r.afterLessonId)) err(`${where}: ${r.afterLessonId} already has story ${storyAfter.get(r.afterLessonId)}`)
    else storyAfter.set(r.afterLessonId, r.id)
  }
  // M3b: the SYLLABUS.md story slot table fixes where each episode goes.
  const slot = syllabus.stories.get(r.id)
  if (syllabus.found && !slot) err(`${where}: ${r.id} is not in the SYLLABUS.md story slot table`)
  else if (slot) {
    if (r.afterLessonId !== slot.afterLessonId) err(`${where}: afterLessonId ${r.afterLessonId} but SYLLABUS.md puts ${r.id} after ${slot.afterLessonId}`)
    if (Number.isInteger(r.episode) && r.episode !== slot.episode) err(`${where}: episode ${r.episode} but SYLLABUS.md says ${slot.episode}`)
  }

  storyWords += checkSentences(r.sentences, where, { minWords: STORY_WORDS[0], maxWords: STORY_WORDS[1] })

  // M3b: new words ≤ 5% (README: tokens that map to no item taught by afterLessonId, names and
  // glossary words excluded, over all tokens) and the tense progression.
  if (lesson && lemma) {
    const glossary = (r.glossary || []).filter((g) => isText(g?.en))
    const { total, unknown } = unknownWords(r.sentences, knownIndex(lesson.order, glossary, r.order))
    if (total && unknown.length / total > STORY_NEW_WORDS) {
      warn(
        `${where}: ${unknown.length} of ${total} words (${((100 * unknown.length) / total).toFixed(1)}%) are not taught by ${lesson.id} ` +
          `nor glossed (max ${STORY_NEW_WORDS * 100}%): ${uniq(unknown).join(', ')}`,
      )
    }
    const glossed = new Set(glossary.flatMap((g) => norm(g.en).split(/\s+/)))
    const texts = [
      ['titleEn', r.titleEn],
      ...(r.sentences || []).map((s, k) => [`sentence ${k + 1}`, s?.en]),
      ...(r.questions || []).flatMap((q, k) => [[`question ${k + 1}`, q?.prompt], ...(q?.options || []).map((o) => [`question ${k + 1}`, o])]),
    ].filter(([, t]) => isText(t))
    reportEarlyPast(where, texts, lesson.order, glossed)
  }

  const gl = r.glossary || []
  storyGlossaryWords += gl.length
  if (gl.length < STORY_GLOSSARY[0] || gl.length > STORY_GLOSSARY[1]) {
    err(`${where}: glossary has ${gl.length} words (should be ${STORY_GLOSSARY[0]}–${STORY_GLOSSARY[1]})`)
  }
  if (new Set(gl.map((g) => norm(g?.en))).size !== gl.length) err(`${where}: glossary lists a word twice`)
  const notInText = new Set(missingGlossary(r.sentences || [], gl.filter((g) => isText(g?.en))))
  gl.forEach((g, k) => {
    const gw = `${where} glossary ${k + 1}${isText(g?.en) ? ` "${g.en}"` : ''}`
    if (!isText(g?.en) || !isText(g?.zh) || !isText(g?.ipa)) err(`${gw}: needs en, zh and ipa`)
    if (isText(g?.en) && notInText.has(g.en)) err(`${gw}: not found in the text (the page highlights a phrase only when its words stand together; only its first word may change form)`)
    // Glossing a word a later lesson teaches is right (the learner does not know it yet); glossing
    // one already taught is not.
    const lexId = isText(g?.en) ? allLexEn.get(norm(g.en)) : null
    const lexItem = lexId && (lexById.get(lexId) || s2LexById.get(lexId))
    if (lexItem && (!lesson || !s2LexById.has(lexId) || itemOrder(lexItem) <= lesson.order)) {
      warn(`${gw}: already taught as ${lexId}${s2LexById.has(lexId) ? ` (${introducedIn.get(lexId) || lexItem.lessonId})` : ''}; glossary words are for words not taught yet`)
    }
  })

  checkQuestions(r.questions, where, { count: STORY_QUESTIONS, idPrefix: r.id, seenIds: readerQuestionIds })
}
// M3b: stories the SYLLABUS.md slot table plans that do not exist yet.
{
  const have = new Set(s2Stories.map((s) => s.data.id))
  for (const [id, slot] of syllabus.stories) if (!have.has(id)) group('warn', 's2/stories: planned in SYLLABUS.md but missing', `${id} (after ${slot.afterLessonId})`)
}
for (let i = 1; i < s2Stories.length; i++) {
  const a = s2LessonById.get(s2Stories[i - 1].data.afterLessonId)
  const b = s2LessonById.get(s2Stories[i].data.afterLessonId)
  if (a && b && b.order < a.order) err(`${s2Stories[i].file}: comes after ${s2Stories[i - 1].data.id} but its lesson is earlier`)
}

/* ---------- M4a: what the learner knows after an S3 lesson ---------- */
const s3LessonById = new Map(s3Lessons.map((l) => [l.data.id, l.data]))
const s3Order = (id) => s3LessonById.get(id)?.order ?? Infinity
const s3ItemOrder = (x) => s3Order(introducedIn.get(x.id) || x.lessonId)
// New names of S3 (content/s3/SYLLABUS.md 课文人物): not new words.
const S3_NAMES = ['Tom', 'Kate', 'San Francisco', 'Chicago', 'Park Hotel', 'Green Street', 'City Clinic', 'National Day', 'Grandma']
const s3NameEntries = S3_NAMES.map((n) => ({ id: `name_${n}`, en: n, pos: 'name' }))
const s2StoryWords = s2Stories.flatMap((s) => glossEntries(s.data.glossary || [], 'rw'))
// Function words an S3 grammar card teaches without a lexicon item (no SRS card of their own): bare
// "be" (be going to, g_going_to) and "will" / "'ll" (g_will_offers); M4b: than (g_comparatives), most
// (g_superlatives), as (g_as_as), while (g_when_while), should (g_should), must (g_have_to_must),
// if (g_first_conditional), probably (g_probably_could). Known from the card's lesson on.
const S3_GRAMMAR_WORDS = [
  { en: 'be', lessonId: 's3-u1-l1', card: 'g_going_to' },
  { en: 'will', lessonId: 's3-u1-l3', card: 'g_will_offers' },
  { en: 'll', lessonId: 's3-u1-l3', card: 'g_will_offers' },
  { en: 'than', lessonId: 's3-u2-l1', card: 'g_comparatives' },
  { en: 'most', lessonId: 's3-u2-l2', card: 'g_superlatives' },
  { en: 'as', lessonId: 's3-u2-l3', card: 'g_as_as' },
  { en: 'while', lessonId: 's3-u3-l5', card: 'g_when_while' },
  { en: 'should', lessonId: 's3-u4-l1', card: 'g_should' },
  { en: 'must', lessonId: 's3-u4-l2', card: 'g_have_to_must' },
  { en: 'if', lessonId: 's3-u4-l4', card: 'g_first_conditional' },
  { en: 'probably', lessonId: 's3-u6-l3', card: 'g_probably_could' },
]
for (const g of S3_GRAMMAR_WORDS) {
  // Checked once the lesson exists (the card comes with it).
  if (!grammarIds.has(g.card) && s3LessonIds.has(g.lessonId)) err(`check-content S3_GRAMMAR_WORDS: grammar card ${g.card} (for "${g.en}", ${g.lessonId}) does not exist`)
  const plan = s3Syllabus.lessons.get(g.lessonId)
  if (plan?.grammarCardId && plan.grammarCardId !== g.card) warn(`check-content S3_GRAMMAR_WORDS: "${g.en}" is listed under ${g.card} but content/s3/SYLLABUS.md gives ${g.lessonId} ${plan.grammarCardId}`)
}
const grammarWordEntries = (order) =>
  S3_GRAMMAR_WORDS.filter((g) => s3Order(g.lessonId) <= order).map((g) => ({ id: `gw_${g.en}`, en: g.en, pos: 'grammar' }))
/**
 * lemma index of everything taught up to S3 lesson order `order` (all of S0–S2 plus the S3 words,
 * phrases and chunks of the lessons up to it), the course and story names, every S1 reader / S2
 * story glossary word, the glossaries of the S3 readers before `readerOrder` and `glossary`.
 */
function knownIndexS3(order, glossary = [], readerOrder = Infinity) {
  if (!lemma) return null
  const s3Taught = s3Lexicon.filter((x) => s3ItemOrder(x) <= order)
  return lemma.createLemmaIndex({
    words: [...wordsById.values()],
    sightWords,
    lexicon: [
      ...s1Lexicon,
      ...s2Lexicon,
      ...s3Taught,
      ...s0s1ChunkWords,
      ...phraseWords(s2Lexicon),
      ...chunkWords(s2Chunks),
      ...phraseWords(s3Taught),
      ...chunkWords(s3Chunks.filter((c) => s3ItemOrder(c) <= order)),
      ...nameEntries,
      ...s3NameEntries,
      ...grammarWordEntries(order),
    ],
    irregularVerbs,
    readerWords: [
      ...s1ReaderWords,
      ...s2StoryWords,
      ...s3Readers.filter((r) => (r.data.order ?? Infinity) < readerOrder).flatMap((r) => glossEntries(r.data.glossary || [], 'rw')),
      ...glossEntries(glossary, 'gl'),
    ],
  })
}

/* ---------- M4a: S3 readers (s3/readers/rNN.json) ---------- */
const S3_READER_WORDS = [200, 250]
const S3_READER_GLOSSARY = [4, 8]
const S3_READER_KINDS = new Set(['email', 'notice', 'profile', 'story', 'article'])
const s3ReaderAfter = new Map()
let s3ReaderWords = 0
let s3ReaderGlossaryWords = 0
for (const { file, name, data: r } of s3Readers) {
  const where = file
  const m = /^r(\d{2})$/.exec(name)
  if (!m) err(`${where}: file name should be rNN.json`)
  else {
    if (r.id !== `s3-r${m[1]}`) err(`${where}: id "${r.id}" should be "s3-r${m[1]}"`)
    if (r.order !== Number(m[1])) err(`${where}: order ${r.order} should be ${Number(m[1])}`)
  }
  if (r.stage !== 3) err(`${where}: stage should be 3`)
  if (!isText(r.titleEn) || !isText(r.titleZh)) err(`${where}: needs titleEn and titleZh`)
  if (!Number.isInteger(r.unit)) err(`${where}: unit must be an integer`)

  // kind and header (README: email { from, to, subject }; notice { titleEn }; else null)
  if (!S3_READER_KINDS.has(r.kind)) err(`${where}: kind "${r.kind}" should be one of ${[...S3_READER_KINDS].join(', ')}`)
  const h = r.header
  if (r.kind === 'email') {
    if (!h || typeof h !== 'object') err(`${where}: an email needs header { from, to, subject }`)
    else for (const f of ['from', 'to', 'subject']) if (!isText(h[f])) err(`${where}: header.${f} is missing (email)`)
  } else if (r.kind === 'notice') {
    if (!h || typeof h !== 'object' || !isText(h.titleEn)) err(`${where}: a notice needs header { titleEn }`)
  } else if (h != null && S3_READER_KINDS.has(r.kind)) warn(`${where}: header is only for email and notice readers (use null)`)
  if (r.kind === 'story' && r.episode == null) warn(`${where}: a story reader needs episode (the Mei series continues from S2)`)
  if (r.episode != null && !Number.isInteger(r.episode)) err(`${where}: episode must be an integer`)

  // afterLessonId: an S3 lesson (planned lessons not written yet: reported, the word checks wait)
  const lesson = s3LessonById.get(r.afterLessonId)
  const planned = s3Syllabus.lessons.get(r.afterLessonId)
  if (!lesson && !planned) err(`${where}: afterLessonId "${r.afterLessonId}" is not an S3 lesson`)
  else if (!lesson) warn(`${where}: afterLessonId ${r.afterLessonId} is not written yet (new-word ratio not checked)`)
  const unit = lesson?.unit ?? planned?.unit
  if (unit != null && r.unit !== unit) err(`${where}: unit ${r.unit} but ${r.afterLessonId} is in unit ${unit}`)
  if (isText(r.afterLessonId)) {
    if (s3ReaderAfter.has(r.afterLessonId)) err(`${where}: ${r.afterLessonId} already has reader ${s3ReaderAfter.get(r.afterLessonId)}`)
    else s3ReaderAfter.set(r.afterLessonId, r.id)
  }
  // content/s3/SYLLABUS.md reader table: slot, kind and episode
  const slot = s3Syllabus.readers.get(r.id)
  if (s3Syllabus.readers.size && !slot) err(`${where}: ${r.id} is not in the content/s3/SYLLABUS.md reader table`)
  else if (slot) {
    if (r.afterLessonId !== slot.afterLessonId) err(`${where}: afterLessonId ${r.afterLessonId} but SYLLABUS.md puts ${r.id} after ${slot.afterLessonId}`)
    if (S3_READER_KINDS.has(slot.kind) && r.kind !== slot.kind) err(`${where}: kind ${r.kind} but SYLLABUS.md plans ${slot.kind}`)
    if (slot.episode != null && r.episode !== slot.episode) err(`${where}: episode ${r.episode} but SYLLABUS.md says ${slot.episode}`)
    if (slot.episode == null && r.episode != null) warn(`${where}: episode ${r.episode} but SYLLABUS.md plans no episode here`)
  }

  s3ReaderWords += checkSentences(r.sentences, where, { minWords: S3_READER_WORDS[0], maxWords: S3_READER_WORDS[1] })

  const gl = r.glossary || []
  s3ReaderGlossaryWords += gl.length
  if (gl.length < S3_READER_GLOSSARY[0] || gl.length > S3_READER_GLOSSARY[1]) {
    err(`${where}: glossary has ${gl.length} words (should be ${S3_READER_GLOSSARY[0]}–${S3_READER_GLOSSARY[1]})`)
  }
  if (new Set(gl.map((g) => norm(g?.en))).size !== gl.length) err(`${where}: glossary lists a word twice`)
  const notInText = new Set(missingGlossary(r.sentences || [], gl.filter((g) => isText(g?.en))))
  gl.forEach((g, k) => {
    const gw = `${where} glossary ${k + 1}${isText(g?.en) ? ` "${g.en}"` : ''}`
    if (!isText(g?.en) || !isText(g?.zh) || !isText(g?.ipa)) err(`${gw}: needs en, zh and ipa`)
    if (isText(g?.en) && notInText.has(g.en)) err(`${gw}: not found in the text (the page highlights a phrase only when its words stand together; only its first word may change form)`)
    if (!isText(g?.en)) return
    // A word S0–S2 taught, or an S3 word of this lesson or earlier, is not glossed again.
    const old = allLexEn.get(norm(g.en))
    const s3 = s3Lexicon.find((w) => norm(w.en) === norm(g.en))
    if (old) warn(`${gw}: already taught as ${old}; glossary words are for words not taught yet`)
    else if (s3 && lesson && s3ItemOrder(s3) <= lesson.order) warn(`${gw}: already taught as ${s3.id} (${introducedIn.get(s3.id) || s3.lessonId}); glossary words are for words not taught yet`)
    else if (s3 && isText(g.zh) && isText(s3.zh) && !zhOverlap(g.zh, s3.zh)) {
      warn(`${gw}: means "${g.zh}" but ${s3.id}, taught later, means "${s3.zh}"; the rw_ twin would mix the two senses`)
    }
  })

  // New words ≤ 5% (same counting as the S2 stories), and none in the questions.
  if (lesson && lemma) {
    const glossary = gl.filter((g) => isText(g?.en))
    const idx = knownIndexS3(lesson.order, glossary, r.order)
    const { total, unknown } = unknownWords(r.sentences, idx)
    if (total && unknown.length / total > STORY_NEW_WORDS) {
      warn(
        `${where}: ${unknown.length} of ${total} words (${((100 * unknown.length) / total).toFixed(1)}%) are not taught by ${lesson.id} ` +
          `nor glossed (max ${STORY_NEW_WORDS * 100}%): ${uniq(unknown).join(', ')}`,
      )
    }
    const qWords = uniq(unknownWords((r.questions || []).flatMap((q) => [q?.prompt, ...(q?.options || [])]).filter(isText), idx).unknown)
    if (qWords.length) warn(`${where}: questions use words not taught by ${lesson.id} (SYLLABUS: no new words in questions): ${qWords.join(', ')}`)
  }

  checkQuestions(r.questions, where, { count: 5, idPrefix: r.id, seenIds: readerQuestionIds })
  ;(r.questions || []).forEach((q, j) => {
    if (!isText(q?.explainZh)) err(`${where} question ${j + 1}: missing explainZh`)
  })
}
{
  const have = new Set(s3Readers.map((r) => r.data.id))
  for (const [id, slot] of s3Syllabus.readers) {
    if (!have.has(id) && s3LessonById.has(slot.afterLessonId)) group('warn', 's3/readers: planned in SYLLABUS.md after a lesson that exists, but missing', `${id} (after ${slot.afterLessonId})`)
  }
}
for (let i = 1; i < s3Readers.length; i++) {
  const a = s3LessonById.get(s3Readers[i - 1].data.afterLessonId)
  const b = s3LessonById.get(s3Readers[i].data.afterLessonId)
  if (a && b && b.order < a.order) err(`${s3Readers[i].file}: comes after ${s3Readers[i - 1].data.id} but its lesson is earlier`)
}

/* ---------- M3a: reader words (rw_ ids, content/index.js readerWordsById) ---------- */
// The first reader that glosses a word owns its rw_ id; later readers share that SRS item. Warn when
// the shared item would be confusing: different spellings that make the same id, or another meaning.
const rwIdOf = (en) =>
  `rw_${String(en ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')}`
const rwOwner = new Map() // rw id -> { en, zh, reader }
for (const { data: r } of [...s1Readers, ...s2Stories, ...s3Readers]) {
  for (const g of r.glossary || []) {
    if (!isText(g?.en)) continue
    const id = rwIdOf(g.en)
    if (id === 'rw_') {
      err(`${r.id} glossary "${g.en}": makes an empty rw_ id (needs a letter or digit)`)
      continue
    }
    const first = rwOwner.get(id)
    if (!first) {
      rwOwner.set(id, { en: g.en, zh: g.zh, reader: r.id })
      continue
    }
    if (first.reader === r.id) continue
    if (first.en.toLowerCase() !== g.en.toLowerCase()) {
      warn(`${r.id} glossary "${g.en}": same reader-word id ${id} as "${first.en}" in ${first.reader}; both become one SRS item`)
    } else if (isText(g.zh) && g.zh !== first.zh) {
      warn(`${r.id} glossary "${g.en}": means "${g.zh}" here but "${first.zh}" in ${first.reader}; the SRS item ${id} keeps the first meaning`)
    }
  }
}

/* ---------- M2a / M2b: gate tests ---------- */
const SKILLS = new Set(['letter-sound', 'phonics', 'pairs', 'chunk-meaning', 'vocab', 'grammar', 'listening', 'reading', 'writing'])
// M3b: skills only the S2 gate has (README "tests/s2.json").
const S2_SKILLS = new Set(['irregular', 'dialogue', 'speaking'])
// M4b: skills only the S3 gate has (README "M4b additions > tests/s3.json").
const S3_GATE_SKILLS = new Set(['appropriate', 'email'])
// README "M4b additions": the six core S3 tags (grammar-core, ≥ 8 bank items each) and the others (≥ 4 each).
const S3_CORE_TAGS = new Set(['future', 'comparison', 'modal', 'past-continuous', 'conditional', 'relative'])
/** S3 grammar cards planned in content/s3/SYLLABUS.md → the lesson that teaches each. */
const s3CardLesson = new Map([...s3Syllabus.lessons].filter(([, p]) => p.grammarCardId).map(([id, p]) => [p.grammarCardId, id]))
const GRAMMAR_TAGS = new Set(['be', 'third-person-s', 'do-does', 'there-be', 'can', 'a-an', 'plural', 'this-that', 'have-has', 'wh', 'prep', 'imperative'])
const LISTENING_TAGS = new Set(['number', 'price', 'time', 'personal'])
const isRatio = (x) => typeof x === 'number' && x >= 0 && x <= 1
const BANK_SKILLS = new Set(['grammar', 'reading', 'writing', 'dialogue', 'speaking', 'appropriate', 'email'])
// S3 gate sections that draw from tests/s3-*-bank.json (lib/gates.js bank(); speaking reads it directly).
const S3_BANK_SKILLS = new Set(['grammar', 'reading', 'dialogue', 'appropriate', 'email'])
const s3CardsMissing = [] // "id (lesson)" of tagCards cards whose lesson is not written yet
for (const { file, data: t } of tests) {
  const where = file
  const stage = Number.isInteger(t.stage) ? t.stage : t.id === 'test_s2' ? 2 : 1
  const gTags = stage >= 3 ? S3_TAGS : stage >= 2 ? S2_TAGS : GRAMMAR_TAGS
  if (!isText(t.titleZh)) err(`${where}: missing titleZh`)
  if (!isRatio(t.passTotal)) err(`${where}: passTotal must be between 0 and 1`)
  if (!(t.retestDays > 0)) err(`${where}: retestDays must be positive`)
  if (t.softUnlock != null && !(t.softUnlock.fails > 0 && t.softUnlock.days > 0)) {
    err(`${where}: softUnlock needs positive fails and days`)
  }
  const secs = t.sections || []
  if (!secs.length) err(`${where}: no sections`)
  if (new Set(secs.map((s) => s.id)).size !== secs.length) err(`${where}: duplicate section ids`)
  for (const s of secs) {
    const sw = `${where} section ${s.id}`
    if (!isText(s.id) || !isText(s.titleZh)) err(`${sw}: needs id and titleZh`)
    if (S2_SKILLS.has(s.skill)) {
      if (stage < 2) err(`${sw}: skill "${s.skill}" exists only in the S2 gate`)
    } else if (S3_GATE_SKILLS.has(s.skill)) {
      if (stage < 3) err(`${sw}: skill "${s.skill}" exists only in the S3 gate`)
    } else if (!SKILLS.has(s.skill)) err(`${sw}: unknown skill "${s.skill}"`)
    if (!Number.isInteger(s.count) || s.count <= 0) err(`${sw}: count must be a positive integer`)
    if (s.passSub != null && !isRatio(s.passSub)) err(`${sw}: passSub must be between 0 and 1`)
    if (s.skill === 'grammar') {
      if (!isTextList(s.tags)) err(`${sw}: grammar sections need a non-empty tags list`)
      else for (const tag of s.tags) if (!gTags.has(tag)) err(`${sw}: unknown grammar tag "${tag}"`)
    }
    // M3b section fields: bank, draw, passages (lib/gates.js).
    if (stage >= 3) {
      // M4b: the S3 gate draws everything but vocab from the S3 bank (tests/s3-*-bank.json).
      if (s.bank != null && s.bank !== 's3') err(`${sw}: bank "${s.bank}" should be "s3"`)
      if (S3_BANK_SKILLS.has(s.skill) && s.bank !== 's3') err(`${sw}: needs bank: "s3" (tests/s3-*-bank.json)`)
    } else {
      if (s.bank != null && s.bank !== 's1' && s.bank !== 's2') err(`${sw}: bank "${s.bank}" should be "s2" (or "s1")`)
      // grammar / reading / writing fall back to the S1 bank without it (dialogue / speaking default to s2).
      if (stage >= 2 && ['grammar', 'reading', 'writing'].includes(s.skill) && s.bank !== 's2') {
        err(`${sw}: needs bank: "s2" (otherwise it draws from tests/s1-bank.json)`)
      }
    }
    if (s.bank != null && !BANK_SKILLS.has(s.skill)) warn(`${sw}: bank is ignored for skill "${s.skill}"`)
    if (s.draw != null) {
      const d = s.draw
      // S3 adds draw.s3 (README "M4b additions": { s1, s2, s3 }).
      const drawKeys = stage >= 3 ? ['s1', 's2', 's3'] : ['s1', 's2']
      if (s.skill !== 'vocab') err(`${sw}: draw is only for vocab sections`)
      if (!d || typeof d !== 'object' || Array.isArray(d)) err(`${sw}: draw must be an object { ${drawKeys.join(', ')} }`)
      else {
        for (const [k, n] of Object.entries(d)) {
          if (!drawKeys.includes(k)) err(`${sw}: draw.${k} (only ${drawKeys.join(stage >= 3 ? ', ' : ' and ')})`)
          else if (!Number.isInteger(n) || n < 0) err(`${sw}: draw.${k} must be a non-negative integer`)
        }
        const sum = drawKeys.reduce((a, k) => a + (Number.isInteger(d[k]) ? d[k] : 0), 0)
        if (Number.isInteger(s.count) && sum !== s.count) err(`${sw}: draw adds up to ${sum}, count is ${s.count}`)
        if (stage >= 3 && !d.s3) warn(`${sw}: draw.s3 is 0; the S3 gate should test S3 words`)
      }
    } else if (stage >= 2 && s.skill === 'vocab') warn(`${sw}: no draw ({ s1, s2${stage >= 3 ? ', s3' : ''} }); it would draw S1 items only`)
    if (s.rate != null) {
      // M4b: the dialogue speed (README: S3 gate 0.95).
      if (s.skill !== 'dialogue') warn(`${sw}: rate is only used by dialogue sections`)
      if (typeof s.rate !== 'number' || !(s.rate >= 0.5 && s.rate <= 1.2)) err(`${sw}: rate must be a number between 0.5 and 1.2 (got ${JSON.stringify(s.rate)})`)
    }
    if (stage >= 3 && s.skill === 'speaking') {
      // S3 speaking: readAloud sentences + situations (lib/gates.js: readAloud defaults to 5, situations to the rest).
      for (const k of ['readAloud', 'situations']) {
        if (s[k] != null && (!Number.isInteger(s[k]) || s[k] < 0)) err(`${sw}: ${k} must be a non-negative integer`)
      }
      const read = Number.isInteger(s.readAloud) ? s.readAloud : 5
      const sit = Number.isInteger(s.situations) ? s.situations : (s.count || 0) - read
      if (Number.isInteger(s.count) && read + sit !== s.count) err(`${sw}: ${read} read-aloud + ${sit} situations, count is ${s.count}`)
      else if (sit < 1) err(`${sw}: count ${s.count} leaves no situations after ${read} read-aloud sentences (README: 5 + 2)`)
      if (s.passSub != null) warn(`${sw}: passSub is ignored (speaking is saved, not scored)`)
    }
    if (stage >= 3 && s.skill === 'email' && s.passSub == null) warn(`${sw}: no passSub (README: writing ≥ 0.75, 6 of 8)`)
    if (s.passages != null) {
      if (s.skill !== 'reading') err(`${sw}: passages is only for reading sections`)
      if (!Number.isInteger(s.passages) || s.passages < 1) err(`${sw}: passages must be a positive integer`)
      else if (Number.isInteger(s.count) && s.count !== 5 * s.passages) err(`${sw}: count ${s.count} but ${s.passages} passage(s) x 5 questions = ${5 * s.passages}`)
    }
  }
  if (t.tagCards != null) {
    // Cards must exist once every lesson of the stage is written; before that a missing card is planned.
    // S3 (M4b): a card must exist once the lesson that teaches it (content/s3/SYLLABUS.md) is written.
    const allLessons =
      stage >= 3 ? s3Lessons.length >= S3_BUDGET_LESSONS : stage >= 2 ? s2Lessons.length >= S2_BUDGET_LESSONS : s1Lessons.length >= 24
    if (typeof t.tagCards !== 'object' || Array.isArray(t.tagCards)) err(`${where}: tagCards must be an object`)
    else {
      for (const [tag, ids] of Object.entries(t.tagCards)) {
        if (!gTags.has(tag)) err(`${where} tagCards: unknown grammar tag "${tag}"`)
        if (!isTextList(ids)) err(`${where} tagCards.${tag}: must be a non-empty list of grammar card ids`)
        else {
          for (const id of ids) {
            if (grammarIds.has(id)) continue
            if (stage >= 3 && !allLessons) {
              const at = s3CardLesson.get(id)
              if (!at || s3LessonIds.has(at)) err(`${where} tagCards.${tag}: grammar card "${id}" does not exist (no content/grammar/${id}.json${at ? `; ${at} teaches it` : ', not planned in content/s3/SYLLABUS.md'})`)
              else s3CardsMissing.push(`${id} (${at})`)
              continue
            }
            if (allLessons) err(`${where} tagCards.${tag}: grammar card "${id}" does not exist (no content/grammar/${id}.json)`)
            else warn(`${where} tagCards.${tag}: grammar card "${id}" does not exist yet`)
          }
        }
      }
      const used = new Set(secs.filter((s) => s.skill === 'grammar').flatMap((s) => s.tags || []))
      for (const tag of used) if (!t.tagCards[tag]) warn(`${where} tagCards: no cards for tag "${tag}"`)
      // S3: appropriateness misses count under register (lib/gates.js), which needs cards too.
      if (stage >= 3 && secs.some((s) => s.skill === 'appropriate') && !t.tagCards.register) warn(`${where} tagCards: no cards for tag "register" (the appropriate section)`)
      if (stage >= 3 && s3Syllabus.found) {
        // content/s3/SYLLABUS.md: the gate links what the unit quizzes link, plus the U6 cards it names.
        const planned = {}
        for (const src of [...[...s3Syllabus.quizzes.values()].map((q) => q.tagCards), s3Syllabus.gateTagCards]) {
          for (const [tag, ids] of Object.entries(src || {})) planned[tag] = uniq([...(planned[tag] || []), ...ids])
        }
        for (const [tag, ids] of Object.entries(planned)) {
          const have = isTextList(t.tagCards[tag]) ? t.tagCards[tag] : []
          const missing = ids.filter((id) => !have.includes(id))
          if (missing.length) warn(`${where} tagCards.${tag}: content/s3/SYLLABUS.md links ${missing.join(', ')} (missing here)`)
        }
        const linked = new Set(Object.values(t.tagCards).flat())
        const unlinked = [...s3CardLesson.keys()].filter((id) => !linked.has(id))
        if (unlinked.length) warn(`${where} tagCards: S3 grammar cards no tag links to: ${unlinked.join(', ')}`)
      }
    }
  }
  if (stage >= 3) {
    // M4b: each S3 tag in one grammar section only (a tag drawn twice is asked twice as often).
    const seenTag = new Map()
    for (const s of secs.filter((x) => x.skill === 'grammar')) {
      for (const tag of s.tags || []) {
        if (seenTag.has(tag)) warn(`${where} section ${s.id}: tag "${tag}" is also drawn by section ${seenTag.get(tag)}`)
        else seenTag.set(tag, s.id)
      }
    }
  }
}
for (const x of uniq(s3CardsMissing)) group('warn', 'tests/s3.json tagCards: cards of S3 lessons not written yet', x)

/* ---------- M2b: S1 gate question bank (tests/s1-bank.json) ---------- */
const testS1 = tests.find((t) => t.data.id === 'test_s1')?.data || null
if (s1Bank) {
  const where = 'tests/s1-bank.json'
  const bankIds = new Set()
  const bankId = (id, w) => {
    if (!isText(id)) return err(`${w}: missing id`)
    if (bankIds.has(id)) err(`${w}: duplicate id "${id}"`)
    bankIds.add(id)
  }
  const grammar = Array.isArray(s1Bank.grammar) ? s1Bank.grammar : (err(`${where}: grammar must be an array`), [])
  const listening = Array.isArray(s1Bank.listening) ? s1Bank.listening : (err(`${where}: listening must be an array`), [])
  const reading = Array.isArray(s1Bank.reading) ? s1Bank.reading : (err(`${where}: reading must be an array`), [])

  grammar.forEach((q, k) => {
    const qw = `${where} grammar ${q?.id || k + 1}`
    bankId(q?.id, qw)
    if (!GRAMMAR_TAGS.has(q?.tag)) err(`${qw}: unknown tag "${q?.tag}"`)
    if (q?.type === 'choice') checkChoice(q, qw)
    else if (q?.type === 'cloze') checkExercise(q, qw)
    else err(`${qw}: type must be choice or cloze (got "${q?.type}")`)
    if (!isText(q?.explainZh)) warn(`${qw}: missing explainZh`)
  })

  listening.forEach((q, k) => {
    const qw = `${where} listening ${q?.id || k + 1}`
    bankId(q?.id, qw)
    if (!LISTENING_TAGS.has(q?.tag)) err(`${qw}: unknown tag "${q?.tag}" (number, price, time, personal)`)
    if (!isText(q?.text)) err(`${qw}: missing text`)
    else if (needsSay(q.text) && !isText(q.say)) err(`${qw}: "${q.text}" has digits, $ or : and needs a say field`)
    if (!isText(q?.promptZh)) err(`${qw}: missing promptZh`)
    checkChoice({ ...q, prompt: q?.promptZh }, qw)
  })

  reading.forEach((p, k) => {
    const pw = `${where} reading ${p?.id || k + 1}`
    bankId(p?.id, pw)
    if (!isText(p?.titleEn)) err(`${pw}: missing titleEn`)
    checkSentences(p?.sentences, pw, { minWords: 70, maxWords: 90 })
    checkQuestions(p?.questions, pw, { count: 5, idPrefix: p?.id, seenIds: bankIds })
  })

  const w = s1Bank.writing
  if (!w || typeof w !== 'object') err(`${where}: missing writing`)
  else {
    if (!isText(w.promptZh)) err(`${where} writing: missing promptZh`)
    if (!isTextList(w.checklistZh)) err(`${where} writing: checklistZh must be a non-empty list`)
    for (const k of ['fail', 'pass', 'good']) {
      const a = w.anchors?.[k]
      if (!isText(a?.en) || !isText(a?.noteZh)) err(`${where} writing: anchor "${k}" needs en and noteZh`)
    }
  }

  // Pool sizes: at least 3× what one attempt draws. Warnings while the bank is empty, errors once it has items.
  const filled = grammar.length + listening.length + reading.length > 0
  const pool = filled ? err : warn
  const gSecs = (testS1?.sections || []).filter((s) => s.skill === 'grammar')
  const gPools = gSecs.length
    ? gSecs.map((s) => ({ label: `grammar section "${s.id}"`, tags: new Set(s.tags || []), need: 3 * (s.count || 0) }))
    : [
        { label: 'grammar be + third-person-s', tags: new Set(['be', 'third-person-s']), need: 45 },
        { label: 'grammar other tags', tags: new Set([...GRAMMAR_TAGS].filter((t) => t !== 'be' && t !== 'third-person-s')), need: 45 },
      ]
  for (const g of gPools) {
    const n = grammar.filter((q) => g.tags.has(q?.tag)).length
    if (n < g.need) pool(`${where}: ${g.label} has ${n} items (need ≥ ${g.need})`)
  }
  const lSec = (testS1?.sections || []).find((s) => s.skill === 'listening')
  const lNeed = Math.max(30, 3 * (lSec?.count || 0))
  if (listening.length < lNeed) pool(`${where}: listening has ${listening.length} items (need ≥ ${lNeed})`)
  if (reading.length < 3) pool(`${where}: reading has ${reading.length} passages (need ≥ 3)`)
  if (testS1) {
    const vSec = testS1.sections?.find((s) => s.skill === 'vocab')
    const spellable = s1Lexicon.filter((x) => /^[A-Za-z]+$/.test(x.en || '') && !x.say).length
    if (vSec && s1Lexicon.length + s1Chunks.length < 3 * vSec.count) {
      warn(`${where}: vocab section draws ${vSec.count} but the S1 lexicon + chunks have only ${s1Lexicon.length + s1Chunks.length} items`)
    }
    if (vSec && spellable < 30) warn(`tests/s1.json: only ${spellable} single-word lexicon items for typed spelling`)
  }
} else if (testS1) {
  warn('tests/s1.json: tests/s1-bank.json is missing')
}

/* ---------- M3b: S2 gate question bank (tests/s2-*-bank.json, merged like content/index.js s2TestBank) ---------- */
const testS2 = tests.find((t) => t.data.id === 'test_s2')?.data || null
const s2BankFiles = readDir('tests', /^s2-.+-bank\.json$/)
// Irregular past forms for the essay check, as lib/gates.js passes them to checkEssay.
const ESSAY_PAST_FORMS = uniq(irregularVerbs.map((v) => String(v?.past || '').toLowerCase()).filter(Boolean))
const ESSAY_SAME_AS_BASE = ESSAY_PAST_FORMS.filter((p) => irregularVerbs.some((v) => String(v?.base || '').toLowerCase() === p))
if (s2BankFiles.length || testS2) {
  const S2_BANK_ARRAYS = ['grammar', 'listening', 'reading']
  const S2_BANK_OBJECTS = ['writing', 'speaking']
  // Arrays concatenate in file-name order, objects replace (content/index.js); keep each item's file.
  const parts = { grammar: [], listening: [], reading: [] }
  const objects = { writing: null, speaking: null }
  for (const { file, data } of s2BankFiles) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      err(`${file}: must be an object ({ "grammar": [...] } etc.)`)
      continue
    }
    for (const [key, val] of Object.entries(data)) {
      if (S2_BANK_ARRAYS.includes(key)) {
        if (!Array.isArray(val)) err(`${file}: ${key} must be an array`)
        else parts[key].push(...val.map((item) => ({ file, item })))
      } else if (S2_BANK_OBJECTS.includes(key)) {
        if (val == null) continue
        if (typeof val !== 'object' || Array.isArray(val)) err(`${file}: ${key} must be an object or null`)
        else {
          if (objects[key]) warn(`${file}: ${key} replaces the one in ${objects[key].file} (objects do not merge)`)
          objects[key] = { file, item: val }
        }
      } else warn(`${file}: unknown key "${key}" (grammar, listening, reading, writing, speaking)`)
    }
  }
  if (!s2BankFiles.length) warn('tests/s2.json: no tests/s2-*-bank.json files')

  const bankIds = new Set()
  const bankId = (id, w, re, shape) => {
    if (!isText(id)) return err(`${w}: missing id`)
    if (bankIds.has(id)) err(`${w}: duplicate id "${id}"`)
    bankIds.add(id)
    if (re && !re.test(id)) err(`${w}: id "${id}" should look like ${shape}`)
  }
  const allKnown = knownIndex(Infinity)
  const untaught = [] // "word (item id)"
  const noteUntaught = (texts, id) => {
    for (const w of uniq(unknownWords(texts.filter(isText), allKnown).unknown)) untaught.push(`${w} (${id})`)
  }
  const secsBy = (skill) => (testS2?.sections || []).filter((s) => s.skill === skill)

  /* grammar: choice / cloze items, s2g-NNN */
  const grammar = parts.grammar
  const gSecs = secsBy('grammar')
  const drawnTags = new Set(gSecs.flatMap((s) => s.tags || []))
  const seenText = new Map()
  grammar.forEach(({ file, item: q }, k) => {
    const qw = `${file} ${q?.id || `grammar ${k + 1}`}`
    if (!q || typeof q !== 'object') return err(`${qw}: must be an object`)
    bankId(q.id, qw, /^s2g-\d{3,}$/, 's2g-NNN')
    if (!S2_TAGS.has(q.tag)) err(`${qw}: unknown tag "${q.tag}" (README: S2 tag list)`)
    else if (drawnTags.size && !drawnTags.has(q.tag)) warn(`${qw}: tag "${q.tag}" is not drawn by any grammar section of tests/s2.json`)
    if (q.type === 'choice') checkChoice(q, qw)
    else if (q.type === 'cloze') checkExercise(q, qw)
    else err(`${qw}: type must be choice or cloze (got "${q.type}")`)
    if (!isText(q.explainZh)) err(`${qw}: missing explainZh (README: on every item)`)
    const key = sentenceKey(q.type === 'cloze' ? q.sentence : q.prompt)
    if (key) {
      if (seenText.has(key)) warn(`${qw}: same ${q.type === 'cloze' ? 'sentence' : 'prompt'} as ${seenText.get(key)}`)
      else seenText.set(key, q.id)
    }
    noteUntaught([q.prompt, q.sentence?.replace(/_{2,}/g, ' '), ...(q.options || []), ...(q.answers || [])], q.id)
  })

  /* listening: dialogues s2l-NN */
  const DIALOGUE_TAGS = new Set('tense past did polite connector prep personal'.split(' '))
  const CAST = new Set('Lee Anna Ben Mia Nina Mei Sam Jun Tao Jenny Lily Mom'.split(' '))
  const NUMBER_WORDS = new Set(
    'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred'.split(' '),
  )
  const listening = parts.listening
  listening.forEach(({ file, item: d }, k) => {
    const dw = `${file} ${d?.id || `listening ${k + 1}`}`
    if (!d || typeof d !== 'object') return err(`${dw}: must be an object`)
    bankId(d.id, dw, /^s2l-\d{2,}$/, 's2l-NN')
    if (!isText(d.titleZh)) err(`${dw}: missing titleZh`)
    if (!DIALOGUE_TAGS.has(d.tag)) err(`${dw}: tag "${d.tag}" should be one of ${[...DIALOGUE_TAGS].join(' ')}`)
    const lines = Array.isArray(d.lines) ? d.lines : []
    if (lines.length < 4 || lines.length > 8) err(`${dw}: ${lines.length} lines (should be 4–8)`)
    lines.forEach((ln, j) => {
      if (!isText(ln?.speaker) || !isText(ln?.en)) err(`${dw}: line ${j + 1} needs speaker and en`)
      else if (/[\d$]/.test(ln.en) && !isText(ln.say)) err(`${dw}: line ${j + 1} "${ln.en}" has digits or $ and needs a say field`)
    })
    const speakers = uniq(lines.map((ln) => ln?.speaker).filter(isText))
    if (speakers.length !== 2) err(`${dw}: ${speakers.length} speakers (should be 2)`)
    for (const sp of speakers) if (!CAST.has(sp)) warn(`${dw}: speaker "${sp}" is not in the course cast (${[...CAST].join(', ')})`)
    const n = lines.reduce((a, ln) => a + plainWordCount(ln?.en), 0)
    if (lines.length && (n < 50 || n > 90)) err(`${dw}: ${n} words (should be 50–90)`)
    noteUntaught(lines.map((ln) => ln?.en), d.id)
    const qs = Array.isArray(d.questions) ? d.questions : []
    if (qs.length < 2 || qs.length > 3) err(`${dw}: ${qs.length} questions (should be 2–3)`)
    if (qs.length && !qs.some((q) => q?.type === 'cloze')) err(`${dw}: needs at least one cloze question`)
    qs.forEach((q, j) => {
      const qw = `${dw} question ${j + 1}`
      bankId(q?.id, qw)
      if (isText(q?.id) && isText(d.id) && q.id !== `${d.id}-q${j + 1}`) warn(`${qw}: id "${q.id}" should be "${d.id}-q${j + 1}"`)
      if (!isText(q?.explainZh)) warn(`${qw}: missing explainZh`)
      if (q?.type === 'cloze') {
        if (gapCount(q.sentence) !== 1) err(`${qw}: sentence must contain exactly one ___ (found ${gapCount(q.sentence)})`)
        if (!isTextList(q.answers)) return err(`${qw}: answers must be a non-empty list of strings`)
        for (const a of q.answers) if (/\s/.test(a.trim())) warn(`${qw}: answer "${a}" is more than one word (README: one word or number)`)
        const digits = q.answers.some((a) => /^\d+$/.test(a.trim()))
        const words = q.answers.some((a) => NUMBER_WORDS.has(a.trim().toLowerCase()))
        if (digits && !words) warn(`${qw}: answers have a number in digits but not in words (README: list both)`)
        if (words && !digits) warn(`${qw}: answers have a number word but not its digits (README: list both)`)
      } else if (q?.type === 'choice') {
        checkChoice({ ...q, prompt: q.promptZh }, qw) // reports a missing promptZh as "missing prompt"
        if (Array.isArray(q.options) && (q.options.length < 2 || q.options.length > 4)) err(`${qw}: needs 2–4 options`)
      } else err(`${qw}: type must be choice or cloze (got "${q?.type}")`)
    })
  })

  /* reading: passages s2rd-N */
  const reading = parts.reading
  const storyTitles = new Map(s2Stories.map((s) => [norm(s.data.titleEn), s.data.id]))
  const storySentences = new Map()
  for (const { data: s } of s2Stories) for (const x of s.sentences || []) if (isText(x?.en)) storySentences.set(sentenceKey(x.en), s.id)
  reading.forEach(({ file, item: p }, k) => {
    const pw = `${file} ${p?.id || `reading ${k + 1}`}`
    if (!p || typeof p !== 'object') return err(`${pw}: must be an object`)
    bankId(p.id, pw, /^s2rd-\d+$/, 's2rd-N')
    if (!isText(p.titleEn) || !isText(p.titleZh)) err(`${pw}: needs titleEn and titleZh`)
    checkSentences(p.sentences, pw, { minWords: 130, maxWords: 160 })
    checkQuestions(p.questions, pw, { count: 5, idPrefix: p.id, seenIds: bankIds })
    ;(p.questions || []).forEach((q, j) => {
      if (!isText(q?.explainZh)) err(`${pw} question ${j + 1}: missing explainZh`)
    })
    const ss = (p.sentences || []).filter((s) => isText(s?.en))
    const { total, unknown } = unknownWords(ss, allKnown)
    if (total && unknown.length / total > 0.03) {
      warn(`${pw}: ${unknown.length} of ${total} words (${((100 * unknown.length) / total).toFixed(1)}%) are not taught in S0–S2 (max 3%): ${uniq(unknown).join(', ')}`)
    }
    const qWords = uniq(unknownWords((p.questions || []).flatMap((q) => [q?.prompt, ...(q?.options || [])]).filter(isText), allKnown).unknown)
    if (qWords.length) warn(`${pw}: questions use words not taught in S0–S2 (README: none): ${qWords.join(', ')}`)
    const withPast = ss.filter((s) => pastTenseHits(s.en, { pastForms: ESSAY_PAST_FORMS, sameAsBase: ESSAY_SAME_AS_BASE }).length).length
    if (ss.length && withPast < ss.length / 2) warn(`${pw}: only ${withPast} of ${ss.length} sentences use a past form (README: the past dominates)`)
    if (isText(p.titleEn) && storyTitles.has(norm(p.titleEn))) warn(`${pw}: same title as story ${storyTitles.get(norm(p.titleEn))} (README: not one of the stories)`)
    const copied = ss.filter((s) => storySentences.has(sentenceKey(s.en)))
    if (copied.length >= 3) warn(`${pw}: ${copied.length} sentences are copied from ${storySentences.get(sentenceKey(copied[0].en))} (README: not one of the stories)`)
  })

  /* production: writing ("Last Weekend") and speaking */
  const anchorCheck = (en, minWords) =>
    checkEssay(en, { minWords, minPast: 4, pastForms: ESSAY_PAST_FORMS, sameAsBase: ESSAY_SAME_AS_BASE })
  const wr = objects.writing
  if (!wr) warn('tests/s2-production-bank.json: writing is not written yet')
  else {
    const w = wr.item
    const ww = `${wr.file} writing`
    if (!isText(w.titleEn)) err(`${ww}: missing titleEn`)
    if (!isText(w.promptZh)) err(`${ww}: missing promptZh`)
    const nums = ['minWords', 'targetWords', 'maxWords'].map((f) => w[f])
    if (!nums.every((x) => Number.isInteger(x) && x > 0)) err(`${ww}: minWords, targetWords and maxWords must be positive integers`)
    else if (!(nums[0] <= nums[1] && nums[1] <= nums[2])) err(`${ww}: needs minWords ≤ targetWords ≤ maxWords (got ${nums.join(', ')})`)
    else if (nums[0] !== 40) warn(`${ww}: minWords ${nums[0]} (README: ≥40 words is the gate's word check)`)
    if (!isTextList(w.checklistZh)) err(`${ww}: checklistZh must be a non-empty list`)
    const minWords = Number.isInteger(w.minWords) ? w.minWords : 40
    for (const k of ['fail', 'pass', 'good']) {
      const a = w.anchors?.[k]
      if (!isText(a?.en) || !isText(a?.noteZh)) {
        err(`${ww}: anchor "${k}" needs en and noteZh`)
        continue
      }
      if (k === 'fail') continue
      const r = anchorCheck(a.en, minWords)
      const failed = r.checks.filter((c) => !c.ok).map((c) => `${c.id} (${c.detailZh})`)
      // The pass anchor meets every mechanical check (README); the good one should too.
      if (failed.length) (k === 'pass' ? err : warn)(`${ww}: anchor "${k}" scores ${r.points}/${r.max} on the gate's checks: ${failed.join('; ')}`)
      if (Number.isInteger(w.maxWords) && (r.words < minWords || r.words > w.maxWords)) {
        warn(`${ww}: anchor "${k}" has ${r.words} words (task asks for ${minWords}–${w.maxWords})`)
      }
    }
  }
  const spk = objects.speaking
  if (!spk) warn('tests/s2-production-bank.json: speaking is not written yet')
  else {
    const s = spk.item
    const sw = `${spk.file} speaking`
    if (!isText(s.promptZh)) err(`${sw}: missing promptZh`)
    if (!Number.isInteger(s.count) || s.count <= 0) err(`${sw}: count must be a positive integer`)
    if (!isTextList(s.hintsZh)) warn(`${sw}: hintsZh should be a non-empty list`)
    if (!isTextList(s.checklistZh)) err(`${sw}: checklistZh must be a non-empty list`)
    const en = s.sample?.en
    if (!isTextList(en)) err(`${sw}: sample.en must be a non-empty list of sentences`)
    else {
      if (Number.isInteger(s.count) && en.length !== s.count) warn(`${sw}: sample has ${en.length} sentences, count is ${s.count}`)
      if (!Array.isArray(s.sample.zh) || s.sample.zh.length !== en.length) warn(`${sw}: sample.zh should have one line per sample.en sentence`)
      const noPast = en.filter((x) => !pastTenseHits(x, { pastForms: ESSAY_PAST_FORMS, sameAsBase: ESSAY_SAME_AS_BASE }).length)
      if (noPast.length) warn(`${sw}: sample sentences without a past form: ${noPast.map((x) => `"${x}"`).join(', ')}`)
      noteUntaught(en, 'speaking sample')
    }
    if (!isText(s.sample?.noteZh)) warn(`${sw}: sample.noteZh is missing`)
    const sec = secsBy('speaking')[0]
    if (sec && Number.isInteger(s.count) && sec.count !== s.count) warn(`tests/s2.json section ${sec.id}: count ${sec.count} but the speaking prompt asks for ${s.count} sentences`)
  }
  if (wr) noteUntaught([wr.item.anchors?.pass?.en, wr.item.anchors?.good?.en], 'writing anchors')

  // Pool sizes (README): ≥ 3x what one attempt draws. Warnings while a part is empty, errors once it has items.
  const pool = (filled) => (filled ? err : warn)
  for (const s of gSecs) {
    const tags = s.tags || []
    const n = grammar.filter(({ item }) => tags.includes(item?.tag)).length
    const need = 3 * (s.count || 0)
    if (n < need) pool(grammar.length)(`S2 bank: grammar section "${s.id}" has ${n} items (need ≥ ${need})`)
    const each = tags.every((t) => ['tense', 'past', 'did'].includes(t)) ? 10 : 4
    const thin = tags.map((t) => [t, grammar.filter(({ item }) => item?.tag === t).length]).filter(([, c]) => c < each)
    if (thin.length) pool(grammar.length)(`S2 bank: grammar tags with fewer than ${each} items: ${thin.map(([t, c]) => `${t} (${c})`).join(', ')}`)
  }
  const dSec = secsBy('dialogue')[0]
  const dNeed = Math.max(15, 3 * (dSec?.count || 0))
  if (listening.length < dNeed) pool(listening.length)(`S2 bank: listening has ${listening.length} dialogues (need ≥ ${dNeed})`)
  const rSec = secsBy('reading')[0]
  const rNeed = Math.max(6, 3 * (rSec?.passages || 1))
  if (reading.length < rNeed) pool(reading.length)(`S2 bank: reading has ${reading.length} passages (need ≥ ${rNeed})`)
  const iSec = secsBy('irregular')[0]
  if (iSec) {
    const drawable = irregularVerbs.filter((v) => isText(v?.past) && isText(v?.base) && norm(v.past) !== norm(v.base)).length
    if (drawable < 3 * iSec.count) warn(`tests/s2.json section ${iSec.id}: draws ${iSec.count} but only ${drawable} irregular verbs have a past unlike the base`)
  }
  const vSec = (testS2?.sections || []).find((s) => s.skill === 'vocab')
  if (vSec?.draw?.s2 && s2Lexicon.length + s2Chunks.length < 3 * vSec.draw.s2) {
    warn(`tests/s2.json section ${vSec.id}: draws ${vSec.draw.s2} S2 items but S2 has only ${s2Lexicon.length + s2Chunks.length} words + chunks`)
  }
  for (const x of untaught) group('warn', 'S2 bank: words not taught in S0–S2 (README: only words taught in S1–S2)', x)
}

/* ---------- M4b: S3 gate question bank (tests/s3-*-bank.json, merged like content/index.js s3TestBank) ---------- */
const testS3 = tests.find((t) => t.data.id === 'test_s3')?.data || null
const s3BankFiles = readDir('tests', /^s3-.+-bank\.json$/)
/**
 * The S3 gate's automatic email checklist items (README "M4b additions"): lib/writingCheck.js
 * emailAutoChecks when it exists (what the gate scores), otherwise checkEmail's issues by kind.
 * → { words, items: { greeting|closing|subject|words|mechanics: { ok, detailZh } } }
 */
const EMAIL_AUTO_KINDS = Array.isArray(writingCheck.EMAIL_AUTO_KINDS) ? writingCheck.EMAIL_AUTO_KINDS : ['greeting', 'closing', 'subject', 'words', 'mechanics']
function s3EmailAuto(text, task, subject) {
  if (typeof writingCheck.emailAutoChecks === 'function') return writingCheck.emailAutoChecks(text, task, { subject })
  // (Runs before the email-task helpers below are defined: only lib/writingCheck.js and plainWordCount here.)
  const r = writingCheck.checkEmail(text, { ...task, kind: 'email', level: 3, email: { ...(task.email || {}), requireSubject: true } }, { subject })
  const types = new Set((r.issues || []).map((i) => i.type))
  const none = (list) => !list.some((x) => types.has(x))
  const n = plainWordCount(text)
  return {
    words: n,
    items: {
      greeting: { ok: none(['greeting', 'greetingLine', 'greetingName', 'greetingComma', 'greetingCase']), detailZh: '' },
      closing: { ok: none(['closing', 'signature', 'closingLine', 'closingComma', 'signatureName']), detailZh: '' },
      subject: { ok: /[\p{L}\p{N}]/u.test(String(subject ?? '')), detailZh: '' },
      words: { ok: (!task.minWords || n >= task.minWords) && (!task.maxWords || n <= task.maxWords), detailZh: `${n} words` },
      mechanics: { ok: none(['capital', 'lowerI', 'fullwidth', 'final']), detailZh: '' },
    },
  }
}
if (s3BankFiles.length || testS3) {
  const ARRAYS = ['grammar', 'appropriate', 'listening', 'reading']
  const OBJECTS = ['writing', 'speaking']
  // Arrays concatenate in file-name order, objects replace (content/index.js); keep each item's file.
  const parts = Object.fromEntries(ARRAYS.map((k) => [k, []]))
  const objects = { writing: null, speaking: null }
  for (const { file, data } of s3BankFiles) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      err(`${file}: must be an object ({ "grammar": [...] } etc.)`)
      continue
    }
    for (const [key, val] of Object.entries(data)) {
      if (ARRAYS.includes(key)) {
        if (!Array.isArray(val)) err(`${file}: ${key} must be an array`)
        else parts[key].push(...val.map((item) => ({ file, item })))
      } else if (OBJECTS.includes(key)) {
        if (val == null) continue
        if (typeof val !== 'object' || Array.isArray(val)) err(`${file}: ${key} must be an object or null`)
        else {
          if (objects[key]) warn(`${file}: ${key} replaces the one in ${objects[key].file} (objects do not merge)`)
          objects[key] = { file, item: val }
        }
      } else warn(`${file}: unknown key "${key}" (${[...ARRAYS, ...OBJECTS].join(', ')})`)
    }
  }
  if (!s3BankFiles.length) warn('tests/s3.json: no tests/s3-*-bank.json files')

  const bankIds = new Set()
  const bankId = (id, w, re, shape) => {
    if (!isText(id)) return err(`${w}: missing id`)
    if (bankIds.has(id)) err(`${w}: duplicate id "${id}"`)
    bankIds.add(id)
    if (re && !re.test(id)) err(`${w}: id "${id}" should look like ${shape}`)
  }
  // Only S0–S3 material (README): words are checked against every S3 lesson, so only once all 30 exist.
  const allS3 = s3Lessons.length >= S3_BUDGET_LESSONS
  const allKnown = allS3 ? knownIndexS3(Infinity) : null
  const untaught = [] // "word (item id)"
  const noteUntaught = (texts, id) => {
    if (!allKnown) return
    for (const w of uniq(unknownWords(texts.filter(isText), allKnown).unknown)) untaught.push(`${w} (${id})`)
  }
  const secsBy = (skill) => (testS3?.sections || []).filter((s) => s.skill === skill)
  // Pool sizes: errors once a part has items, warnings while it is empty; one line while the bank is empty.
  const anyItems = ARRAYS.some((k) => parts[k].length) || Boolean(objects.writing || objects.speaking)
  if (!anyItems) warn('S3 bank (tests/s3-*-bank.json): not written yet (the S3 gate has no questions but vocab)')
  const pool = (filled) => (filled ? err : anyItems ? warn : () => {})

  /* grammar: choice / cloze items, s3g-NNN, S3 tags */
  const grammar = parts.grammar
  const gSecs = secsBy('grammar')
  const drawnTags = new Set(gSecs.flatMap((s) => s.tags || []))
  const seenText = new Map()
  grammar.forEach(({ file, item: q }, k) => {
    const qw = `${file} ${q?.id || `grammar ${k + 1}`}`
    if (!q || typeof q !== 'object') return err(`${qw}: must be an object`)
    bankId(q.id, qw, /^s3g-\d{3,}$/, 's3g-NNN')
    if (!S3_TAGS.has(q.tag)) err(`${qw}: unknown tag "${q.tag}" (README: S3 tag list)`)
    else if (drawnTags.size && !drawnTags.has(q.tag)) warn(`${qw}: tag "${q.tag}" is not drawn by any grammar section of tests/s3.json`)
    if (q.type === 'choice') checkChoice(q, qw)
    else if (q.type === 'cloze') checkExercise(q, qw)
    else err(`${qw}: type must be choice or cloze (got "${q.type}")`)
    if (!isText(q.explainZh)) err(`${qw}: missing explainZh (README: on every item)`)
    const key = sentenceKey(q.type === 'cloze' ? q.sentence : q.prompt)
    if (key && q.type === 'cloze') {
      if (seenText.has(key)) warn(`${qw}: same sentence as ${seenText.get(key)}`)
      else seenText.set(key, q.id)
    }
    noteUntaught([q.prompt, q.sentence?.replace(/_{2,}/g, ' '), ...(q.options || []), ...(q.answers || [])], q.id)
  })
  for (const s of gSecs) {
    const tags = s.tags || []
    const n = grammar.filter(({ item }) => tags.includes(item?.tag)).length
    const need = 3 * (s.count || 0)
    if (n < need) pool(grammar.length)(`S3 bank: grammar section "${s.id}" has ${n} items (need ≥ ${need})`)
    const thin = tags
      .map((t) => [t, grammar.filter(({ item }) => item?.tag === t).length, S3_CORE_TAGS.has(t) ? 8 : 4])
      .filter(([, c, min]) => c < min)
    if (thin.length) pool(grammar.length)(`S3 bank: grammar tags with too few items: ${thin.map(([t, c, min]) => `${t} (${c} of ≥ ${min})`).join(', ')}`)
  }

  /* appropriate: s3a-NN, the quiz shape (README "Exercise type appropriate") */
  const appropriate = parts.appropriate
  const otherGood = new Map() // good reply → lesson exercise / quiz item id
  for (const { data: l } of s3Lessons) {
    for (const ex of l.exercises || []) {
      const good = ex?.type === 'appropriate' && Array.isArray(ex.options) ? ex.options.find((o) => o?.level === 'good') : null
      if (isText(good?.en)) otherGood.set(compareKey(good.en), ex.id)
    }
  }
  for (const a of quizBankRaw?.appropriate || []) {
    const good = Array.isArray(a?.options) ? a.options.find((o) => o?.level === 'good') : null
    if (isText(good?.en) && !otherGood.has(compareKey(good.en))) otherGood.set(compareKey(good.en), a.id)
  }
  appropriate.forEach(({ file, item: a }, k) => {
    const aw = `${file} ${a?.id || `appropriate ${k + 1}`}`
    if (!a || typeof a !== 'object') return err(`${aw}: must be an object`)
    bankId(a.id, aw, /^s3a-\d{2,}$/, 's3a-NN')
    if (a.day != null) warn(`${aw}: day is not used in the bank`)
    checkAppropriate(a, aw)
    if (a.tag !== 'register') warn(`${aw}: tag "${a.tag}" (README: tag "register")`)
    const good = Array.isArray(a.options) ? a.options.find((o) => o?.level === 'good') : null
    if (isText(good?.en) && otherGood.has(compareKey(good.en))) warn(`${aw}: same good reply as ${otherGood.get(compareKey(good.en))} (use a new situation in the gate)`)
    noteUntaught([a.prompt, ...(Array.isArray(a.options) ? a.options.map((o) => o?.en) : [])], a.id)
  })
  {
    const sec = secsBy('appropriate')[0]
    const need = Math.max(15, 3 * (sec?.count || 0))
    if (appropriate.length < need) pool(appropriate.length)(`S3 bank: appropriate has ${appropriate.length} items (need ≥ ${need})`)
  }

  /* listening: dialogues s3l-NN (S2 dialogue shape, longer) */
  const S3_DIALOGUE_TAGS = new Set([...S3_TAGS, 'personal', 'polite', 'connector', 'prep'])
  const S3_CAST = new Set('Lee Anna Ben Mia Nina Tom Kate Mei Sam Jun Tao Jenny Lily Mom'.split(' '))
  const S3_ROLE = /^(receptionist|doctor|nurse|shop assistant|assistant|clerk|waiter|waitress|server|teacher|pharmacist|driver|agent|manager|staff|operator|guide|cashier|officer)$/i
  const NUMBER_WORDS = new Set(
    'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred'.split(' '),
  )
  const listening = parts.listening
  listening.forEach(({ file, item: d }, k) => {
    const dw = `${file} ${d?.id || `listening ${k + 1}`}`
    if (!d || typeof d !== 'object') return err(`${dw}: must be an object`)
    bankId(d.id, dw, /^s3l-\d{2,}$/, 's3l-NN')
    if (!isText(d.titleZh)) err(`${dw}: missing titleZh`)
    if (d.tag == null) warn(`${dw}: missing tag (weak tags link to grammar cards)`)
    else if (!S3_DIALOGUE_TAGS.has(d.tag)) err(`${dw}: tag "${d.tag}" is not an S3 tag`)
    const lines = Array.isArray(d.lines) ? d.lines : []
    if (lines.length < 6 || lines.length > 10) err(`${dw}: ${lines.length} lines (should be 6–10)`)
    lines.forEach((ln, j) => {
      if (!isText(ln?.speaker) || !isText(ln?.en)) err(`${dw}: line ${j + 1} needs speaker and en`)
      else if (/[\d$]/.test(ln.en) && !isText(ln.say)) err(`${dw}: line ${j + 1} "${ln.en}" has digits or $ and needs a say field`)
    })
    const speakers = uniq(lines.map((ln) => ln?.speaker).filter(isText))
    if (speakers.length !== 2) err(`${dw}: ${speakers.length} speakers (should be 2)`)
    for (const sp of speakers) if (!S3_CAST.has(sp) && !S3_ROLE.test(sp)) warn(`${dw}: speaker "${sp}" is neither in the course cast nor a role (receptionist, doctor, shop assistant …)`)
    const n = lines.reduce((a, ln) => a + plainWordCount(ln?.en), 0)
    if (lines.length && (n < 70 || n > 120)) err(`${dw}: ${n} words (should be 70–120)`)
    noteUntaught(lines.map((ln) => ln?.en), d.id)
    const qs = Array.isArray(d.questions) ? d.questions : []
    if (qs.length < 2 || qs.length > 3) err(`${dw}: ${qs.length} questions (should be 2–3)`)
    if (qs.length && !qs.some((q) => q?.type === 'cloze')) err(`${dw}: needs at least one cloze question`)
    qs.forEach((q, j) => {
      const qw = `${dw} question ${j + 1}`
      bankId(q?.id, qw)
      if (isText(q?.id) && isText(d.id) && q.id !== `${d.id}-q${j + 1}`) warn(`${qw}: id "${q.id}" should be "${d.id}-q${j + 1}"`)
      if (!isText(q?.explainZh)) err(`${qw}: missing explainZh (README: on every item)`)
      if (q?.type === 'cloze') {
        if (gapCount(q.sentence) !== 1) err(`${qw}: sentence must contain exactly one ___ (found ${gapCount(q.sentence)})`)
        if (!isTextList(q.answers)) return err(`${qw}: answers must be a non-empty list of strings`)
        for (const a of q.answers) if (/\s/.test(a.trim()) && !/^\d/.test(a.trim())) warn(`${qw}: answer "${a}" is more than one word (README: one word or number)`)
        const digits = q.answers.some((a) => /^\d+$/.test(a.trim()))
        const words = q.answers.some((a) => NUMBER_WORDS.has(a.trim().toLowerCase()))
        if (digits && !words) warn(`${qw}: answers have a number in digits but not in words (README: list both)`)
        if (words && !digits) warn(`${qw}: answers have a number word but not its digits (README: list both)`)
        noteUntaught([q.sentence?.replace(/_{2,}/g, ' ')], d.id)
      } else if (q?.type === 'choice') {
        checkChoice({ ...q, prompt: q.promptZh }, qw) // reports a missing promptZh as "missing prompt"
        if (Array.isArray(q.options) && (q.options.length < 2 || q.options.length > 4)) err(`${qw}: needs 2–4 options`)
      } else err(`${qw}: type must be choice or cloze (got "${q?.type}")`)
    })
  })
  {
    const sec = secsBy('dialogue')[0]
    const need = Math.max(18, 3 * (sec?.count || 0))
    if (listening.length < need) pool(listening.length)(`S3 bank: listening has ${listening.length} dialogues (need ≥ ${need})`)
  }

  /* reading: passages s3rd-N, 190–220 words, email / notice / article / profile */
  const READ_KINDS = new Set(['email', 'notice', 'article', 'profile'])
  const reading = parts.reading
  const readerTitles = new Map(s3Readers.map((r) => [norm(r.data.titleEn), r.data.id]))
  const readerSentences = new Map()
  for (const { data: r } of s3Readers) for (const x of r.sentences || []) if (isText(x?.en)) readerSentences.set(sentenceKey(x.en), r.id)
  reading.forEach(({ file, item: p }, k) => {
    const pw = `${file} ${p?.id || `reading ${k + 1}`}`
    if (!p || typeof p !== 'object') return err(`${pw}: must be an object`)
    bankId(p.id, pw, /^s3rd-\d+$/, 's3rd-N')
    if (!isText(p.titleEn) || !isText(p.titleZh)) err(`${pw}: needs titleEn and titleZh`)
    if (!READ_KINDS.has(p.kind)) err(`${pw}: kind "${p.kind}" should be one of ${[...READ_KINDS].join(', ')}`)
    const h = p.header
    if (p.kind === 'email') {
      if (!h || typeof h !== 'object') err(`${pw}: an email needs header { from, to, subject }`)
      else for (const f of ['from', 'to', 'subject']) if (!isText(h[f])) err(`${pw}: header.${f} is missing (email)`)
    } else if (p.kind === 'notice') {
      if (!h || typeof h !== 'object' || !isText(h.titleEn)) err(`${pw}: a notice needs header { titleEn }`)
    } else if (h != null && READ_KINDS.has(p.kind)) warn(`${pw}: header is only for email and notice passages (use null)`)
    checkSentences(p.sentences, pw, { minWords: 190, maxWords: 220 })
    checkQuestions(p.questions, pw, { count: 5, idPrefix: p.id, seenIds: bankIds })
    ;(p.questions || []).forEach((q, j) => {
      if (!isText(q?.explainZh)) err(`${pw} question ${j + 1}: missing explainZh`)
    })
    const ss = (p.sentences || []).filter((s) => isText(s?.en))
    if (allKnown) {
      const { total, unknown } = unknownWords(ss, allKnown)
      if (total && unknown.length / total > 0.03) {
        warn(`${pw}: ${unknown.length} of ${total} words (${((100 * unknown.length) / total).toFixed(1)}%) are not taught in S0–S3 (max 3%): ${uniq(unknown).join(', ')}`)
      }
      const qWords = uniq(unknownWords((p.questions || []).flatMap((q) => [q?.prompt, ...(q?.options || [])]).filter(isText), allKnown).unknown)
      if (qWords.length) warn(`${pw}: questions use words not taught in S0–S3 (README: none): ${qWords.join(', ')}`)
    }
    if (isText(p.titleEn) && readerTitles.has(norm(p.titleEn))) warn(`${pw}: same title as reader ${readerTitles.get(norm(p.titleEn))} (README: not one of the s3/readers)`)
    const copied = ss.filter((s) => readerSentences.has(sentenceKey(s.en)))
    if (copied.length >= 3) warn(`${pw}: ${copied.length} sentences are copied from ${readerSentences.get(sentenceKey(copied[0].en))} (README: not one of the s3/readers)`)
  })
  {
    const sec = secsBy('reading')[0]
    const need = Math.max(9, 3 * (sec?.passages || 1))
    if (reading.length < need) pool(reading.length)(`S3 bank: reading has ${reading.length} passages (need ≥ ${need})`)
  }

  /* production: writing (email prompts + 8-item checklist) */
  const wr = objects.writing
  if (!wr) {
    if (anyItems) warn('tests/s3-production-bank.json: writing is not written yet')
  }
  else {
    const w = wr.item
    const ww = `${wr.file} writing`
    const nums = ['minWords', 'targetWords', 'maxWords'].map((f) => w[f])
    if (!nums.every((x) => Number.isInteger(x) && x > 0)) err(`${ww}: minWords, targetWords and maxWords must be positive integers`)
    else if (!(nums[0] <= nums[1] && nums[1] <= nums[2])) err(`${ww}: needs minWords ≤ targetWords ≤ maxWords (got ${nums.join(', ')})`)
    const checklist = Array.isArray(w.checklist) ? w.checklist : []
    if (!Array.isArray(w.checklist)) err(`${ww}: checklist must be a list of { id, zh, auto }`)
    else if (checklist.length !== 8) err(`${ww}: checklist has ${checklist.length} items (README: exactly 8)`)
    const cIds = new Set()
    const autos = []
    checklist.forEach((c, k) => {
      const cw = `${ww} checklist ${k + 1}`
      if (!c || typeof c !== 'object') return err(`${cw}: must be an object { id, zh, auto }`)
      if (!isText(c.id)) err(`${cw}: missing id`)
      else if (cIds.has(c.id)) err(`${cw}: duplicate id "${c.id}"`)
      else cIds.add(c.id)
      if (!isText(c.zh)) err(`${cw}: missing zh`)
      if (c.auto != null) {
        if (!EMAIL_AUTO_KINDS.includes(c.auto)) err(`${cw}: auto "${c.auto}" should be one of ${EMAIL_AUTO_KINDS.join(', ')} (or null)`)
        else if (autos.includes(c.auto)) err(`${cw}: auto "${c.auto}" is used twice`)
        else autos.push(c.auto)
      } else if (c.auto === undefined) warn(`${cw}: missing auto (use null for an item the learner ticks)`)
    })
    if (Array.isArray(w.checklist) && autos.length < 3) err(`${ww}: ${autos.length} checklist items with auto (README: ≥ 3)`)
    const sec = secsBy('email')[0]
    if (sec && Number.isInteger(sec.count) && sec.count !== checklist.length) err(`tests/s3.json section ${sec.id}: count ${sec.count} but the checklist has ${checklist.length} items (points = items met)`)
    const task = { minWords: w.minWords, maxWords: w.maxWords }
    const prompts = Array.isArray(w.prompts) ? w.prompts : []
    if (!Array.isArray(w.prompts)) err(`${ww}: prompts must be a list`)
    const pIds = new Set()
    const kinds = { invite: 0, reply: 0 }
    prompts.forEach((p, k) => {
      const pw = `${ww} prompt ${p?.id || k + 1}`
      if (!p || typeof p !== 'object') return err(`${pw}: must be an object`)
      if (!isText(p.id)) err(`${pw}: missing id`)
      else {
        if (pIds.has(p.id) || bankIds.has(p.id)) err(`${pw}: duplicate id "${p.id}"`)
        pIds.add(p.id)
        if (!/^s3w-[a-z]+-\d+$/.test(p.id)) warn(`${pw}: id "${p.id}" should look like s3w-invite-1 / s3w-reply-1`)
      }
      if (p.kind === 'invite' || p.kind === 'reply') kinds[p.kind] += 1
      else err(`${pw}: kind "${p.kind}" should be invite or reply`)
      for (const f of ['titleEn', 'titleZh', 'promptZh']) if (!isText(p[f])) err(`${pw}: missing ${f}`)
      const e = p.email
      if (!e || typeof e !== 'object') err(`${pw}: missing email { to, subject, requireSubject }`)
      else {
        if (!isText(e.to)) err(`${pw}: email.to is missing (the greeting names this person)`)
        if (e.subject != null && !isText(e.subject)) err(`${pw}: email.subject must be text or null`)
        if (e.requireSubject != null && typeof e.requireSubject !== 'boolean') err(`${pw}: email.requireSubject must be true or false`)
      }
      const inc = p.incoming
      if (p.kind === 'reply') {
        if (!inc || typeof inc !== 'object') err(`${pw}: a reply prompt needs incoming { from, subject, body }`)
        else {
          if (!isText(inc.from) || !isText(inc.subject)) err(`${pw}: incoming needs from and subject`)
          const body = Array.isArray(inc.body) ? inc.body : isText(inc.body) ? String(inc.body).split('\n') : []
          if (!body.some(isText)) err(`${pw}: incoming.body is empty`)
          noteUntaught(body, p.id)
        }
      } else if (p.kind === 'invite' && inc != null) warn(`${pw}: an invite prompt has incoming (use null)`)
      // The anchors are shown with this subject (components/test/s3Shared.js anchorSubject).
      const subject = (isText(e?.subject) ? e.subject : '') || (isText(inc?.subject) ? `Re: ${inc.subject}` : '')
      for (const key of ['fail', 'pass', 'good']) {
        const a = p.anchors?.[key]
        if (!isText(a?.en) || !isText(a?.noteZh)) {
          err(`${pw}: anchor "${key}" needs en and noteZh`)
          continue
        }
        const r = s3EmailAuto(a.en, { ...task, email: e && typeof e === 'object' ? e : {} }, a.subject ?? subject)
        const failed = autos.filter((kind) => !(kind === 'subject' && !isText(a.subject ?? subject)) && !r.items?.[kind]?.ok)
        if (key === 'fail') {
          if (!failed.length && autos.length) warn(`${pw}: anchor "fail" meets every automatic item; make sure it is clearly weak in content`)
          continue
        }
        // README: every pass anchor meets all auto items (and the good one all 8).
        if (failed.length) err(`${pw}: anchor "${key}" misses automatic item(s): ${failed.map((kind) => `${kind}${r.items?.[kind]?.detailZh ? ` (${r.items[kind].detailZh})` : ''}`).join('; ')}`)
        // lib/gates scoreEmail counts the ticked items only from minWords words on: a shorter pass / good
        // anchor could not reach the pass line it stands for.
        if (Number.isInteger(w.minWords) && Number.isFinite(r.words) && r.words < w.minWords) {
          err(`${pw}: anchor "${key}" has ${r.words} words, under minWords ${w.minWords} (ticked items count only from ${w.minWords} words)`)
        } else if (Number.isInteger(w.maxWords) && Number.isFinite(r.words) && r.words > w.maxWords) {
          warn(`${pw}: anchor "${key}" has ${r.words} words (task asks for ${w.minWords}–${w.maxWords})`)
        }
        noteUntaught([a.en], `${p.id} ${key}`)
      }
      if (autos.includes('subject') && !subject && !isText(p.anchors?.pass?.subject)) {
        warn(`${pw}: no email.subject (nor incoming.subject): the anchors are shown without a subject, so the "subject" item cannot be checked on them`)
      }
    })
    if (kinds.invite < 2 || kinds.reply < 2 || prompts.length < 4) err(`${ww}: ${prompts.length} prompts (${kinds.invite} invite, ${kinds.reply} reply); README: ≥ 4 with ≥ 2 invite and ≥ 2 reply`)
  }

  /* production: speaking (read aloud + situations) */
  const spk = objects.speaking
  if (!spk) {
    if (anyItems) warn('tests/s3-production-bank.json: speaking is not written yet')
  }
  else {
    const s = spk.item
    const sw = `${spk.file} speaking`
    const read = Array.isArray(s.readAloud) ? s.readAloud : []
    const sits = Array.isArray(s.situations) ? s.situations : []
    if (!Array.isArray(s.readAloud)) err(`${sw}: readAloud must be a list`)
    if (!Array.isArray(s.situations)) err(`${sw}: situations must be a list`)
    const sIds = new Set()
    const sid = (id, w, re, shape) => {
      if (!isText(id)) return err(`${w}: missing id`)
      if (sIds.has(id) || bankIds.has(id)) err(`${w}: duplicate id "${id}"`)
      sIds.add(id)
      if (!re.test(id)) warn(`${w}: id "${id}" should look like ${shape}`)
    }
    read.forEach((r, k) => {
      const rw = `${sw} readAloud ${r?.id || k + 1}`
      if (!r || typeof r !== 'object') return err(`${rw}: must be an object`)
      sid(r.id, rw, /^s3s-r\d{2,}$/, 's3s-rNN')
      if (!isText(r.en) || !isText(r.zh)) err(`${rw}: needs en and zh`)
      else {
        const n = plainWordCount(r.en)
        if (n < 8 || n > 14) err(`${rw}: ${n} words (README: 8–14)`)
        if (needsSay(r.en) && !isText(r.say)) err(`${rw}: "${r.en}" has digits, $ or : and needs a say field`)
      }
      if (!isText(r.focusZh)) warn(`${rw}: missing focusZh (stress and pause hints)`)
      noteUntaught([r.en], r.id)
    })
    sits.forEach((x, k) => {
      const xw = `${sw} situation ${x?.id || k + 1}`
      if (!x || typeof x !== 'object') return err(`${xw}: must be an object`)
      sid(x.id, xw, /^s3s-s\d{2,}$/, 's3s-sNN')
      if (!isText(x.situationZh)) err(`${xw}: missing situationZh`)
      if (x.prompt != null && !isText(x.prompt)) err(`${xw}: prompt must be the other person's line or null`)
      if (isText(x.prompt) && needsSay(x.prompt) && !isText(x.say)) err(`${xw}: prompt "${x.prompt}" has digits, $ or : and needs a say field`)
      if (!isTextList(x.hintsZh)) warn(`${xw}: hintsZh should be a non-empty list`)
      if (!isTextList(x.checklistZh)) err(`${xw}: checklistZh must be a non-empty list`)
      if (!isText(x.sample?.en) || !isText(x.sample?.zh)) err(`${xw}: sample needs en and zh`)
      noteUntaught([x.prompt, x.sample?.en], x.id)
    })
    const sec = secsBy('speaking')[0]
    const readN = Number.isInteger(sec?.readAloud) ? sec.readAloud : 5
    const sitN = Number.isInteger(sec?.situations) ? sec.situations : Math.max(0, (sec?.count || 7) - readN)
    if (read.length < Math.max(15, 3 * readN)) err(`${sw}: readAloud has ${read.length} sentences (need ≥ ${Math.max(15, 3 * readN)})`)
    if (sits.length < Math.max(6, 3 * sitN)) err(`${sw}: situations has ${sits.length} (need ≥ ${Math.max(6, 3 * sitN)})`)
  }

  const vSec = (testS3?.sections || []).find((s) => s.skill === 'vocab')
  if (allS3 && vSec?.draw?.s3 && s3Lexicon.length + s3Chunks.length < 3 * vSec.draw.s3) {
    warn(`tests/s3.json section ${vSec.id}: draws ${vSec.draw.s3} S3 items but S3 has only ${s3Lexicon.length + s3Chunks.length} words + chunks`)
  }
  if (anyItems && !allS3) warn(`S3 bank: the word checks (only S0–S3 words, new words ≤ 3%) wait until all ${S3_BUDGET_LESSONS} S3 lessons exist (${s3Lessons.length} now)`)
  for (const x of untaught) group('warn', 'S3 bank: words not taught in S0–S3 (README: only S0–S3 material)', x)
}

/* ---------- M4a: S3 unit quizzes (tests/quiz-s3-uN.json) ---------- */
// README "M4a additions > Unit quizzes": vocab draws { s3Unit }, the other skills draw the unit's
// part of tests/quiz-s3-bank.json. Pools must hold 3x what one attempt draws.
const QUIZ_SKILLS = new Set(['vocab', 'grammar', 'dialogue', 'appropriate'])
const QUIZ_BANK_PART = { grammar: 'grammar', dialogue: 'listening', appropriate: 'appropriate' }
const unitLessonIds = (unit) => [...s3Syllabus.lessons].filter(([, p]) => p.unit === unit).map(([id]) => id)
/** Every lesson of an S3 unit exists (planned in SYLLABUS.md; 5 per unit when the plan is missing). */
const unitWritten = (unit) => {
  const planned = unitLessonIds(unit)
  return planned.length ? planned.every((id) => s3LessonById.has(id)) : s3Lessons.filter((l) => l.data.unit === unit).length >= S3_LESSONS_PER_UNIT
}
const unitOfItem = (x) => Number(/^s3-u(\d+)-/.exec(String(x?.lessonId ?? ''))?.[1]) || null
const quizDraws = [] // { quiz, section, part, unit, need }
// content/s3/SYLLABUS.md 单元小测: every unit quiz has the shape of quiz_s3_u1.
const QUIZ_SHAPE = { minutes: 10, passTotal: 0.7, sections: 'vocab:8 grammar:8 dialogue:1 appropriate:3' }
for (const { file, name, data: q } of quizConfigs) {
  const where = file
  const m = /^quiz-s3-u(\d+)$/.exec(name)
  if (!m) err(`${where}: file name should be quiz-s3-uN.json`)
  else {
    if (q.id !== `quiz_s3_u${m[1]}`) err(`${where}: id "${q.id}" should be "quiz_s3_u${m[1]}"`)
    if (q.unit !== Number(m[1])) err(`${where}: unit ${q.unit} should be ${Number(m[1])}`)
  }
  if (q.kind !== 'quiz') err(`${where}: kind must be "quiz"`)
  if (q.stage !== 3) err(`${where}: stage should be 3`)
  if (!isText(q.titleZh)) err(`${where}: missing titleZh`)
  if (!(Number.isInteger(q.minutes) && q.minutes > 0)) err(`${where}: minutes must be a positive integer`)
  if (!isRatio(q.passTotal)) err(`${where}: passTotal must be between 0 and 1`)
  if (!(q.retestDays > 0)) err(`${where}: retestDays must be positive`)
  if (q.softUnlock != null) warn(`${where}: softUnlock is ignored (quizzes block nothing)`)
  // afterLessonId: an S3 lesson of the quiz's unit (planned but not written yet: a warning)
  const after = s3LessonById.get(q.afterLessonId)
  const afterPlan = s3Syllabus.lessons.get(q.afterLessonId)
  if (!after && !afterPlan) err(`${where}: afterLessonId "${q.afterLessonId}" is not an S3 lesson`)
  else if (!after) warn(`${where}: afterLessonId ${q.afterLessonId} is not written yet`)
  const afterUnit = after?.unit ?? afterPlan?.unit
  if (afterUnit != null && Number.isInteger(q.unit) && afterUnit !== q.unit) err(`${where}: afterLessonId ${q.afterLessonId} is in unit ${afterUnit}, the quiz is for unit ${q.unit}`)
  const plan = s3Syllabus.quizzes.get(q.id)
  if (s3Syllabus.quizzes.size && !plan) warn(`${where}: ${q.id} is not in the content/s3/SYLLABUS.md quiz table`)
  else if (plan && plan.afterLessonId !== q.afterLessonId) err(`${where}: afterLessonId ${q.afterLessonId} but SYLLABUS.md opens it after ${plan.afterLessonId}`)
  // M4b: SYLLABUS 单元小测: 10 minutes, the structure of quiz_s3_u1 (vocab 8 + grammar 8 + 1 dialogue +
  // appropriate 3), pass 0.7.
  if (q.minutes !== QUIZ_SHAPE.minutes) warn(`${where}: minutes ${q.minutes} (SYLLABUS: ${QUIZ_SHAPE.minutes})`)
  if (q.passTotal !== QUIZ_SHAPE.passTotal) warn(`${where}: passTotal ${q.passTotal} (SYLLABUS: ${QUIZ_SHAPE.passTotal})`)
  {
    const shape = (Array.isArray(q.sections) ? q.sections : []).map((x) => `${x?.skill}:${x?.count}`).join(' ')
    if (shape !== QUIZ_SHAPE.sections) warn(`${where}: sections are ${shape || 'none'} (SYLLABUS: the structure of quiz_s3_u1, ${QUIZ_SHAPE.sections})`)
  }

  const secs = Array.isArray(q.sections) ? q.sections : []
  if (!secs.length) err(`${where}: no sections`)
  if (new Set(secs.map((x) => x?.id)).size !== secs.length) err(`${where}: duplicate section ids`)
  for (const sec of secs) {
    const sw = `${where} section ${sec?.id}`
    if (!isText(sec?.id) || !isText(sec?.titleZh)) err(`${sw}: needs id and titleZh`)
    if (!QUIZ_SKILLS.has(sec?.skill)) {
      err(`${sw}: skill "${sec?.skill}" (unit quizzes: ${[...QUIZ_SKILLS].join(', ')})`)
      continue
    }
    if (!Number.isInteger(sec.count) || sec.count <= 0) err(`${sw}: count must be a positive integer`)
    if (sec.passSub != null && !isRatio(sec.passSub)) err(`${sw}: passSub must be between 0 and 1`)
    if (sec.skill === 'vocab') {
      const d = sec.draw
      if (!d || typeof d !== 'object' || Array.isArray(d) || !Number.isInteger(d.s3Unit)) {
        err(`${sw}: vocab needs draw: { "s3Unit": ${q.unit ?? 'N'} }`)
        continue
      }
      for (const k of Object.keys(d)) if (k !== 's3Unit') err(`${sw}: draw.${k} (unit quizzes draw { s3Unit } only)`)
      if (d.s3Unit !== q.unit) warn(`${sw}: draw.s3Unit ${d.s3Unit} but the quiz is for unit ${q.unit}`)
      if (sec.bank != null) warn(`${sw}: bank is ignored for vocab (it draws the unit's lexicon and chunks)`)
      const items = [...s3Lexicon, ...s3Chunks].filter((x) => unitOfItem(x) === d.s3Unit)
      const phrases = s3Lexicon.filter((x) => unitOfItem(x) === d.s3Unit && x.type === 'phrase')
      if (unitWritten(d.s3Unit)) {
        if (items.length < 3 * (sec.count || 0)) err(`${sw}: unit ${d.s3Unit} has ${items.length} words + chunks (need ≥ ${3 * sec.count})`)
        if (phrases.length && phrases.length < 3) warn(`${sw}: unit ${d.s3Unit} has ${phrases.length} phrase(s); choose-the-phrase needs 3 to make options`)
      }
      continue
    }
    if (sec.draw != null) err(`${sw}: draw is only for vocab sections`)
    if (sec.bank !== 'quiz-s3') err(`${sw}: needs bank: "quiz-s3" (tests/quiz-s3-bank.json)`)
    if (!Number.isInteger(sec.unit)) err(`${sw}: needs unit (the bank items it draws)`)
    else if (sec.unit !== q.unit) warn(`${sw}: draws unit ${sec.unit} but the quiz is for unit ${q.unit}`)
    if (sec.tags != null) {
      if (!isTextList(sec.tags)) err(`${sw}: tags must be a non-empty list (or leave it out to draw every tag)`)
      else for (const tag of sec.tags) if (!S3_TAGS.has(tag)) err(`${sw}: unknown tag "${tag}"`)
    }
    if (Number.isInteger(sec.unit) && Number.isInteger(sec.count)) {
      quizDraws.push({ quiz: q.id, file, section: sec.id, part: QUIZ_BANK_PART[sec.skill], unit: sec.unit, tags: sec.tags || null, need: 3 * sec.count })
    }
  }

  // tagCards: S3 tags → grammar cards (cards of a unit not fully written yet may still be missing)
  if (q.tagCards == null) warn(`${where}: missing tagCards (weak tags link to grammar cards)`)
  else if (typeof q.tagCards !== 'object' || Array.isArray(q.tagCards)) err(`${where}: tagCards must be an object`)
  else {
    const written = Number.isInteger(q.unit) && unitWritten(q.unit)
    for (const [tag, ids] of Object.entries(q.tagCards)) {
      if (!S3_TAGS.has(tag)) err(`${where} tagCards: unknown tag "${tag}"`)
      if (!isTextList(ids)) {
        err(`${where} tagCards.${tag}: must be a non-empty list of grammar card ids`)
        continue
      }
      for (const id of ids) {
        if (grammarIds.has(id)) continue
        if (written) err(`${where} tagCards.${tag}: grammar card "${id}" does not exist (no content/grammar/${id}.json)`)
        else warn(`${where} tagCards.${tag}: grammar card "${id}" does not exist yet`)
      }
    }
    for (const [tag, ids] of Object.entries(plan?.tagCards || {})) {
      const have = isTextList(q.tagCards[tag]) ? q.tagCards[tag] : []
      const missing = ids.filter((id) => !have.includes(id))
      if (missing.length) warn(`${where} tagCards.${tag}: SYLLABUS.md links ${missing.join(', ')} (missing here)`)
    }
  }
}
{
  // SYLLABUS.md quizzes whose lesson exists but whose config does not.
  const have = new Set(quizConfigs.map((x) => x.data.id))
  for (const [id, p] of s3Syllabus.quizzes) if (!have.has(id) && s3LessonById.has(p.afterLessonId)) warn(`tests: ${id} is planned after ${p.afterLessonId} (SYLLABUS.md) but tests/${id.replace(/_/g, '-')}.json is missing`)
}

/* ---------- M4a: unit-quiz bank (tests/quiz-s3-bank.json) ---------- */
if (quizBankRaw != null || quizConfigs.length) {
  const where = 'tests/quiz-s3-bank-uN.json'
  const bank = quizBankRaw && typeof quizBankRaw === 'object' && !Array.isArray(quizBankRaw) ? quizBankRaw : null
  if (!quizBankRaw) err(`${where}: missing (the unit quizzes draw grammar, listening and appropriate from it)`)
  else if (!bank) err(`${where}: must be an object { "grammar": [], "listening": [], "appropriate": [] }`)
  const parts = {}
  for (const key of ['grammar', 'listening', 'appropriate']) {
    const v = bank?.[key]
    if (v == null) parts[key] = []
    else if (!Array.isArray(v)) {
      err(`${where}: ${key} must be an array`)
      parts[key] = []
    } else parts[key] = v
  }
  for (const key of Object.keys(bank || {})) if (!(key in parts)) warn(`${where}: unknown key "${key}" (grammar, listening, appropriate)`)
  const ids = new Set()
  /** id shape q3g-uN-NN and the item's unit (both must agree). */
  const itemId = (x, w, letter) => {
    if (!isText(x?.id)) return err(`${w}: missing id`)
    if (ids.has(x.id)) err(`${w}: duplicate id "${x.id}"`)
    ids.add(x.id)
    const m = new RegExp(`^q3${letter}-u(\\d+)-\\d{2,}$`).exec(x.id)
    if (!m) err(`${w}: id "${x.id}" should look like q3${letter}-uN-NN`)
    if (!Number.isInteger(x.unit)) err(`${w}: missing unit (every bank item has one)`)
    else if (m && Number(m[1]) !== x.unit) err(`${w}: id says unit ${m[1]} but unit is ${x.unit}`)
    else if (s3Syllabus.lessons.size && !unitLessonIds(x.unit).length) err(`${w}: unit ${x.unit} is not an S3 unit`)
  }
  // Only what the unit and earlier lessons teach (checked once every lesson of the unit exists).
  const knownByUnit = new Map()
  const knownFor = (unit) => {
    if (!knownByUnit.has(unit)) {
      const orders = unitLessonIds(unit).map((id) => s3LessonById.get(id)?.order).filter(Number.isInteger)
      knownByUnit.set(unit, unitWritten(unit) && orders.length ? knownIndexS3(Math.max(...orders)) : null)
    }
    return knownByUnit.get(unit)
  }
  const untaught = []
  const noteUntaught = (texts, x) => {
    const idx = Number.isInteger(x?.unit) ? knownFor(x.unit) : null
    if (!idx) return
    for (const w of uniq(unknownWords(texts.filter(isText), idx).unknown)) untaught.push(`${w} (${x.id})`)
  }

  const seenText = new Map()
  parts.grammar.forEach((q, k) => {
    const qw = `${where} ${q?.id || `grammar ${k + 1}`}`
    if (!q || typeof q !== 'object') return err(`${qw}: must be an object`)
    itemId(q, qw, 'g')
    if (!S3_TAGS.has(q.tag)) err(`${qw}: unknown tag "${q.tag}" (README: S3 tag list)`)
    if (q.type === 'choice') checkChoice(q, qw)
    else if (q.type === 'cloze') checkExercise(q, qw)
    else err(`${qw}: type must be choice or cloze (got "${q.type}")`)
    if (!isText(q.explainZh)) err(`${qw}: missing explainZh`)
    const key = sentenceKey(q.type === 'cloze' ? q.sentence : q.prompt)
    if (key && q.type === 'cloze') {
      if (seenText.has(key)) warn(`${qw}: same sentence as ${seenText.get(key)}`)
      else seenText.set(key, q.id)
    }
    noteUntaught([q.prompt, q.sentence?.replace(/_{2,}/g, ' '), ...(q.options || []), ...(q.answers || [])], q)
  })

  parts.listening.forEach((d, k) => {
    const dw = `${where} ${d?.id || `listening ${k + 1}`}`
    if (!d || typeof d !== 'object') return err(`${dw}: must be an object`)
    itemId(d, dw, 'l')
    if (!isText(d.titleZh)) err(`${dw}: missing titleZh`)
    if (d.tag != null && !S3_TAGS.has(d.tag) && d.tag !== 'personal') warn(`${dw}: tag "${d.tag}" is not in the S3 tag list`)
    const lines = Array.isArray(d.lines) ? d.lines : []
    if (lines.length < 4 || lines.length > 10) err(`${dw}: ${lines.length} lines (should be 4–10)`)
    lines.forEach((ln, j) => {
      if (!isText(ln?.speaker) || !isText(ln?.en)) err(`${dw}: line ${j + 1} needs speaker and en`)
      else if (/[\d$]/.test(ln.en) && !isText(ln.say)) err(`${dw}: line ${j + 1} "${ln.en}" has digits or $ and needs a say field`)
    })
    const speakers = uniq(lines.map((ln) => ln?.speaker).filter(isText))
    if (speakers.length !== 2) err(`${dw}: ${speakers.length} speakers (should be 2)`)
    const n = lines.reduce((a, ln) => a + plainWordCount(ln?.en), 0)
    if (lines.length && (n < 50 || n > 130)) warn(`${dw}: ${n} words (about 50–130)`)
    noteUntaught(lines.map((ln) => ln?.en), d)
    const qs = Array.isArray(d.questions) ? d.questions : []
    if (qs.length < 2 || qs.length > 3) err(`${dw}: ${qs.length} questions (should be 2–3)`)
    if (qs.length && !qs.some((q) => q?.type === 'cloze')) err(`${dw}: needs at least one cloze question`)
    qs.forEach((q, j) => {
      const qw = `${dw} question ${j + 1}`
      if (!isText(q?.id)) err(`${qw}: missing id`)
      else {
        if (ids.has(q.id)) err(`${qw}: duplicate id "${q.id}"`)
        ids.add(q.id)
        if (isText(d.id) && q.id !== `${d.id}-q${j + 1}`) warn(`${qw}: id "${q.id}" should be "${d.id}-q${j + 1}"`)
      }
      if (!isText(q?.explainZh)) warn(`${qw}: missing explainZh`)
      if (q?.type === 'cloze') {
        if (gapCount(q.sentence) !== 1) err(`${qw}: sentence must contain exactly one ___ (found ${gapCount(q.sentence)})`)
        if (!isTextList(q.answers)) err(`${qw}: answers must be a non-empty list of strings`)
      } else if (q?.type === 'choice') {
        checkChoice({ ...q, prompt: q.promptZh }, qw)
        if (Array.isArray(q.options) && (q.options.length < 2 || q.options.length > 4)) err(`${qw}: needs 2–4 options`)
      } else err(`${qw}: type must be choice or cloze (got "${q?.type}")`)
    })
  })

  // Appropriate items: the lesson exercise shape without day; not a copy of a lesson exercise.
  const lessonGood = new Map()
  for (const { data: l } of s3Lessons) {
    for (const ex of l.exercises || []) {
      const good = Array.isArray(ex?.options) && ex.type === 'appropriate' ? ex.options.find((o) => o?.level === 'good') : null
      if (isText(good?.en)) lessonGood.set(compareKey(good.en), ex.id)
    }
  }
  parts.appropriate.forEach((a, k) => {
    const aw = `${where} ${a?.id || `appropriate ${k + 1}`}`
    if (!a || typeof a !== 'object') return err(`${aw}: must be an object`)
    itemId(a, aw, 'a')
    if (a.day != null) warn(`${aw}: day is not used in the bank`)
    checkAppropriate(a, aw)
    if (a.tag != null && !S3_TAGS.has(a.tag)) err(`${aw}: unknown tag "${a.tag}"`)
    const good = Array.isArray(a.options) ? a.options.find((o) => o?.level === 'good') : null
    if (isText(good?.en) && lessonGood.has(compareKey(good.en))) warn(`${aw}: same good reply as lesson exercise ${lessonGood.get(compareKey(good.en))} (SYLLABUS: do not repeat lesson items)`)
    noteUntaught([a.prompt, ...(Array.isArray(a.options) ? a.options.map((o) => o?.en) : [])], a)
  })

  // Pools: ≥ 3x the draw of every quiz that exists. Warnings while a unit's part is empty, errors once it has items.
  for (const d of quizDraws) {
    const all = parts[d.part].filter((x) => x?.unit === d.unit)
    const n = d.tags ? all.filter((x) => d.tags.includes(x?.tag)).length : all.length
    if (n < d.need) {
      ;(all.length ? err : warn)(`${where}: ${d.part} has ${n} item(s) for unit ${d.unit}${d.tags ? ` (tags ${d.tags.join(', ')})` : ''}; ${d.quiz} section "${d.section}" needs ≥ ${d.need}${all.length ? '' : ' (not written yet)'}`)
    }
  }
  const quizUnits = new Set(quizConfigs.map((x) => x.data.unit))
  for (const [key, list] of Object.entries(parts)) {
    const units = uniq(list.map((x) => x?.unit).filter(Number.isInteger))
    for (const u of units) if (!quizUnits.has(u)) warn(`${where}: ${key} has items for unit ${u} but there is no tests/quiz-s3-u${u}.json`)
  }
  // M4b: one file per unit (README "Unit-quiz bank: one file per unit"): quiz-s3-bank-uN.json holds unit N only.
  for (const f of quizBankFiles) {
    const m = /^quiz-s3-bank-u(\d+)\.json$/.exec(f)
    if (!m) {
      warn(`tests/${f}: the unit-quiz bank is one file per unit (tests/quiz-s3-bank-uN.json)`)
      continue
    }
    const data = readJson(`tests/${f}`)
    for (const [key, list] of Object.entries(data && typeof data === 'object' ? data : {})) {
      if (!Array.isArray(list)) continue
      const wrong = list.filter((x) => x && Number.isInteger(x.unit) && x.unit !== Number(m[1]))
      if (wrong.length) err(`tests/${f}: ${key} has items of another unit (${wrong.map((x) => `${x.id}: unit ${x.unit}`).slice(0, 5).join(', ')}); this file is unit ${m[1]}`)
    }
  }
  // Weak tags link to grammar cards: every tag a quiz's grammar draws should have tagCards.
  for (const { file, data: q } of quizConfigs) {
    if (!Number.isInteger(q.unit) || !q.tagCards || typeof q.tagCards !== 'object') continue
    const tags = uniq(parts.grammar.filter((x) => x?.unit === q.unit).map((x) => x?.tag).filter(isText))
    const bare = tags.filter((t) => !isTextList(q.tagCards[t]))
    if (bare.length) warn(`${file} tagCards: no cards for tag(s) ${bare.join(', ')} that unit ${q.unit} grammar items use`)
  }
  for (const x of untaught) group('warn', 'Quiz bank: words not taught by the end of the unit (README: only what the unit and earlier lessons teach)', x)
}

/* ---------- M3a: irregular verbs (s2/irregular-verbs.json) ---------- */
const IRREGULAR_COUNT = 50
if (irregularVerbs.length) {
  const where = 's2/irregular-verbs.json'
  if (irregularVerbs.length !== IRREGULAR_COUNT) err(`${where}: ${irregularVerbs.length} verbs (should be ${IRREGULAR_COUNT})`)
  const bases = new Map()
  const groupZh = new Map()
  for (const v of irregularVerbs) {
    if (!v || typeof v !== 'object') {
      err(`${where}: every entry must be an object`)
      continue
    }
    const vw = `${where} ${v.id}`
    for (const f of ['base', 'past', 'zh', 'group', 'groupZh', 'ipaBase', 'ipaPast']) if (!isText(v[f])) err(`${vw}: missing ${f}`)
    if (isText(v.base) && v.id !== `iv_${v.base.toLowerCase()}`) warn(`${vw}: id does not match "iv_${v.base.toLowerCase()}"`)
    if (isText(v.base)) {
      if (bases.has(norm(v.base))) err(`${vw}: base "${v.base}" is also ${bases.get(norm(v.base))}`)
      else bases.set(norm(v.base), v.id)
    }
    if (isText(v.group) && isText(v.groupZh)) {
      if (groupZh.has(v.group) && groupZh.get(v.group) !== v.groupZh) warn(`${vw}: groupZh differs from other verbs of group "${v.group}"`)
      else groupZh.set(v.group, v.groupZh)
    }
    if (!isText(v.example?.en) || !isText(v.example?.zh)) err(`${vw}: needs example.en and example.zh (the sentence face uses them)`)
    else if (isText(v.past) && !new RegExp(`\\b${v.past.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(v.example.en)) {
      warn(`${vw}: example "${v.example.en}" does not use the past form "${v.past}"`)
    }
    // Same spelling, different sound (read /red/): TTS needs a sayPast.
    if (isText(v.base) && norm(v.base) === norm(v.past) && v.ipaBase !== v.ipaPast && !isText(v.sayPast)) {
      warn(`${vw}: past is spelt like the base but sounds different; add sayPast`)
    }
    // One recording for both forms is fine only when they sound the same (put, cut); read /red/ needs its own or null.
    if (v.audioPast != null && v.audioPast === v.audio && v.ipaBase !== v.ipaPast) {
      err(`${vw}: audioPast is the base form's recording but the past sounds different (use null so TTS says sayPast)`)
    }
    if (v.lessonId != null) {
      const lesson = s2LessonById.get(v.lessonId)
      if (!lesson) err(`${vw}: lessonId "${v.lessonId}" is not an S2 lesson (use null when no lesson introduces it)`)
      else {
        const listed = Object.values(lesson.newItems || {}).some((ids) => (ids || []).includes(v.id))
        if (!listed) err(`${vw}: lessonId ${v.lessonId} but that lesson's newItems does not list it`)
      }
    }
    const at = introducedIn.get(v.id)
    if (at && v.lessonId == null) group('error', `${where}: in a lesson's newItems but lessonId is null (set it)`, `${v.id} → ${at}`)
    else if (at && at !== v.lessonId) err(`${vw}: introduced in ${at} but lessonId is ${v.lessonId}`)
    // M3b: content/s2/SYLLABUS.md assigns each verb to a lesson.
    const planned = isText(v.base) ? syllabus.irregular.get(norm(v.base)) : null
    if (syllabus.found && syllabus.irregular.size) {
      if (!planned) warn(`${vw}: not in the SYLLABUS.md irregular-verb table`)
      else if (at && at !== planned) warn(`${vw}: introduced in ${at} but SYLLABUS.md plans ${planned}`)
      else if (!at && s2LessonById.has(planned)) group('warn', `${where}: SYLLABUS.md plans these in a lesson whose newItems does not list them`, `${v.id} (${planned})`)
    }
  }
  if (syllabus.irregular.size) {
    const bases = new Set(irregularVerbs.map((v) => norm(v?.base)))
    for (const [base, at] of syllabus.irregular) if (!bases.has(base)) warn(`${where}: SYLLABUS.md plans "${base}" for ${at} but it is not in the file`)
  }
  const groups = new Set(irregularVerbs.map((v) => v?.group).filter(isText))
  if (groups.size < 5 || groups.size > 10) warn(`${where}: ${groups.size} groups (README: 5–10)`)
}

/* ---------- M3a: writing tasks (write/tasks.json) ---------- */
/**
 * M4a email checks for an anchor text: lib/writingCheck.js checkEmail when it exists (the page's own
 * check), otherwise the README rules (greeting line, closing + name, word range, capitals, I,
 * half-width punctuation). → the failed checks as "type (title)" strings.
 */
const EMAIL_GREETING = /^\s*(hi|hello|dear|hey)\s+[A-Z][\w'.-]*(\s+[A-Za-z][\w'.-]*){0,3}\s*,\s*$/
const EMAIL_CLOSING = /^\s*(best|thanks|thank you|best wishes|see you(\s+\w+)?|love|cheers|regards|kind regards|all the best|take care|talk soon)\s*,\s*$/i
function emailProblems(text, task) {
  if (typeof writingCheck.checkEmail === 'function') {
    const r = writingCheck.checkEmail(text, task)
    return r.issues.map((i) => `${i.type} (${i.titleZh})`)
  }
  const out = []
  const lines = String(text ?? '').split('\n').map((l) => l.trim()).filter(Boolean)
  if (!EMAIL_GREETING.test(lines[0] || '')) out.push('greeting')
  if (lines.length < 3 || !EMAIL_CLOSING.test(lines[lines.length - 2]) || !/^[A-Z][\w'.-]*(\s+[A-Z][\w'.-]*){0,2}$/.test(lines[lines.length - 1])) out.push('closing')
  const n = plainWords(text)
  if ((task.minWords && n < task.minWords) || (task.maxWords && n > task.maxWords)) out.push(`words (${n})`)
  if (/[，。？！：；“”（）、]/.test(text)) out.push('fullwidth')
  if (/(^|[^A-Za-z'])i([^A-Za-z']|$)/.test(text)) out.push('capitalI')
  return out
}
const EMAIL_LEVELS = new Set([1, 2, 3])
function checkEmailTask(t, where) {
  if (!EMAIL_LEVELS.has(t.level)) err(`${where}: level must be 1, 2 or 3 (got ${JSON.stringify(t.level)})`)
  const e = t.email
  if (!e || typeof e !== 'object') err(`${where}: missing email { to, subject, requireSubject }`)
  else {
    if (!isText(e.to)) err(`${where}: email.to is missing (the greeting names this person)`)
    if (e.requireSubject != null && typeof e.requireSubject !== 'boolean') err(`${where}: email.requireSubject must be true or false`)
    if (e.subject != null && !isText(e.subject)) err(`${where}: email.subject must be text or null`)
    if (e.requireSubject && t.level === 1 && !isText(e.subject)) err(`${where}: level 1 with requireSubject needs email.subject (the subject field is prefilled with it)`)
  }
  const blanks = (String(t.frame ?? '').match(/_{2,}/g) || []).length
  if (t.level === 1) {
    if (!isText(t.frame)) err(`${where}: level 1 needs a frame with ___ blanks`)
    else if (!blanks) err(`${where}: frame has no ___ blanks`)
    if (!isTextList(t.blanksZh)) err(`${where}: level 1 needs blanksZh (one hint per blank)`)
    else if (blanks && t.blanksZh.length !== blanks) err(`${where}: frame has ${blanks} blanks but blanksZh has ${t.blanksZh.length} hints`)
  } else if (t.frame != null) warn(`${where}: frame is only used at level 1`)
  const parts = t.parts
  if (parts != null || t.level === 2 || t.level === 3) {
    if (!Array.isArray(parts) || !parts.length) err(`${where}: level ${t.level} needs parts [{ labelZh, hintZh, bank }]`)
    else {
      parts.forEach((p, k) => {
        const pw = `${where} part ${k + 1}`
        if (!isText(p?.labelZh) || !isText(p?.hintZh)) err(`${pw}: needs labelZh and hintZh`)
        if (!Array.isArray(p?.bank) || !p.bank.every(isText)) err(`${pw}: bank must be a list of phrases`)
        else if (t.level === 2 && !p.bank.length) warn(`${pw}: empty bank (level 2 inserts bank phrases)`)
        else if (new Set(p.bank.map(norm)).size !== p.bank.length) warn(`${pw}: bank lists a phrase twice`)
      })
    }
  }
  const minOk = Number.isInteger(t.minWords) && t.minWords > 0
  const maxOk = Number.isInteger(t.maxWords) && t.maxWords > 0
  if (!minOk || !maxOk) err(`${where}: minWords and maxWords must be positive integers`)
  else if (t.minWords > t.maxWords) err(`${where}: minWords ${t.minWords} is more than maxWords ${t.maxWords}`)
  if (!isTextList(t.checklistZh)) err(`${where}: checklistZh must be a non-empty list`)
  else if (t.checklistZh.length > 8) err(`${where}: checklistZh has ${t.checklistZh.length} items (max 8)`)
  if (t.feedbackFocusZh == null) warn(`${where}: missing feedbackFocusZh (used by 导出求反馈)`)
  else if (!isTextList(t.feedbackFocusZh)) err(`${where}: feedbackFocusZh must be a non-empty list of strings`)
  for (const k of ['fail', 'pass', 'good']) {
    const a = t.anchors?.[k]
    if (!isText(a?.en) || !isText(a?.noteZh)) {
      err(`${where}: anchor "${k}" needs en and noteZh`)
      continue
    }
    const problems = emailProblems(a.en, t)
    if (k === 'fail') {
      if (!problems.length) warn(`${where}: anchor "fail" passes every mechanical email check; make sure it is clearly weak in content (or give it a format slip)`)
      continue
    }
    // The pass and good anchors meet every mechanical check (the good one may run long).
    const words = problems.filter((p) => /^words\b/.test(p))
    const other = problems.filter((p) => !/^words\b/.test(p))
    if (other.length || (k === 'pass' && words.length)) err(`${where}: anchor "${k}" fails the email checks: ${[...other, ...(k === 'pass' ? words : [])].join('; ')}`)
    if (k === 'good' && words.length) warn(`${where}: anchor "good" is outside ${t.minWords}–${t.maxWords} words`)
    // Level 1: the anchors are filled frames.
    if (t.level === 1 && isText(t.frame) && typeof writingCheck.blanksFromText === 'function' && !writingCheck.blanksFromText(t.frame, a.en)) {
      warn(`${where}: anchor "${k}" does not follow the frame (level 1 emails are the filled frame)`)
    }
  }
  // content/s3/SYLLABUS.md email task table: when it opens and its level.
  const plan = s3Syllabus.writeTasks.get(t.id)
  if (plan) {
    if (t.afterLessonId !== plan.afterLessonId) err(`${where}: afterLessonId ${t.afterLessonId} but content/s3/SYLLABUS.md opens it after ${plan.afterLessonId}`)
    if (plan.level != null && t.level !== plan.level) err(`${where}: level ${t.level} but content/s3/SYLLABUS.md plans level ${plan.level}`)
    if (t.stage !== 3) err(`${where}: stage ${t.stage} but it is an S3 task (SYLLABUS.md)`)
  } else if (t.stage === 3 && s3Syllabus.writeTasks.size) warn(`${where}: S3 task not in the content/s3/SYLLABUS.md email task table`)
  // M4b: SYLLABUS 邮件写作任务: 60–80 words (level 1, fill-in: 40–70).
  if (t.stage === 3 && Number.isInteger(t.minWords) && Number.isInteger(t.maxWords)) {
    const [lo, hi] = t.level === 1 ? [40, 70] : [60, 80]
    if (t.minWords < lo || t.maxWords > hi) warn(`${where}: ${t.minWords}–${t.maxWords} words (SYLLABUS: level ${t.level} within ${lo}–${hi})`)
  }
  // Day C of the lesson that opens it links to it (README: output { writeTaskId }).
  const opener = s3Lessons.find((l) => l.data.id === t.afterLessonId)?.data
  if (t.stage === 3 && opener && opener.output?.writeTaskId !== t.id) {
    warn(`${where}: ${opener.id} opens it but its output does not link it ({ "writeTaskId": "${t.id}" })`)
  }
}
const lessonStage = (id) => (s1LessonIds.has(id) ? 1 : s2LessonIds.has(id) ? 2 : s3LessonIds.has(id) ? 3 : null)
const plainWords = (text) => String(text ?? '').trim().split(/\s+/).filter(Boolean).length
for (const t of writeTasks) {
  if (!t || typeof t !== 'object') {
    err('write/tasks.json: every task must be an object')
    continue
  }
  const where = `write/tasks.json ${t.id}`
  if (!Number.isInteger(t.stage) || t.stage < 1) err(`${where}: stage must be a positive integer`)
  if (t.afterLessonId != null) {
    const st = lessonStage(t.afterLessonId)
    if (!st && s3Syllabus.lessons.has(t.afterLessonId)) warn(`${where}: afterLessonId ${t.afterLessonId} is not written yet`)
    else if (!st) err(`${where}: afterLessonId "${t.afterLessonId}" is not a lesson`)
    else if (st !== t.stage) warn(`${where}: stage ${t.stage} but ${t.afterLessonId} is an S${st} lesson`)
  }
  if (!isText(t.kind)) err(`${where}: missing kind`)
  if (!isText(t.titleZh)) err(`${where}: missing titleZh`)
  if (!isText(t.promptZh)) err(`${where}: missing promptZh`)
  if (t.kind === 'email') {
    checkEmailTask(t, where)
    continue
  }
  const steps = t.steps
  if (!Array.isArray(steps) || !steps.length) err(`${where}: steps must be a non-empty list`)
  else {
    steps.forEach((st, k) => {
      if (!isText(st?.labelZh) || !isText(st?.hintZh)) err(`${where}: step ${k + 1} needs labelZh and hintZh`)
      if (st?.starters != null && !isTextList(st.starters, 0)) err(`${where}: step ${k + 1} starters must be a list of strings`)
    })
  }
  const minOk = Number.isInteger(t.minWords) && t.minWords > 0
  const maxOk = Number.isInteger(t.maxWords) && t.maxWords > 0
  if (!minOk || !maxOk) err(`${where}: minWords and maxWords must be positive integers`)
  else if (t.minWords > t.maxWords) err(`${where}: minWords ${t.minWords} is more than maxWords ${t.maxWords}`)
  if (!isTextList(t.checklistZh)) err(`${where}: checklistZh must be a non-empty list`)
  for (const k of ['fail', 'pass', 'good']) {
    const a = t.anchors?.[k]
    if (!isText(a?.en) || !isText(a?.noteZh)) err(`${where}: anchor "${k}" needs en and noteZh`)
    else if (k !== 'fail' && minOk && maxOk) {
      const n = plainWords(a.en)
      if (n < t.minWords || n > t.maxWords) warn(`${where}: anchor "${k}" has ${n} words (task asks for ${t.minWords}–${t.maxWords})`)
    }
  }
  if (t.feedbackFocusZh == null) warn(`${where}: missing feedbackFocusZh (used by 导出求反馈)`)
  else if (!isTextList(t.feedbackFocusZh)) err(`${where}: feedbackFocusZh must be a non-empty list of strings`)
  // M3b: the S2 diary tasks of content/s2/SYLLABUS.md open after the lesson it names.
  const planned = syllabus.writeTasks.get(t.id)
  if (planned && t.afterLessonId !== planned) warn(`${where}: afterLessonId ${t.afterLessonId} but SYLLABUS.md opens it after ${planned}`)
  if (planned && t.stage !== 2) err(`${where}: stage ${t.stage} but it is an S2 task (SYLLABUS.md)`)
  if (!planned && t.stage === 2 && syllabus.writeTasks.size) warn(`${where}: S2 task not in the SYLLABUS.md writing-task table`)
}
{
  const have = new Set(writeTasks.map((t) => t?.id))
  for (const [id, at] of syllabus.writeTasks) if (!have.has(id)) group('warn', 'write/tasks.json: S2 tasks planned in SYLLABUS.md but missing', `${id} (after ${at})`)
  // S3: only once the lesson that opens the task exists.
  for (const [id, p] of s3Syllabus.writeTasks) {
    if (!have.has(id) && s3LessonIds.has(p.afterLessonId)) group('warn', 'write/tasks.json: S3 email tasks planned in content/s3/SYLLABUS.md after a lesson that exists, but missing', `${id} (after ${p.afterLessonId})`)
  }
}

/* ---------- M3a: external links (links.json) ---------- */
const LINK_KINDS = new Set(['read', 'listen', 'both'])
const CN_ACCESS = new Set(['ok', 'slow', 'blocked', 'unknown'])
const LINK_LEVELS = new Set(['S0', 'S1', 'S2', 'S3', 'S4', 'S5'])
const linkIds = new Set()
const linkUrls = new Map()
for (const [k, l] of links.entries()) {
  if (!l || typeof l !== 'object') {
    err(`links.json: entry ${k + 1} must be an object`)
    continue
  }
  const where = `links.json ${l.id || `entry ${k + 1}`}`
  if (!isText(l.id)) err(`${where}: missing id`)
  else if (linkIds.has(l.id)) err(`${where}: duplicate id`)
  else linkIds.add(l.id)
  let url = null
  try {
    url = new URL(l.url)
  } catch {
    err(`${where}: url "${l.url}" is not a valid URL`)
  }
  if (url && url.protocol !== 'https:') err(`${where}: url must be https (got ${url.protocol})`)
  if (url) {
    if (linkUrls.has(l.url)) warn(`${where}: same url as ${linkUrls.get(l.url)}`)
    else linkUrls.set(l.url, l.id)
  }
  if (!isText(l.titleEn) && !isText(l.titleZh)) err(`${where}: needs titleEn or titleZh`)
  if (!LINK_KINDS.has(l.kind)) err(`${where}: kind "${l.kind}" should be read, listen or both`)
  if (!CN_ACCESS.has(l.cnAccess)) err(`${where}: cnAccess "${l.cnAccess}" should be ok, slow, blocked or unknown`)
  if (l.levels != null && (!Array.isArray(l.levels) || !l.levels.every((x) => LINK_LEVELS.has(x)))) {
    warn(`${where}: levels should be a list of S0–S5`)
  }
  if (l.free != null && typeof l.free !== 'boolean') warn(`${where}: free should be true or false`)
  if (!isText(l.noteZh)) warn(`${where}: missing noteZh`)
}

/* ---------- audio manifest ---------- */
if (audioManifest && !Array.isArray(audioManifest.files)) err('audio-manifest.json: "files" must be an array')
else if (audioManifest) {
  for (const f of audioManifest.files) {
    if (!existsSync(join(root, '..', 'public', 'audio', f))) err(`audio-manifest.json: file "${f}" not found in public/audio/`)
  }
}

/* ---------- id manifest ---------- */
const contentIds = [...idOwner.keys()].sort()
const manifestPath = join(root, 'id-manifest.json')
const writeManifest = process.argv.includes('--write-manifest')
const manifestExists = existsSync(manifestPath)
let manifest = manifestExists ? readJson('id-manifest.json') : null
if (!manifest) manifest = { ids: [], redirects: {} }
const listed = new Set(manifest.ids || [])
const redirects = manifest.redirects || {}
if ((manifest.ids || []).length !== listed.size) err('id-manifest.json: duplicate ids')

const missing = contentIds.filter((id) => !listed.has(id))
if (missing.length && writeManifest) {
  manifest.ids = [...new Set([...(manifest.ids || []), ...missing])].sort()
  manifest.redirects = redirects
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(`id-manifest.json: added ${missing.length} id(s)`)
} else if (!manifestExists) {
  err('id-manifest.json: missing (run with --write-manifest to create it)')
} else {
  for (const id of missing) err(`id-manifest.json: content id "${id}" is not listed (ids are permanent; add it)`)
}
const present = new Set(contentIds)
for (const id of manifest.ids || []) {
  if (present.has(id)) continue
  const to = redirects[id]
  if (!to) err(`id-manifest.json: "${id}" no longer exists in content and has no redirect (ids must never disappear)`)
  else if (!present.has(to)) err(`id-manifest.json: redirect "${id}" → "${to}" points to a missing id`)
}
for (const [from, to] of Object.entries(redirects)) {
  if (!listed.has(from)) err(`id-manifest.json: redirect source "${from}" is not in ids`)
  if (!present.has(to)) err(`id-manifest.json: redirect "${from}" → "${to}" points to a missing id`)
}

/* ---------- S1 vocabulary budget (docs/ROADMAP.md: 24 lessons × 11 words, 24 × 5 chunks, 12 readers × 6 words) ---------- */
const S1_BUDGET = { lessons: 24, readers: 12, words: 264, chunks: 120, readerWords: 72 }
const offBy = (n, target) => Math.abs(n - target) / target
const budgetLine =
  `S1 vocabulary: ${s1Lexicon.length} / ${S1_BUDGET.words} lesson words, ${s1Chunks.length} / ${S1_BUDGET.chunks} chunks, ` +
  `${readerGlossaryWords} / ${S1_BUDGET.readerWords} reader words (${s1Lessons.length} / ${S1_BUDGET.lessons} lessons, ` +
  `${s1Readers.length} / ${S1_BUDGET.readers} readers).`
if (s1Lessons.length >= S1_BUDGET.lessons) {
  for (const [label, n, target] of [
    ['lesson words', s1Lexicon.length, S1_BUDGET.words],
    ['chunks', s1Chunks.length, S1_BUDGET.chunks],
  ]) {
    if (offBy(n, target) > 0.1) warn(`S1 budget: ${n} ${label}, more than 10% off the planned ${target}`)
  }
  // Reader words only count once every planned reader exists.
  if (s1Readers.length >= S1_BUDGET.readers && offBy(readerGlossaryWords, S1_BUDGET.readerWords) > 0.1) {
    warn(`S1 budget: ${readerGlossaryWords} reader words, more than 10% off the planned ${S1_BUDGET.readerWords}`)
  }
}

/* ---------- S2 vocabulary (content/s2/SYLLABUS.md: 28 lessons × ~12 words incl. 50 irregular verbs, 28 × 4 chunks, 20 stories) ---------- */
const S2_BUDGET = { lessons: S2_BUDGET_LESSONS, stories: 20, words: 336, chunks: 112 }
// Irregular verbs a lesson introduces (its newItems, or the verb's lessonId while that is still null there).
const s2IrrInLessons = irregularVerbs.filter((v) => v && (introducedIn.has(v.id) || s2LessonById.has(v.lessonId))).length
const s2BudgetLine =
  `S2 vocabulary: ${s2Lexicon.length} + ${s2IrrInLessons} irregular / ${S2_BUDGET.words} lesson words, ${s2Chunks.length} / ${S2_BUDGET.chunks} chunks, ` +
  `${storyGlossaryWords} story glossary words, ${storyWords} story words (${s2Lessons.length} / ${S2_BUDGET.lessons} lessons, ` +
  `${s2Stories.length} / ${S2_BUDGET.stories} stories, ${irregularVerbs.length} irregular verbs, ${writeTasks.filter((t) => (Number(t?.stage) || 0) <= 2).length} writing tasks, ${links.length} links).`
if (s2Lessons.length >= S2_BUDGET.lessons) {
  for (const [label, n, target] of [
    ['lesson words (incl. irregular verbs)', s2Lexicon.length + s2IrrInLessons, S2_BUDGET.words],
    ['chunks', s2Chunks.length, S2_BUDGET.chunks],
  ]) {
    if (offBy(n, target) > 0.1) warn(`S2 budget: ${n} ${label}, more than 10% off the planned ${target}`)
  }
}

/* ---------- S3 vocabulary (README "M4a additions": 30 lessons × ~13 words + phrases, 30 × 3 chunks, 25 readers) ---------- */
const S3_BUDGET = { lessons: S3_BUDGET_LESSONS, readers: 25, entries: 390, chunks: 90 }
const s3Phrases = s3Lexicon.filter((w) => w.type === 'phrase').length
const s3BudgetLine =
  `S3 vocabulary: ${s3Lexicon.length} / ${S3_BUDGET.entries} lesson entries (${s3Lexicon.length - s3Phrases} words + ${s3Phrases} phrases), ` +
  `${s3Chunks.length} / ${S3_BUDGET.chunks} chunks, ${s3ReaderGlossaryWords} reader glossary words, ${s3ReaderWords} reader words ` +
  `(${s3Lessons.length} / ${S3_BUDGET.lessons} lessons, ${s3Readers.length} / ${S3_BUDGET.readers} readers, ` +
  `${writeTasks.filter((t) => t?.kind === 'email').length} email tasks, ${quizConfigs.length} unit quizzes).`
if (s3Lessons.length >= S3_BUDGET.lessons) {
  for (const [label, n, target] of [
    ['lesson entries (words + phrases)', s3Lexicon.length, S3_BUDGET.entries],
    ['chunks', s3Chunks.length, S3_BUDGET.chunks],
  ]) {
    if (offBy(n, target) > 0.1) warn(`S3 budget: ${n} ${label}, more than 10% off the planned ${target}`)
  }
}
// Per unit, once all its lessons exist: content/s3/SYLLABUS.md 单元词汇分工 (about 65 entries a unit).
for (const [unit, plan] of s3Syllabus.units) {
  if (!plan.entries || !unitWritten(unit)) continue
  const n = s3Lexicon.filter((w) => unitOfItem(w) === unit).length
  if (offBy(n, plan.entries) > 0.1) warn(`S3 budget: unit ${unit} has ${n} lexicon entries, more than 10% off the planned ${plan.entries}`)
}

/* ---------- report ---------- */
flushGroups()
for (const w of warnings) console.warn(`warn  ${w}`)
for (const e of errors) console.error(`error ${e}`)
console.log(budgetLine)
console.log(s2BudgetLine)
console.log(s3BudgetLine)
console.log(
  `${letters.length} letters, ${phonemes.length} phonemes, ${lessons.length} lessons, ${wordsById.size} words, ` +
    `${pairs.length} pairs, ${chunks.length} chunks, ${sightWords.length} sight words, ${s1Lexicon.length} S1 words, ` +
    `${s1Chunks.length} S1 chunks, ${s1Lessons.length} S1 lessons, ${s1Readers.length} S1 readers, ` +
    `${s2Lexicon.length} S2 words, ${s2Chunks.length} S2 chunks, ${s2Lessons.length} S2 lessons, ${s2Stories.length} S2 stories, ` +
    `${s3Lexicon.length} S3 words + phrases, ${s3Chunks.length} S3 chunks, ${s3Lessons.length} S3 lessons, ${s3Readers.length} S3 readers, ` +
    `${grammarCards.length} grammar cards, ` +
    `${tests.length} tests${s1Bank ? ' + S1 bank' : ''}, ${quizConfigs.length} unit quizzes, ` +
    `${contentIds.length} ids. ` +
    `${errors.length} error(s), ${warnings.length} warning(s).`,
)
process.exit(errors.length ? 1 : 0)
