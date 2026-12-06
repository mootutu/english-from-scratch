#!/usr/bin/env node
// Validates content/ cross-references (see content/README.md). No dependencies.
// Usage: node scripts/check-content.mjs            check everything
//        node scripts/check-content.mjs --write-manifest   also add new ids to id-manifest.json
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'content')
const errors = []
const warnings = []
const err = (msg) => errors.push(msg)
const warn = (msg) => warnings.push(msg)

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
const tests = readDir('tests')
for (const [name, list] of [
  ['sight-words.json', sightWords],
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
for (const { file, data } of tests) claim(data.id, file, 'test_')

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

for (const w of sightWords) {
  const where = `sight-words.json ${w.id}`
  if (!isText(w.en) || !isText(w.zh) || !isText(w.ipa)) err(`${where}: needs en, zh and ipa`)
  if (isText(w.en) && w.id !== `sw_${w.en.toLowerCase()}`) warn(`${where}: id does not match "sw_${String(w.en).toLowerCase()}"`)
  if (!isText(w.example?.en) || !isText(w.example?.zh)) err(`${where}: needs example.en and example.zh`)
}

const phonicsEn = new Set([...wordsById.values()].map((w) => norm(w.en)))
const sightEn = new Map(sightWords.map((w) => [norm(w.en), w.id]))
const lexSense = new Map()
for (const w of s1Lexicon) {
  const where = `s1/lexicon ${w.id}`
  if (!isText(w.en) || !isText(w.zh) || !isText(w.ipa)) err(`${where}: needs en, zh and ipa`)
  if (!isText(w.pos)) err(`${where}: missing pos`)
  if (!s1LessonIds.has(w.lessonId)) err(`${where}: unknown lessonId "${w.lessonId}"`)
  if (sightEn.has(norm(w.en))) warn(`${where}: "${w.en}" is also sight word ${sightEn.get(norm(w.en))} (taught twice)`)
  if (phonicsEn.has(norm(w.en))) warn(`${where}: "${w.en}" is already an S0 phonics word`)
  const sense = `${norm(w.en)}|${w.zh}`
  if (lexSense.has(sense)) err(`${where}: same word and meaning as ${lexSense.get(sense)}`)
  else lexSense.set(sense, w.id)
}

for (const c of s1Chunks) {
  const where = `s1/chunks ${c.id}`
  if (!isText(c.en) || !isText(c.zh)) err(`${where}: missing en or zh`)
  if (!s1LessonIds.has(c.lessonId)) err(`${where}: unknown lessonId "${c.lessonId}"`)
  if (chunkZh.has(c.zh)) warn(`${where}: same zh as ${chunkZh.get(c.zh)} ("${c.zh}")`)
  else chunkZh.set(c.zh, c.id)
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

function checkExercise(ex, ew) {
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
      if (!learnable(ex.itemId)) err(`${ew}: unknown itemId "${ex.itemId}"`)
      const opts = ex.optionIds || []
      if (opts.length < 2) err(`${ew}: needs at least 2 options`)
      if (!opts.includes(ex.itemId)) err(`${ew}: optionIds do not include the target "${ex.itemId}"`)
      if (new Set(opts).size !== opts.length) err(`${ew}: duplicate options`)
      for (const id of opts) if (!learnable(id)) err(`${ew}: unknown optionId "${id}"`)
      const zhs = opts.map((id) => learnable(id)?.zh).filter(Boolean)
      if (new Set(zhs).size !== zhs.length) err(`${ew}: two options have the same Chinese meaning`)
      break
    }
    default:
      err(`${ew}: unknown exercise type "${ex.type}"`)
  }
}

s1Lessons.forEach(({ file, name, data: l }, i) => {
  const where = file
  const m = /^u(\d+)-l(\d+)$/.exec(name)
  if (!m) err(`${where}: file name should be uU-lL.json`)
  else {
    if (l.id !== `s1-u${m[1]}-l${m[2]}`) err(`${where}: id "${l.id}" should be "s1-u${m[1]}-l${m[2]}"`)
    if (l.unit !== Number(m[1])) err(`${where}: unit ${l.unit} should be ${Number(m[1])}`)
  }
  if (l.stage !== 1) err(`${where}: stage should be 1`)
  if (l.order !== i + 1) err(`${where}: order ${l.order} should be ${i + 1}`)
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
      if (!learnable(id)) err(`${where}: newItems.${day} unknown id "${id}"`)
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
    checkExercise(ex, ew)
  })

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
})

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

/* ---------- M2a: gate tests ---------- */
const SKILLS = new Set(['letter-sound', 'phonics', 'pairs', 'chunk-meaning'])
const isRatio = (x) => typeof x === 'number' && x >= 0 && x <= 1
for (const { file, data: t } of tests) {
  const where = file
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
    if (!SKILLS.has(s.skill)) err(`${sw}: unknown skill "${s.skill}"`)
    if (!Number.isInteger(s.count) || s.count <= 0) err(`${sw}: count must be a positive integer`)
    if (s.passSub != null && !isRatio(s.passSub)) err(`${sw}: passSub must be between 0 and 1`)
  }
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

/* ---------- report ---------- */
for (const w of warnings) console.warn(`warn  ${w}`)
for (const e of errors) console.error(`error ${e}`)
console.log(
  `${letters.length} letters, ${phonemes.length} phonemes, ${lessons.length} lessons, ${wordsById.size} words, ` +
    `${pairs.length} pairs, ${chunks.length} chunks, ${sightWords.length} sight words, ${s1Lexicon.length} S1 words, ` +
    `${s1Chunks.length} S1 chunks, ${s1Lessons.length} S1 lessons, ${grammarCards.length} grammar cards, ${tests.length} tests, ` +
    `${contentIds.length} ids. ` +
    `${errors.length} error(s), ${warnings.length} warning(s).`,
)
process.exit(errors.length ? 1 : 0)
