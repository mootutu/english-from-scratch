// Download audio for the content's audio paths: MP3 transcodes of Wikimedia Commons recordings
// and isolated phonics sounds from Feed the Monster (GitHub, pinned commit); then regenerate content/audio-manifest.json, content/audio-credits.json and docs/audio-credits.md.
//   node scripts/fetch-commons-audio.mjs            # fetch missing files
//   node scripts/fetch-commons-audio.mjs --refresh  # re-download everything
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const C = join(ROOT, 'content')
const AUDIO = join(ROOT, 'public', 'audio')
const UA = 'english-from-scratch-audio-fetch/1.0 (https://github.com/mootutu/english-from-scratch)'
const refresh = process.argv.includes('--refresh')

const json = (p) => JSON.parse(readFileSync(join(C, p), 'utf8'))
const sources = json('audio-sources.json')
const letters = json('letters.json')
const phonemes = json('phonemes.json')
const pairs = json('pairs.json')
const lessons = readdirSync(join(C, 'phonics')).filter((f) => f.endsWith('.json')).map((f) => json(`phonics/${f}`))

/** target audio path → { title, kind } */
const targets = new Map()
const wordTitle = (en) => sources.wordOverrides[en] || `File:En-us-${en}.ogg`

for (const lesson of lessons) for (const w of lesson.words) if (w.audio) targets.set(w.audio, { title: wordTitle(w.en), kind: 'word' })
for (const p of pairs) for (const side of [p.a, p.b]) if (side.audio) targets.set(side.audio, { title: wordTitle(side.en), kind: 'word' })

// S0 sight words, S1/S2/S3 lexicon and S2 irregular verbs: single words only. Multi-word entries (audio
// null, or a space in the spoken form), S3 phrases (type "phrase": phrasal verbs, collocations) and
// the words listed in "ttsOnly" (no trustworthy US recording) stay on TTS.
const sightWords = existsSync(join(C, 'sight-words.json')) ? json('sight-words.json') : []
const lexiconOf = (stage) => {
  const dir = join(C, stage, 'lexicon')
  return existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort().flatMap((f) => json(`${stage}/lexicon/${f}`))
    : []
}
const irregularVerbs = existsSync(join(C, 's2', 'irregular-verbs.json')) ? json('s2/irregular-verbs.json') : []
const ttsOnly = sources.ttsOnly || {}
// An audio path that needs a recording other than the word's usual one (words/read_past.mp3 →
// File:En-us-read-past.ogg, while "read" itself maps to the present-tense En-us-read.ogg).
const pathOverrides = sources.pathOverrides || {}
const ttsWords = new Map() // spoken word → reason it stays on TTS
const multiWord = new Set() // entries that are not a single word
const SINGLE_WORD = /^[A-Za-z][A-Za-z'-]*$/
/** Queue the recording of one word for an audio path (a path already queued keeps its entry: same word, same recording). */
function addWord(word, path, kind) {
  if (ttsOnly[word]) {
    ttsWords.set(word, ttsOnly[word])
    return
  }
  if (!targets.has(path)) targets.set(path, { title: pathOverrides[path] || wordTitle(word), kind })
}
for (const e of [...sightWords, ...lexiconOf('s1'), ...lexiconOf('s2'), ...lexiconOf('s3')]) {
  const word = e.say || e.en
  if (!e.audio || e.type === 'phrase' || !SINGLE_WORD.test(word)) {
    multiWord.add(e.en) // multi-word, digits, punctuation → TTS
    continue
  }
  addWord(word, e.audio, 'vocab')
}
// Irregular verbs: the base form (audio) and the past form (audioPast). A past form without its own
// file (audioPast null) is spoken by TTS from sayPast (src/lib/srs.js irrPastSound); check-content
// forbids sharing the base form's file when the two sound different (read /riːd/ → read /red/). A past
// form spelt like the base gets its own path and a "pathOverrides" entry for its recording.
for (const v of irregularVerbs) {
  if (v.audio && SINGLE_WORD.test(v.say || v.base)) addWord(v.say || v.base, v.audio, 'irr')
  if (!v.audioPast) {
    if (SINGLE_WORD.test(v.past)) {
      ttsWords.set(
        `${v.past}（${v.base} 的过去式${v.ipaPast ? ` ${v.ipaPast}` : ''}）`,
        `没有单独的过去式录音；用 TTS 读「${v.sayPast || v.past}」。`,
      )
    }
    continue
  }
  if (!SINGLE_WORD.test(v.past)) continue
  addWord(v.past, v.audioPast, 'irr')
}
const iso = sources.isolatedSounds
const isoTitle = (phonemeId) => iso?.files[phonemeId] && `FTM:${iso.files[phonemeId]}`
/** Isolated sound if Feed the Monster has one, otherwise the Commons IPA sample. */
function phonemeSource(phonemeId, path) {
  if (path?.startsWith('sounds/') && isoTitle(phonemeId)) return { title: isoTitle(phonemeId), kind: 'phonics-sound' }
  const title = sources.phonemes[phonemeId]
  return title ? { title, kind: 'ipa-sample' } : null
}
for (const ph of phonemes) {
  const src = ph.audio && phonemeSource(ph.id, ph.audio)
  if (src) targets.set(ph.audio, src)
}
for (const l of letters) {
  const src = l.audioSound && phonemeSource(l.soundPhonemeId, l.audioSound)
  if (src) targets.set(l.audioSound, src)
}

async function api(params) {
  const url = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ ...params, action: 'query', format: 'json' })
  const res = await fetch(url, { headers: { 'User-Agent': UA } })
  if (!res.ok) throw new Error(`API ${res.status}`)
  return res.json()
}

