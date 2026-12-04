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
    `${pairs.length} pairs, ${chunks.length} chunks, ${contentIds.length} ids. ` +
    `${errors.length} error(s), ${warnings.length} warning(s).`,
)
process.exit(errors.length ? 1 : 0)
