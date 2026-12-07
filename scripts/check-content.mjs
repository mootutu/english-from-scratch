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
// M3b: lib/lemma.js (the reader's word matcher) with its content import stubbed; S2 plan tables.
import { loadLemma } from './lemma-node.mjs'
import { readS2Syllabus } from './s2-syllabus.mjs'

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
const isBankFile = (name) => /-bank$/.test(name)
const tests = readDir('tests').filter((t) => !isBankFile(t.name))
const s1Bank = existsSync(join(root, 'tests', 's1-bank.json')) ? readJson('tests/s1-bank.json') : null
const s1Readers = readDir('s1/readers').sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
// M3a (stage S2 framework): lessons, per-unit words/chunks, series stories, irregular verbs, writing tasks, links.
const s2Lexicon = flatDir('s2/lexicon')
const s2Chunks = flatDir('s2/chunks')
const s2Lessons = readDir('s2/lessons').sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
const s2Stories = readDir('s2/stories').sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
const optionalJson = (rel) => (existsSync(join(root, rel)) ? readJson(rel) : null)
const irregularRaw = optionalJson('s2/irregular-verbs.json')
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
      if (!single) warn(`${where}: multi-word entry should have audio null (got "${w.audio}")`)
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
const tagAllowed = (tag, stage) => MISTAKE_TAGS.has(tag) || (stage === 1 ? S1_LEGACY_TAGS.has(tag) : S2_ADDED_TAGS.has(tag))
const unknownTags = new Map() // "S1|tag" -> count
/** S2: lessons per unit (content/s2/SYLLABUS.md: order = (U-1)*4 + L). */
const S2_LESSONS_PER_UNIT = 4
/** S2 has 28 lessons (7 units x 4). */
const S2_BUDGET_LESSONS = 28

/**
 * One standard lesson (S1 or S2, same schema). S1: order is the position in the sorted list;
 * S2: order = (U-1)*4 + L, items may be iv_ verbs, and day B/C has at least 2 transform exercises.
 */