const stripHtml = (s = '') => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

/**
 * Turn Commons boilerplate in the Artist field into a plain name:
 *   "No machine-readable author provided. X assumed …"   → X
 *   "The original uploader was X at English Wikipedia"  → X (English Wikipedia)
 *   "Speaker: X Recorder: X" (Lingua Libre)              → X;  different names → X (recorded by Y)
 *   "recorded by X" → X;  "X, 13 August 2005" → X
 */
function normalizeArtist(raw) {
  let s = stripHtml(raw)
  let m = s.match(/^No machine-readable author provided\.\s*(.+?) assumed/)
  if (m) return m[1]
  m = s.match(/^The original uploader was (.+?) at (.+?Wikipedia)/)
  if (m) return `${m[1]} (${m[2]})`
  m = s.match(/^Speaker:\s*(.+?)\s+Recorder:\s*(.+)$/i)
  if (m) return m[1].toLowerCase() === m[2].toLowerCase() ? m[1] : `${m[1]} (recorded by ${m[2]})`
  s = s.replace(/^recorded by\s+/i, '')
  s = s.replace(/,\s*(?:\d{1,2} [A-Z][a-z]+ \d{4}|[A-Z][a-z]+ \d{1,2},? \d{4}|\d{4}-\d{2}-\d{2})$/, '')
  return s
}

/** The word of a default En-us-<word> title ("File:En-us-Sun.ogg" → "sun"), or null. */
const enUsWord = (title) => {
  const m = /^File:En-us-(.+)\.[a-z0-9]+$/i.exec(title)
  return m ? m[1].replace(/_/g, ' ').toLowerCase() : null
}

/** Author from the file page's wikitext, e.g. "Recorded by [[user:karmosin|Peter Isotalo]]". */
async function authorFromWikitext(title) {
  const data = await api({ titles: title, prop: 'revisions', rvprop: 'content', rvslots: 'main' })
  const page = Object.values(data.query.pages)[0]
  const text = page?.revisions?.[0]?.slots?.main?.['*'] || ''
  const link = (x) => x.replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1').replace(/\{\{[^}]*\}\}/g, '').trim()
  const recorded = text.match(/Recorded by\s+([^\n.]+)/i)
  if (recorded) return link(recorded[1])
  const author = text.match(/\|\s*[Aa]uthor\s*=\s*([^\n]+)/)
  if (author && link(author[1])) return link(author[1])
  // {{PD-self}} / {{self|…}}: the uploader released their own recording, so the first uploader is the author.
  if (/\{\{\s*(PD-self|self\s*\|)/i.test(text)) {
    const info = await api({ titles: title, prop: 'imageinfo', iiprop: 'user', iilimit: 50 })
    const versions = Object.values(info.query.pages)[0]?.imageinfo || []
    const uploader = versions.at(-1)?.user
    if (uploader) return `${uploader} (User:${uploader})`
  }
  return null
}

const NEEDS_ATTRIBUTION = (license) => /\bCC BY\b/i.test(license || '')
const prevCredits = existsSync(join(C, 'audio-credits.json')) ? JSON.parse(readFileSync(join(C, 'audio-credits.json'), 'utf8')) : []
const prevByPath = Object.fromEntries(prevCredits.map((c) => [c.path, c]))

const titles = [...new Set([...targets.values()].map((t) => t.title))].filter((t) => t.startsWith('File:'))
const meta = new Map()
const rejected = new Map() // title → why it is not used

// Feed the Monster files: fixed attribution from the repo's LICENSE, URLs pinned to a commit.
for (const t of new Set([...targets.values()].map((x) => x.title).filter((x) => x.startsWith('FTM:')))) {
  const file = t.slice(4)
  const repoPath = `${iso.dir}/${file}`.split('/').map(encodeURIComponent).join('/')
  meta.set(t, {
    mp3: `https://raw.githubusercontent.com/${iso.repo}/${iso.ref}/${repoPath}`,
    page: `https://github.com/${iso.repo}/blob/${iso.ref}/${repoPath}`,
    artist: iso.author,
    license: iso.license,
    licenseUrl: iso.licenseUrl,
  })
}
for (let i = 0; i < titles.length; i += 40) {
  const batch = titles.slice(i, i + 40)
  const data = await api({
    titles: batch.join('|'),
    prop: 'videoinfo',
    viprop: 'derivatives|url|extmetadata',
    viextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl',
    redirects: 1,
  })
  const norm = Object.fromEntries((data.query.normalized || []).map((n) => [n.to, n.from]))
  const redir = Object.fromEntries((data.query.redirects || []).map((r) => [r.to, norm[r.from] || r.from]))
  for (const page of Object.values(data.query.pages)) {
    const key = redir[page.title] || norm[page.title] || page.title
    if (page.missing !== undefined || !page.videoinfo) {
      meta.set(key, null)
      continue
    }
    // A default En-us-<word> title that redirects to another accent (e.g. En-ca-) is not a US recording;
    // one that redirects to another word's En-us file (a renamed misidentified recording) is not this word.
    if (key.startsWith('File:En-us-') && !page.title.startsWith('File:En-us-')) {
      meta.set(key, null)
      rejected.set(key, `redirects to ${page.title}, not a US recording`)
      continue
    }
    if (key.startsWith('File:En-us-') && enUsWord(key) !== enUsWord(page.title)) {
      meta.set(key, null)
      rejected.set(key, `redirects to ${page.title}, a different word`)
      continue
    }
    const vi = page.videoinfo[0]
    const mp3 = (vi.derivatives || []).find((d) => d.type === 'audio/mpeg')
    const md = vi.extmetadata || {}
    meta.set(key, {
      mp3: mp3?.src || null,
      page: vi.descriptionurl,
      artist: (sources.authors || {})[key] || normalizeArtist(md.Artist?.value) || null,
      license: md.LicenseShortName?.value || 'unknown',
      licenseUrl: md.LicenseUrl?.value || null,
    })
  }
}

// Fill in authors that extmetadata leaves out (e.g. the IPA samples by Peter Isotalo).
for (const [title, m] of meta) {
  if (m && !m.artist) {
    const fromText = await authorFromWikitext(title)
    // "Recorded by Dvortygirl, 13 August 2005" → "Dvortygirl"
    m.artist = fromText && normalizeArtist(fromText)
    if (!m.artist && !NEEDS_ATTRIBUTION(m.license)) m.artist = 'unknown'
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** GET with Wikimedia-friendly pacing: back off on 429/503, honouring Retry-After. */
async function fetchPolitely(url, attempts = 6) {
  let wait = 5000
  for (let i = 0; ; i += 1) {
    let res
    try {
      res = await fetch(url, { headers: { 'User-Agent': UA } })
    } catch (err) {
      // Network hiccup (DNS, reset): retry like a 503, then report as missing.
      if (i >= attempts - 1) return { ok: false, status: `network: ${err.cause?.code || err.message}` }
      console.log(`  network error (${err.cause?.code || err.message}), waiting ${Math.round(wait / 1000)}s`)
      await sleep(wait)
      wait = Math.min(wait * 2, 120000)
      continue
    }
    if ((res.status !== 429 && res.status !== 503) || i >= attempts - 1) return res
    const retryAfter = Number(res.headers.get('retry-after'))
    const ms = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : wait
    console.log(`  ${res.status}, waiting ${Math.round(ms / 1000)}s`)
    await sleep(ms)
    wait = Math.min(wait * 2, 120000)
  }
}
const downloaded = new Map() // title → local file already fetched this run
const credits = []
const missing = []

/** Keep the previous credit for a file we still ship but could not refresh this run. */
function keepPrevious(path, title, reason) {
  const prev = prevByPath[path]
  if (prev && prev.title === title && existsSync(join(AUDIO, path))) {
    console.log(`  kept previous credit for ${path} (${reason})`)
    credits.push({ ...prev, artist: (sources.authors || {})[title] || normalizeArtist(prev.artist) })
    return
  }
  missing.push({ path, title, reason })
}

for (const [path, { title, kind }] of [...targets].sort()) {
  const m = meta.get(title)
  if (!m || !m.mp3) {
    keepPrevious(path, title, m ? 'no mp3 transcode' : rejected.get(title) || 'not on Commons')
    continue
  }
  const dest = join(AUDIO, path)
  mkdirSync(dirname(dest), { recursive: true })
  // Re-download when the configured source changed since the file was fetched.
  const sourceChanged = prevByPath[path] && prevByPath[path].title !== title
  if (refresh || sourceChanged || !existsSync(dest)) {
    if (downloaded.has(title)) {
      copyFileSync(downloaded.get(title), dest)
    } else {
      const res = await fetchPolitely(m.mp3)
      if (!res.ok) {
        keepPrevious(path, title, `download ${res.status}`)
        continue
      }
      writeFileSync(dest, Buffer.from(await res.arrayBuffer()))
      await sleep(1500)
    }
  }
  downloaded.set(title, dest)
  credits.push({ path, kind, title, ...m })
}

// Every file we ship needs a credit; the manifest lists what is actually on disk.
function walk(dir, base = '') {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name), `${base}${e.name}/`) : [`${base}${e.name}`],
  )
}
const onDisk = walk(AUDIO).filter((f) => /\.(mp3|m4a|ogg|wav)$/i.test(f)).sort()
const credited = new Set(credits.map((c) => c.path))
const uncredited = onDisk.filter((f) => !credited.has(f))
const noAuthor = credits.filter((c) => NEEDS_ATTRIBUTION(c.license) && (!c.artist || c.artist === 'unknown'))
if (uncredited.length || noAuthor.length) {
  for (const f of uncredited) console.error(`  no credit for public/audio/${f} — add its source or delete it`)
  for (const c of noAuthor) console.error(`  ${c.title} (${c.license}) has no author — add it to "authors" in content/audio-sources.json`)
  console.error('Not writing manifest/credits: every shipped file needs an attribution.')
  process.exit(1)
}

const files = onDisk
writeFileSync(join(C, 'audio-manifest.json'), JSON.stringify({ files }, null, 2) + '\n')
writeFileSync(
  join(C, 'audio-credits.json'),
  JSON.stringify(credits.map(({ path, kind, title, page, artist, license, licenseUrl }) => ({ path, kind, title, page, artist, license, licenseUrl })), null, 2) + '\n',
)

const byLicense = credits.reduce((acc, c) => ((acc[c.license] = (acc[c.license] || 0) + 1), acc), {})
const row = (c) => `| \`${c.path}\` | [${c.title.replace(/^File:/, '').replace(/^FTM:/, 'Feed the Monster · ')}](${c.page}) | ${c.artist.replace(/\|/g, '/')} | ${c.licenseUrl ? `[${c.license}](${c.licenseUrl})` : c.license} |`
// Lingua Libre recordings, grouped by speaker, with the speaker's accent from audio-sources.json.
const llBySpeaker = {}
for (const c of credits.filter((x) => x.kind === 'word' || x.kind === 'vocab' || x.kind === 'irr')) {
  // The word comes from the path (words may contain hyphens, e.g. T-shirt), the speaker is what lies between.
  const word = c.path.replace(/^.*\//, '').replace(/\.mp3$/, '')
  const m = c.title.match(/^File:LL-Q\d+ \([a-z]+\)-(.+)\.wav$/)
  if (m && m[1].toLowerCase().endsWith(`-${word.toLowerCase()}`)) {
    ;(llBySpeaker[m[1].slice(0, -(word.length + 1))] ||= new Set()).add(word)
  }
}
const llNote = Object.entries(llBySpeaker)
  .map(([speaker, words]) => `；${[...words].sort().join('、')} 是 Lingua Libre 上 ${speaker} 的录音${sources.speakers?.[speaker] ? `，${sources.speakers[speaker]}` : ''}`)
  .join('')
const ttsList = [
  ...[...ttsWords].map(([w, why]) => `- **${w}**：${why}`),
  ...(multiWord.size ? [`- 多词词条和短语（${[...multiWord].join('、')}）：只有单词有录音，多词词条和短语一律用 TTS。`] : []),
].join('\n') || '无'
const md = `# 音频来源

本站的录音来自 [Wikimedia Commons](https://commons.wikimedia.org/)（使用 Commons 提供的 MP3 转码版本）和开源识字游戏 [Feed the Monster](https://github.com/curiouslearning/FeedTheMonster)（原始 WAV 文件），都未做其他修改。各文件的作者和许可证见下表；CC BY-SA 许可的文件以同样的许可证再分发。

本文件由 \`npm run fetch:audio\`（scripts/fetch-commons-audio.mjs）根据 \`content/audio-sources.json\` 自动生成，请不要手工修改。

- 共 ${credits.length} 个文件：${Object.entries(byLicense).map(([k, v]) => `${k} ${v} 个`).join('，')}
- **单词**（S0 拼读词、对立词、高频词、S1/S2/S3 词汇和 S2 不规则动词的原形与过去式）：美式英语真人录音，默认用 Commons 上的 \`En-us-<单词>\` 系列。没有 En-us 录音或录音有问题的词，改用其他美式录音（见 \`content/audio-sources.json\` 的 \`wordOverrides\`）${llNote}。
- **the、a**：用弱读录音（En-us-the-unstressed /ðə/、En-us-a-unstressed /ə/），和高频词页面上的音标一致。
- **音素和字母音**：美式英语的单音录音（每个文件只有一个音，来自 Feed the Monster，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，许可声明见其 [LICENSE](https://github.com/${iso.repo}/blob/${iso.ref}/LICENSE)），用于字母音、拼读和拼写题。
- **/θ/、/ð/、/ŋ/、/ə/**：Feed the Monster 没有这几个音，暂用语音学的 IPA 标准音样本（不是美式英语录音；辅音样本约 2 秒，把这个辅音放在几个音节里示范，所以拼读时这三个辅音只高亮、不发声）。双元音还没有样本，继续用例词代读。
- **字母名、语块、慢速拼读、多词词条和 S3 短语**（如 find out、make plans）：还没有录音，使用设备的语音合成（TTS）。

## 还缺的录音

${missing.length ? missing.map((m) => `- \`${m.path}\` ← ${m.title}（${m.reason}）`).join('\n') : '无'}