function checkStageLesson({ file, name, data: l }, i, stage) {
  const where = file
  const lookup = stage === 2 ? learnableS2 : learnable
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
    const want = (Number(m[1]) - 1) * S2_LESSONS_PER_UNIT + Number(m[2])
    if (Number(m[2]) > S2_LESSONS_PER_UNIT) err(`${where}: S2 units have ${S2_LESSONS_PER_UNIT} lessons`)
    if (l.order !== want) err(`${where}: order ${l.order} should be ${want} ((unit - 1) x ${S2_LESSONS_PER_UNIT} + lesson)`)
    else if (l.order !== i + 1) warn(`${where}: order ${l.order}, but it is lesson ${i + 1} of the S2 lessons that exist (one is missing before it)`)
  }
  if (!isText(l.titleZh) || !isText(l.titleEn)) err(`${where}: needs titleZh and titleEn`)
  if (!isTextList(l.canDo)) err(`${where}: canDo must be a non-empty list`)

  const lines = l.dialogue?.lines || []
  if (!lines.length) err(`${where}: dialogue has no lines`)
  lines.forEach((ln, k) => {
    if (!isText(ln.speaker) || !isText(ln.en) || !isText(ln.zh)) err(`${where}: dialogue line ${k + 1} needs speaker, en and zh`)
  })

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
  else {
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

/* ---------- M3a: reader words (rw_ ids, content/index.js readerWordsById) ---------- */
// The first reader that glosses a word owns its rw_ id; later readers share that SRS item. Warn when
// the shared item would be confusing: different spellings that make the same id, or another meaning.
const rwIdOf = (en) =>
  `rw_${String(en ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')}`
const rwOwner = new Map() // rw id -> { en, zh, reader }
for (const { data: r } of [...s1Readers, ...s2Stories]) {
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
const GRAMMAR_TAGS = new Set(['be', 'third-person-s', 'do-does', 'there-be', 'can', 'a-an', 'plural', 'this-that', 'have-has', 'wh', 'prep', 'imperative'])
const LISTENING_TAGS = new Set(['number', 'price', 'time', 'personal'])
const isRatio = (x) => typeof x === 'number' && x >= 0 && x <= 1
const BANK_SKILLS = new Set(['grammar', 'reading', 'writing', 'dialogue', 'speaking'])
for (const { file, data: t } of tests) {
  const where = file
  const stage = Number.isInteger(t.stage) ? t.stage : t.id === 'test_s2' ? 2 : 1
  const gTags = stage >= 2 ? S2_TAGS : GRAMMAR_TAGS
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
    } else if (!SKILLS.has(s.skill)) err(`${sw}: unknown skill "${s.skill}"`)
    if (!Number.isInteger(s.count) || s.count <= 0) err(`${sw}: count must be a positive integer`)
    if (s.passSub != null && !isRatio(s.passSub)) err(`${sw}: passSub must be between 0 and 1`)
    if (s.skill === 'grammar') {
      if (!isTextList(s.tags)) err(`${sw}: grammar sections need a non-empty tags list`)
      else for (const tag of s.tags) if (!gTags.has(tag)) err(`${sw}: unknown grammar tag "${tag}"`)
    }
    // M3b section fields: bank, draw, passages (lib/gates.js).
    if (s.bank != null && s.bank !== 's1' && s.bank !== 's2') err(`${sw}: bank "${s.bank}" should be "s2" (or "s1")`)
    // grammar / reading / writing fall back to the S1 bank without it (dialogue / speaking default to s2).
    if (stage >= 2 && ['grammar', 'reading', 'writing'].includes(s.skill) && s.bank !== 's2') {
      err(`${sw}: needs bank: "s2" (otherwise it draws from tests/s1-bank.json)`)
    }
    if (s.bank != null && !BANK_SKILLS.has(s.skill)) warn(`${sw}: bank is ignored for skill "${s.skill}"`)
    if (s.draw != null) {
      const d = s.draw
      if (s.skill !== 'vocab') err(`${sw}: draw is only for vocab sections`)
      if (!d || typeof d !== 'object' || Array.isArray(d)) err(`${sw}: draw must be an object { s1, s2 }`)
      else {
        for (const [k, n] of Object.entries(d)) {
          if (k !== 's1' && k !== 's2') err(`${sw}: draw.${k} (only s1 and s2)`)
          else if (!Number.isInteger(n) || n < 0) err(`${sw}: draw.${k} must be a non-negative integer`)
        }
        const sum = (d.s1 || 0) + (d.s2 || 0)
        if (Number.isInteger(s.count) && sum !== s.count) err(`${sw}: draw adds up to ${sum}, count is ${s.count}`)
      }
    } else if (stage >= 2 && s.skill === 'vocab') warn(`${sw}: no draw ({ s1, s2 }); it would draw S1 items only`)
    if (s.passages != null) {
      if (s.skill !== 'reading') err(`${sw}: passages is only for reading sections`)
      if (!Number.isInteger(s.passages) || s.passages < 1) err(`${sw}: passages must be a positive integer`)
      else if (Number.isInteger(s.count) && s.count !== 5 * s.passages) err(`${sw}: count ${s.count} but ${s.passages} passage(s) x 5 questions = ${5 * s.passages}`)
    }
  }
  if (t.tagCards != null) {
    // Cards must exist once every lesson of the stage is written; before that a missing card is planned.
    const allLessons = stage >= 2 ? s2Lessons.length >= S2_BUDGET_LESSONS : s1Lessons.length >= 24
    if (typeof t.tagCards !== 'object' || Array.isArray(t.tagCards)) err(`${where}: tagCards must be an object`)
    else {
      for (const [tag, ids] of Object.entries(t.tagCards)) {
        if (!gTags.has(tag)) err(`${where} tagCards: unknown grammar tag "${tag}"`)
        if (!isTextList(ids)) err(`${where} tagCards.${tag}: must be a non-empty list of grammar card ids`)
        else {
          for (const id of ids) {
            if (grammarIds.has(id)) continue
            if (allLessons) err(`${where} tagCards.${tag}: grammar card "${id}" does not exist (no content/grammar/${id}.json)`)
            else warn(`${where} tagCards.${tag}: grammar card "${id}" does not exist yet`)
          }
        }
      }
      const used = new Set(secs.filter((s) => s.skill === 'grammar').flatMap((s) => s.tags || []))
      for (const tag of used) if (!t.tagCards[tag]) warn(`${where} tagCards: no cards for tag "${tag}"`)
    }
  }
}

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
const lessonStage = (id) => (s1LessonIds.has(id) ? 1 : s2LessonIds.has(id) ? 2 : null)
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
    if (!st) err(`${where}: afterLessonId "${t.afterLessonId}" is not a lesson`)
    else if (st !== t.stage) warn(`${where}: stage ${t.stage} but ${t.afterLessonId} is an S${st} lesson`)
  }
  if (!isText(t.kind)) err(`${where}: missing kind`)
  if (!isText(t.titleZh)) err(`${where}: missing titleZh`)
  if (!isText(t.promptZh)) err(`${where}: missing promptZh`)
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
  `${s2Stories.length} / ${S2_BUDGET.stories} stories, ${irregularVerbs.length} irregular verbs, ${writeTasks.length} writing tasks, ${links.length} links).`
if (s2Lessons.length >= S2_BUDGET.lessons) {
  for (const [label, n, target] of [
    ['lesson words (incl. irregular verbs)', s2Lexicon.length + s2IrrInLessons, S2_BUDGET.words],
    ['chunks', s2Chunks.length, S2_BUDGET.chunks],
  ]) {
    if (offBy(n, target) > 0.1) warn(`S2 budget: ${n} ${label}, more than 10% off the planned ${target}`)
  }
}

/* ---------- report ---------- */
flushGroups()
for (const w of warnings) console.warn(`warn  ${w}`)
for (const e of errors) console.error(`error ${e}`)
console.log(budgetLine)
console.log(s2BudgetLine)
console.log(
  `${letters.length} letters, ${phonemes.length} phonemes, ${lessons.length} lessons, ${wordsById.size} words, ` +
    `${pairs.length} pairs, ${chunks.length} chunks, ${sightWords.length} sight words, ${s1Lexicon.length} S1 words, ` +
    `${s1Chunks.length} S1 chunks, ${s1Lessons.length} S1 lessons, ${s1Readers.length} S1 readers, ` +
    `${s2Lexicon.length} S2 words, ${s2Chunks.length} S2 chunks, ${s2Lessons.length} S2 lessons, ${s2Stories.length} S2 stories, ` +
    `${grammarCards.length} grammar cards, ` +
    `${tests.length} tests${s1Bank ? ' + S1 bank' : ''}, ` +
    `${contentIds.length} ids. ` +
    `${errors.length} error(s), ${warnings.length} warning(s).`,
)
process.exit(errors.length ? 1 : 0)