## 留给语音合成（TTS）的单词

${ttsList}

## 单词与对立词（S0 拼读）

| 文件 | 来源 | 作者 | 许可证 |
|---|---|---|---|
${credits.filter((c) => c.kind === 'word').map(row).join('\n')}

## 高频词与 S1/S2/S3 词汇

| 文件 | 来源 | 作者 | 许可证 |
|---|---|---|---|
${credits.filter((c) => c.kind === 'vocab').map(row).join('\n')}

## 不规则动词（S2，原形和过去式）

和上面词汇共用的文件（如 make、come）只列在上面一次。

| 文件 | 来源 | 作者 | 许可证 |
|---|---|---|---|
${credits.filter((c) => c.kind === 'irr').map(row).join('\n')}

## 单音录音（Feed the Monster，音素和字母音）

| 文件 | 来源 | 作者 | 许可证 |
|---|---|---|---|
${credits.filter((c) => c.kind === 'phonics-sound').map(row).join('\n')}

## IPA 标准音样本（/θ/、/ð/、/ŋ/、/ə/）

| 文件 | 来源 | 作者 | 许可证 |
|---|---|---|---|
${credits.filter((c) => c.kind === 'ipa-sample').map(row).join('\n')}
`
writeFileSync(join(ROOT, 'docs', 'audio-credits.md'), md)

console.log(`${credits.length} files ready, ${missing.length} missing.`)
console.log(byLicense)
for (const m of missing) console.log('  missing', m.path, '←', m.title, `(${m.reason})`)
