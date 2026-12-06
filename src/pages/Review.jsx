import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero'
import AudioButton from '../components/AudioButton'
import IpaText from '../components/IpaText'
import { IconArrow } from '../components/Icons'
import ListenPick from '../components/exercises/ListenPick'
import SpellTiles from '../components/exercises/SpellTiles'
import ReviewIllo from '../illustrations/ReviewIllo'
import NoVoiceNotice from '../components/NoVoiceNotice'
import { FACES, chunks, itemById, lessons, lessonsById, s1Chunks, s1Lexicon, sightWords, wordsById } from '../content'
import { hasRecording, isSilent, playAudio, stopAll } from '../lib/audio'
import { canSpeakEnglish, useCanSpeak } from '../lib/capability'
import { meaningZh } from '../lib/compare'
import { recordPairAnswer } from '../lib/learning'
import { letterOptions as pickLetterOptions, letterSoundPrompt } from '../lib/letterQuiz'
import { focusQuietly, scrollBehavior } from '../lib/motion'
import {
  Rating,
  dueCards,
  estimateReviewMinutes,
  formatInterval,
  grade,
  previewIntervals,
} from '../lib/srs'
import { recordMistake, streak, useStore } from '../lib/storage'
import './Review.css'

const SESSION_CAP = 60

const KIND_ZH = { letter: '字母', word: '单词', sight: '视觉词', pair: '听辨', chunk: '语块', lex: 'S1 单词' }

const GRADES = [
  { rating: Rating.Again, zh: '忘了', tone: 'again' },
  { rating: Rating.Hard, zh: '有点难', tone: 'hard' },
  { rating: Rating.Good, zh: '记得', tone: 'good' },
  { rating: Rating.Easy, zh: '很简单', tone: 'easy' },
]

/* ---------- helpers ---------- */

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function minutesLabel(min) {
  return `${Math.max(1, Math.round(min))} 分钟`
}

/** Earliest due date among active cards, or null if there are none. */
function nextDue(srs) {
  let min = null
  for (const entry of Object.values(srs)) {
    if (entry.retired || !entry.card?.due) continue
    const d = new Date(entry.card.due)
    if (!min || d < min) min = d
  }
  return min
}

function formatClock(date) {
  try {
    return date.toLocaleString('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

const lessonOrder = Object.fromEntries(lessons.map((l) => [l.id, l.order]))

/** Every grapheme use in the phonics words: { g, phonemeId, order } (order = lesson where it is taught). */
const graphemeUses = Object.values(wordsById).flatMap((w) =>
  (w.segments || [])
    .filter((s) => s.g)
    .map((s) => ({ g: s.g, phonemeId: s.phonemeId, order: lessonOrder[w.lessonId] ?? Infinity })),
)

function letterOptions(letter) {
  return pickLetterOptions(letter).map((l) => ({
    id: l.id,
    label: `${l.upper} ${l.lower}`,
    sub: l.example?.en,
    audio: l.audioSound,
    say: l.example?.en,
  }))
}

/**
 * Two distractor tiles for spelling a word. Only graphemes the learner has been taught
 * (lessons up to the word's own), and never one that can spell a sound of the answer
 * (c / k / ck, s / ss, f / ff / ph): "kat" for /kæt/ must not be graded wrong.
 * The lesson's own curated distractors come first.
 */
function wordDistractors(word) {
  const segs = word.segments || []
  const own = new Set(segs.map((s) => s.g))
  const sounds = new Set(segs.map((s) => s.phonemeId))
  const banned = new Set(graphemeUses.filter((u) => sounds.has(u.phonemeId)).map((u) => u.g))
  const ok = (g) => !own.has(g) && !banned.has(g)
  const curated = (lessonsById[word.lessonId]?.exercises || []).find(
    (e) => e.type === 'spellTiles' && e.wordId === word.id,
  )
  const picked = [...new Set((curated?.distractors || []).filter(ok))].slice(0, 2)
  if (picked.length >= 2) return picked
  const order = lessonOrder[word.lessonId] ?? Infinity
  const pool = [...new Set(graphemeUses.filter((u) => u.order <= order).map((u) => u.g))].filter(
    (g) => ok(g) && !picked.includes(g),
  )
  return [...picked, ...shuffle(pool).slice(0, 2 - picked.length)]
}

/** Meaning parts of a Chinese gloss: "新的；新来的" → ["新的", "新来的"]. */
function zhParts(zh) {
  return String(zh || '')
    .split(/[；;，,、/／]/)
    .map((p) => p.replace(/[（(].*?[）)]/g, '').replace(/[。？！?!.\s]/g, ''))
    .filter(Boolean)
}

/** True when two glosses share a meaning, so both would be right answers. */
function zhOverlaps(a, b) {
  const pa = zhParts(a)
  const pb = new Set(zhParts(b))
  return pa.some((p) => pb.has(p))
}

const normEn = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9' ]/g, '').trim()

/**
 * Three meaning distractors, from other scenes first so near-synonyms (Hi / Hello) never compete.
 * S1 lesson chunks draw from S0 + S1 chunks; S0 chunks stay with S0 chunks.
 */
function chunkOptions(chunk) {
  const seen = [chunk.zh]
  const others = []
  const isS1 = Boolean(chunk.lessonId)
  const source = isS1 ? [...chunks, ...s1Chunks] : chunks
  const pool = shuffle(source.filter((c) => c.id !== chunk.id && normEn(c.en) !== normEn(chunk.en)))
  const ordered = [...pool.filter((c) => c.scene !== chunk.scene), ...pool.filter((c) => c.scene === chunk.scene)]
  for (const c of ordered) {
    if (others.length >= 3) break
    if (seen.some((z) => z === c.zh || zhOverlaps(z, c.zh))) continue
    seen.push(c.zh)
    others.push(c)
  }
  return shuffle([chunk, ...others]).map((c) => ({
    id: c.id,
    label: c.zh,
    sub: c.en,
    audio: c.audio,
    say: c.say || c.en,
  }))
}

/**
 * Three other sight words to pick from by ear. Never one that sounds the same
 * (to / two share /tuː/), so a correct hearing can't be graded wrong.
 */
function sightOptions(word) {
  const others = []
  for (const w of shuffle(sightWords)) {
    if (others.length >= 3) break
    if (w.id === word.id || normEn(w.en) === normEn(word.en) || w.ipa === word.ipa) continue
    others.push(w)
  }
  return shuffle([word, ...others]).map((w) => ({
    id: w.id,
    label: w.en,
    sub: w.zh,
    audio: w.audio,
    say: w.say || w.en,
  }))
}

/**
 * Three Chinese-meaning distractors for an S1 word. Leaves out other senses of the same
 * English word and homophones (they sound identical), and any gloss sharing a meaning.
 * Words from the same lesson come first: the learner has met them together.
 */
function lexOptions(word) {
  const others = []
  const seen = [word.zh]
  const pool = shuffle(
    s1Lexicon.filter(
      (w) => w.id !== word.id && normEn(w.en) !== normEn(word.en) && (!w.ipa || w.ipa !== word.ipa) && w.zh,
    ),
  )
  const ordered = [...pool.filter((w) => w.lessonId === word.lessonId), ...pool.filter((w) => w.lessonId !== word.lessonId)]
  for (const w of ordered) {
    if (others.length >= 3) break
    if (seen.some((z) => z === w.zh || zhOverlaps(z, w.zh))) continue
    seen.push(w.zh)
    others.push(w)
  }
  // Notes with English in them (学习（三单 studies）) would name the word just heard.
  return shuffle([word, ...others]).map((w) => ({
    id: w.id,
    label: meaningZh(w.zh),
    sub: w.en,
    audio: w.audio,
    say: w.say || w.en,
  }))
}

/** The audio a listening face depends on, or null for faces that work without sound. */
function listeningAudio(card) {
  const { item } = card
  switch (`${card.kind}:${card.face}`) {
    case 'letter:sound':
      return { audio: item.audioSound, fallbackText: item.example?.en }
    case 'word:listen':
      return { audio: item.audio, fallbackText: item.say || item.en }
    case 'pair:discriminate':
      return { audio: item[card.side].audio, fallbackText: item[card.side].en }
    case 'chunk:listen':
    case 'sight:listen':
    case 'lex:listen':
      return { audio: item.audio, fallbackText: item.say || item.en }
    default:
      return null
  }
}

/**
 * Resolve a due card into everything its face needs. Random choices (options,
 * distractors, pair target) are fixed here so they stay stable while the card is shown.
 * Returns null when the item no longer exists or the face is unknown.
 */
function buildCard(due) {
  const { kind, item } = itemById(due.itemId)
  if (!kind || !item || !FACES[kind]?.includes(due.face)) return null
  const base = { key: due.key, itemId: due.itemId, kind, face: due.face, item }
  switch (`${kind}:${due.face}`) {
    case 'letter:sound':
      if (!item.example?.en) return null
      return { ...base, options: letterOptions(item) }
    case 'letter:name':
      return base
    case 'word:listen':
      if (!item.segments?.length) return null
      return { ...base, distractors: wordDistractors(item) }
    case 'word:read':
      return base
    case 'pair:discriminate': {
      if (!item.a?.en || !item.b?.en) return null
      const side = Math.random() < 0.5 ? 'a' : 'b'
      const options = shuffle(['a', 'b']).map((s) => ({
        id: s,
        label: item[s].en,
        sub: item[s].zh,
        audio: item[s].audio,
        say: item[s].en,
      }))
      return { ...base, side, options }
    }
    case 'chunk:zh2en':
      return base
    case 'chunk:listen':
      return { ...base, options: chunkOptions(item) }
    case 'sight:read':
      return base
    case 'sight:listen': {
      const options = sightOptions(item)
      return options.length >= 2 ? { ...base, options } : null
    }
    case 'lex:listen': {
      if (!item.zh) return null
      const options = lexOptions(item)
      return options.length >= 2 ? { ...base, options } : null
    }
    case 'lex:zh2en':
      return item.zh ? base : null
    default:
      return null
  }
}

/* ---------- objective cards ---------- */

/** Footer after an auto-checked exercise: wrong → Again; right → Good, or Easy on request. */
function ObjectiveFooter({ cardKey, correct, onGrade }) {
  // Grade with the same timestamp as the preview so the label matches what gets scheduled.
  const [at] = useState(() => new Date())
  const preview = useMemo(() => previewIntervals(cardKey, at), [cardKey, at])
  const iv = (r) => (preview ? formatInterval(preview[r], at) : '')
  const goRef = useRef(null)
  // The answer buttons are now disabled; move focus to the next action.
  useEffect(() => focusQuietly(goRef.current), [])
  if (!correct) {
    return (
      <div className="review-next">
        <p className="review-next__note muted">没关系，这张很快会再出现，{iv(Rating.Again)}后再见。</p>
        <button
          type="button"
          className="btn btn--primary btn--block"
          onClick={() => onGrade(Rating.Again, at)}
          ref={goRef}
        >
          继续
          <IconArrow width={16} height={16} />
        </button>
      </div>
    )
  }
  return (
    <div className="review-next">
      <div className="review-next__row">
        <button
          type="button"
          className="btn btn--primary review-next__go"
          onClick={() => onGrade(Rating.Good, at)}
          ref={goRef}
        >
          继续
          {preview && <span className="review-next__iv">{iv(Rating.Good)}后</span>}
        </button>
        <button type="button" className="btn btn--sm review-next__easy" onClick={() => onGrade(Rating.Easy, at)}>
          太简单了
          {preview && <span className="review-next__iv">{iv(Rating.Easy)}后</span>}
        </button>
      </div>
    </div>
  )
}

/** Wraps an exercise: keeps only the first answer, records mistakes, then shows the footer. */
function useFirstAnswer(card, onAnswered) {
  const firstRef = useRef(null)
  const [first, setFirst] = useState(null)
  function handle(correct) {
    if (firstRef.current !== null) return
    firstRef.current = correct
    setFirst(correct)
    if (!correct) recordMistake({ itemId: card.itemId, tag: 'review' })
    onAnswered?.(correct)
  }
  return [first, handle]
}

function LetterSoundCard({ card, onGrade }) {
  const letter = card.item
  const [first, handle] = useFirstAnswer(card)
  const recorded = hasRecording(letter.audioSound)
  return (
    <>
      <ListenPick
        target={{ en: letter.example.en, audio: letter.audioSound }}
        options={card.options}
        correctId={letter.id}
        onResult={(ok) => handle(ok)}
        prompt={letterSoundPrompt(letter, recorded)}
      />
      {!recorded && (
        <p className="review-card__note muted">暂时没有字母音录音，用例词 {letter.example.en} 代读。</p>
      )}
      {first !== null && <ObjectiveFooter cardKey={card.key} correct={first} onGrade={(r, at) => onGrade(r, first, at)} />}
    </>
  )
}

function WordListenCard({ card, onGrade }) {
  const [first, handle] = useFirstAnswer(card)
  return (
    <>
      <SpellTiles word={card.item} distractors={card.distractors} onResult={(ok) => handle(ok)} />
      {first !== null && <ObjectiveFooter cardKey={card.key} correct={first} onGrade={(r, at) => onGrade(r, first, at)} />}
    </>
  )
}

function PairCard({ card, onGrade }) {
  const pair = card.item
  const target = pair[card.side]
  const [first, handle] = useFirstAnswer(card, (ok) => recordPairAnswer(pair.id, ok))
  return (
    <>
      <ListenPick
        target={{ en: target.en, audio: target.audio }}
        options={card.options}
        correctId={card.side}
        onResult={(ok) => handle(ok)}
        prompt={pair.focusZh ? `听一听，选出你听到的词（${pair.focusZh}）。` : '听一听，选出你听到的词。'}
      />
      {first === false && pair.contrastZh && (
        <div className="notice review-card__tip">
          <p>{pair.contrastZh}</p>
        </div>
      )}
      {first !== null && <ObjectiveFooter cardKey={card.key} correct={first} onGrade={(r, at) => onGrade(r, first, at)} />}
    </>
  )
}

function ChunkListenCard({ card, onGrade }) {
  const chunk = card.item
  const [first, handle] = useFirstAnswer(card)
  return (
    <>
      <ListenPick
        target={{ en: chunk.en, say: chunk.say || undefined, audio: chunk.audio }}
        options={card.options}
        correctId={chunk.id}
        onResult={(ok) => handle(ok)}
        prompt="听一听，选出这句话的意思。"
      />
      {first !== null && <ObjectiveFooter cardKey={card.key} correct={first} onGrade={(r, at) => onGrade(r, first, at)} />}
    </>
  )
}

function SightListenCard({ card, onGrade }) {
  const w = card.item
  const [first, handle] = useFirstAnswer(card)
  return (
    <>
      <ListenPick
        target={{ en: w.en, say: w.say || undefined, audio: w.audio }}
        options={card.options}
        correctId={w.id}
        onResult={(ok) => handle(ok)}
        prompt="听一听，选出你听到的视觉词。"
      />
      {first === false && w.noteZh && (
        <div className="notice review-card__tip">
          <p>
            <span lang="en">{w.en}</span>：{w.noteZh}
          </p>
        </div>
      )}
      {first !== null && <ObjectiveFooter cardKey={card.key} correct={first} onGrade={(r, at) => onGrade(r, first, at)} />}
    </>
  )
}

function LexListenCard({ card, onGrade }) {
  const w = card.item
  const [first, handle] = useFirstAnswer(card)
  return (
    <>
      <ListenPick
        target={{ en: w.en, say: w.say || undefined, audio: w.audio }}
        options={card.options}
        correctId={w.id}
        onResult={(ok) => handle(ok)}
        prompt="听一听，选出这个词的意思。"
      />
      {first !== null && (
        <p className="review-card__note muted">
          <span lang="en">{w.en}</span> <IpaText ipa={w.ipa} ipaAlt={w.ipaAlt} />
        </p>
      )}
      {first !== null && <ObjectiveFooter cardKey={card.key} correct={first} onGrade={(r, at) => onGrade(r, first, at)} />}
    </>
  )
}

/* ---------- self-graded cards ---------- */

function SelfGradeCard({ card, prompt, front, back, onReveal, onGrade }) {
  const [revealed, setRevealed] = useState(false)
  const [preview, setPreview] = useState(null) // { at, due: { [rating]: Date } }
  const backRef = useRef(null)

  useEffect(() => {
    // 显示答案 is gone: put focus on the answer so it is read out.
    if (revealed) focusQuietly(backRef.current)
  }, [revealed])

  function reveal() {
    const at = new Date()
    setRevealed(true)
    setPreview({ at, due: previewIntervals(card.key, at) })
    onReveal?.()
  }

  function choose(rating) {
    const ok = rating !== Rating.Again
    if (!ok) recordMistake({ itemId: card.itemId, tag: 'review' })
    onGrade(rating, ok, preview?.at)
  }

  return (
    <div className="review-self">
      <p className="ex__prompt">{prompt}</p>
      <div className="review-self__front">{front}</div>
      {!revealed ? (
        <button type="button" className="btn btn--primary btn--block" onClick={reveal}>
          显示答案
        </button>
      ) : (
        <>
          <div className="review-self__back" ref={backRef} tabIndex={-1}>
            {back}
          </div>
          <p className="review-self__ask muted">你记得怎么样？</p>
          <div className="review-grades" role="group" aria-label="自评">
            {GRADES.map((g) => (
              <button
                type="button"
                key={g.rating}
                className={`review-grade review-grade--${g.tone}`}
                onClick={() => choose(g.rating)}
              >
                <span className="review-grade__label">{g.zh}</span>
                {preview?.due && (
                  <span className="review-grade__iv">{formatInterval(preview.due[g.rating], preview.at)}</span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function LetterNameCard({ card, onGrade }) {
  const l = card.item
  return (
    <SelfGradeCard
      card={card}
      onGrade={onGrade}
      prompt="这个字母叫什么名字？先读出声，再看答案。"
      front={
        <div className="review-glyph" lang="en">
          {l.upper}
          <span className="review-glyph__lower">{l.lower}</span>
        </div>
      }
      onReveal={() => playAudio({ audio: l.audioName, fallbackText: l.name }).catch(() => {})}
      back={
        <div className="review-answer">
          <AudioButton audio={l.audioName} text={l.name} slow label={`读作 ${l.name}`} />
          <IpaText ipa={l.nameIpa} className="review-answer__ipa" />
        </div>
      }
    />
  )
}

function WordReadCard({ card, onGrade }) {
  const w = card.item
  const text = w.say || w.en
  return (
    <SelfGradeCard
      card={card}
      onGrade={onGrade}
      prompt="把这个词读出声，再看答案。"
      front={
        <div className="review-word" lang="en">
          {w.en}
        </div>
      }
      onReveal={() => playAudio({ audio: w.audio, fallbackText: text }).catch(() => {})}
      back={
        <div className="review-answer">
          <AudioButton audio={w.audio} text={text} slow label="再听一遍" />
          <IpaText ipa={w.ipa} ipaAlt={w.ipaAlt} className="review-answer__ipa" />
          <span className="review-answer__zh">{w.zh}</span>
        </div>
      }
    />
  )
}

function ChunkZhCard({ card, onGrade }) {
  const c = card.item
  const text = c.say || c.en
  return (
    <SelfGradeCard
      card={card}
      onGrade={onGrade}
      prompt="用英语怎么说？先说出来，再看答案。"
      front={<div className="review-zh">{c.zh}</div>}
      onReveal={() => playAudio({ audio: c.audio, fallbackText: text }).catch(() => {})}
      back={
        <div className="review-answer review-answer--stack">
          <span className="review-answer__en" lang="en">
            {c.en}
          </span>
          <AudioButton audio={c.audio} text={text} slow label="再听一遍" />
          {c.noteZh && <p className="review-answer__note muted">{c.noteZh}</p>}
        </div>
      }
    />
  )
}

function SightReadCard({ card, onGrade }) {
  const w = card.item
  const text = w.say || w.en
  return (
    <SelfGradeCard
      card={card}
      onGrade={onGrade}
      prompt="一眼认出这个词，读出声，再看答案。"
      front={
        <div className="review-word" lang="en">
          {w.en}
        </div>
      }
      onReveal={() => playAudio({ audio: w.audio, fallbackText: text }).catch(() => {})}
      back={
        <div className="review-answer review-answer--stack">
          <div className="review-answer">
            <AudioButton audio={w.audio} text={text} slow label="再听一遍" />
            <IpaText ipa={w.ipa} ipaAlt={w.ipaAlt} className="review-answer__ipa" />
            <span className="review-answer__zh">{w.zh}</span>
          </div>
          {w.example?.en && (
            <p className="review-answer__note muted">
              <span lang="en">{w.example.en}</span> {w.example.zh}
            </p>
          )}
          {w.noteZh && <p className="review-answer__note muted">{w.noteZh}</p>}
        </div>
      }
    />
  )
}

function LexZhCard({ card, onGrade }) {
  const w = card.item
  const text = w.say || w.en
  return (
    <SelfGradeCard
      card={card}
      onGrade={onGrade}
      prompt="这个意思的英语单词是什么？先说出来，再看答案。"
      front={<div className="review-zh">{meaningZh(w.zh)}</div>}
      onReveal={() => playAudio({ audio: w.audio, fallbackText: text }).catch(() => {})}
      back={
        <div className="review-answer review-answer--stack">
          <span className="review-answer__en" lang="en">
            {w.en}
          </span>
          <div className="review-answer">
            <AudioButton audio={w.audio} text={text} slow label="再听一遍" />
            <IpaText ipa={w.ipa} ipaAlt={w.ipaAlt} className="review-answer__ipa" />
          </div>
          {meaningZh(w.zh) !== w.zh && <p className="review-answer__note muted">{w.zh}</p>}
        </div>
      }
    />
  )
}

const CARD_VIEWS = {
  'letter:sound': LetterSoundCard,
  'letter:name': LetterNameCard,
  'word:listen': WordListenCard,
  'word:read': WordReadCard,
  'pair:discriminate': PairCard,
  'chunk:zh2en': ChunkZhCard,
  'chunk:listen': ChunkListenCard,
  'sight:read': SightReadCard,
  'sight:listen': SightListenCard,
  'lex:listen': LexListenCard,
  'lex:zh2en': LexZhCard,
}

/* ---------- page ---------- */

export default function Review() {
  const [srs] = useStore((s) => s.srs)
  const [log] = useStore((s) => s.log)
  const [phase, setPhase] = useState('idle') // 'idle' | 'session' | 'done'
  const [queue, setQueue] = useState([])
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState([]) // [{ key, correct }]
  const [skipped, setSkipped] = useState(0)
  const [silentSkipped, setSilentSkipped] = useState(0)
  const panelRef = useRef(null)
  const canSpeak = useCanSpeak()
  // "Now" as state so render stays pure; ticks so cards that become due show up.
  const [now, setNow] = useState(() => new Date())

  const due = useMemo(() => dueCards(now, srs, canSpeak), [now, srs, canSpeak])
  const minutes = useMemo(() => estimateReviewMinutes(now, srs, canSpeak), [now, srs, canSpeak])
  const upcoming = useMemo(() => nextDue(srs), [srs])
  // Due listening cards that can't be heard here (no recording, no English voice); start() skips them.
  const silentDue = useMemo(() => {
    if (canSpeak !== false) return 0
    return due.filter((d) => {
      const card = buildCard(d)
      const audio = card && listeningAudio(card)
      return Boolean(audio) && isSilent(audio, false)
    }).length
  }, [due, canSpeak])
  const hasCards = Object.keys(srs).length > 0

  useEffect(() => () => stopAll(), [])

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  function scrollToPanel() {
    requestAnimationFrame(() => {
      const el = panelRef.current
      if (!el) return
      const top = el.getBoundingClientRect().top
      if (top < 0 || top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
    })
  }

  function start() {
    const speaks = canSpeakEnglish()
    const snapshot = dueCards(new Date(), undefined, speaks).slice(0, SESSION_CAP)
    const built = []
    let skip = 0
    let silent = 0
    for (const d of snapshot) {
      const card = buildCard(d)
      if (!card) skip += 1
      // No recording and no English voice: a listening card could only be guessed. Leave it due.
      else if (listeningAudio(card) && isSilent(listeningAudio(card), speaks)) silent += 1
      else built.push(card)
    }
    setQueue(built)
    setIndex(0)
    setResults([])
    setSkipped(skip)
    setSilentSkipped(silent)
    setNow(new Date())
    setPhase(built.length ? 'session' : 'done')
    scrollToPanel()
  }

  function onGrade(rating, correct, at) {
    const card = queue[index]
    stopAll()
    grade(card.key, rating, at || new Date())
    setResults((r) => [...r, { key: card.key, correct }])
    if (index + 1 >= queue.length) {
      setNow(new Date())
      setPhase('done')
    } else setIndex(index + 1)
    scrollToPanel()
  }

  /** A listening card turned out to be silent here (voice check finished late): leave it due, move on. */
  function skipSilent() {
    stopAll()
    setSilentSkipped((n) => n + 1)
    if (index + 1 >= queue.length) {
      setNow(new Date())
      setPhase('done')
    } else setIndex(index + 1)
    scrollToPanel()
  }

  function finishEarly() {
    stopAll()
    setNow(new Date())
    setPhase('done')
  }

  let lead
  if (phase === 'session') lead = `本轮 ${queue.length} 张卡片。答完一张，系统会安排下次复习的时间。`
  else if (due.length > 0)
    lead = `现在有 ${due.length} 张卡片到期，大约需要 ${minutesLabel(minutes)}。${
      due.length > SESSION_CAP ? `每轮最多 ${SESSION_CAP} 张，做完可以再来一轮。` : ''
    }`
  else if (hasCards) lead = '现在没有到期的卡片。按遗忘规律，快忘的时候再复习，记得最牢。'
  else lead = '学过的字母、单词、视觉词、语块和 S1 课文单词会自动进入这里，按遗忘规律安排复习。'

  return (
    <>
      <PageHero eyebrow="REVIEW" title="Review" titleZh="间隔复习" lead={lead} art={<ReviewIllo />}>
        {phase === 'idle' && due.length > 0 && (
          <div className="btn-row review-hero__actions">
            <button type="button" className="btn btn--primary" onClick={start}>
              开始复习
              <IconArrow width={16} height={16} />
            </button>
          </div>
        )}
      </PageHero>

      <section className="section container" ref={panelRef}>
        {phase === 'idle' && due.length === 0 && <EmptyState hasCards={hasCards} upcoming={upcoming} now={now} />}

        {phase === 'idle' && due.length > 0 && <DuePreview due={due} />}
        {phase === 'idle' && silentDue > 0 && (
          <NoVoiceNotice
            what={`${silentDue} 张没有录音的听音卡片`}
            then="复习时会先跳过它们，留到有英语声音的设备上再做"
          />
        )}

        {phase === 'session' && queue[index] && (
          <Session
            card={queue[index]}
            index={index}
            total={queue.length}
            onGrade={onGrade}
            onSkip={skipSilent}
            onStop={finishEarly}
          />
        )}

        {phase === 'done' && (
          <DoneScreen
            results={results}
            skipped={skipped}
            silentSkipped={silentSkipped}
            streakDays={streak(log)}
            moreDue={due.length}
            onAgain={start}
          />
        )}
      </section>
    </>
  )
}

function DuePreview({ due }) {
  const counts = {}
  for (const d of due) counts[d.kind] = (counts[d.kind] || 0) + 1
  return (
    <div className="review-panel">
      <div className="section__head">
        <h2 className="section__title">今天要复习的</h2>
      </div>
      <div className="review-kinds">
        {Object.entries(KIND_ZH)
          .filter(([k]) => counts[k])
          .map(([k, zh]) => (
            <span key={k} className="chip">
              {zh} {counts[k]}
            </span>
          ))}
      </div>
      <p className="muted review-panel__text">
        每张卡片只考一面：有的听音选择（选词或选意思），有的看字或看中文说出来再自评。自评时诚实一点，系统才能把时间安排准。
      </p>
    </div>
  )
}

function Session({ card, index, total, onGrade, onSkip, onStop }) {
  const View = CARD_VIEWS[`${card.kind}:${card.face}`]
  const canSpeak = useCanSpeak()
  const audio = listeningAudio(card)
  // Never trap the learner on a listening card nothing can be heard for.
  const silent = Boolean(audio) && isSilent(audio, canSpeak)
  const pct = Math.round((index / total) * 100)
  const cardRef = useRef(null)
  // The button that led here (开始复习 / 继续 / a grade) has unmounted: focus the new card.
  useEffect(() => focusQuietly(cardRef.current), [index])
  return (
    <div className="review-panel">
      <div className="review-top">
        <span className="review-top__count mono">
          {index + 1} / {total}
        </span>
        <span className="chip chip--accent">{KIND_ZH[card.kind]}</span>
        <button type="button" className="btn btn--ghost btn--sm review-top__stop" onClick={onStop}>
          结束本轮
        </button>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={index}
        aria-label="本轮进度"
      >
        <div className="progress__bar" style={{ width: `${pct}%` }} />
      </div>
      <div className="card review-card" ref={cardRef} tabIndex={-1} role="group" aria-label={`第 ${index + 1} 张，共 ${total} 张`}>
        <View key={`${index}-${card.key}`} card={card} onGrade={onGrade} />
        {silent && (
          <div className="btn-row">
            <button type="button" className="btn" onClick={onSkip}>
              没有发音，跳过这题（不计分）
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function EmptyState({ hasCards, upcoming, now }) {
  return (
    <div className="review-panel">
      <div className="card review-empty">
        {hasCards && upcoming ? (
          <>
            <h2 className="review-empty__title">都复习完了</h2>
            <p className="review-empty__text">
              下一张卡片大约 <strong>{formatInterval(upcoming, now)}</strong>后到期
              <span className="muted">（{formatClock(upcoming)}）</span>。到时候再回来就好。
            </p>
          </>
        ) : (
          <>
            <h2 className="review-empty__title">还没有要复习的卡片</h2>
            <p className="review-empty__text">先学一点新内容：认字母、上一节拼读课、认几个视觉词，或者学几句语块。学过的东西会自动排进复习。</p>
          </>
        )}
      </div>
      <ul className="entry-list review-links">
        <li>
          <Link to="/" className="entry">
            <span className="entry__index">01</span>
            <span>
              <span className="entry__title">今日任务</span>
              <span className="entry__meta review-links__meta">看看今天还要做什么</span>
            </span>
            <span className="arrow-btn">
              <IconArrow width={16} height={16} />
            </span>
          </Link>
        </li>
        <li>
          <Link to="/phonics" className="entry">
            <span className="entry__index">02</span>
            <span>
              <span className="entry__title">拼读</span>
              <span className="entry__meta review-links__meta">学一节新课，新词会进入复习</span>
            </span>
            <span className="arrow-btn">
              <IconArrow width={16} height={16} />
            </span>
          </Link>
        </li>
      </ul>
    </div>
  )
}

function DoneScreen({ results, skipped, silentSkipped, streakDays, moreDue, onAgain }) {
  const titleRef = useRef(null)
  useEffect(() => focusQuietly(titleRef.current), [])
  const count = results.length
  const right = results.filter((r) => r.correct).length
  const accuracy = count ? Math.round((right / count) * 100) : 0
  return (
    <div className="review-panel">
      <div className="card review-done">
        <div className="eyebrow">本轮结束</div>
        <h2 className="review-done__title" ref={titleRef} tabIndex={-1}>
          {count ? `复习了 ${count} 张卡片` : '这一轮没有复习卡片'}</h2>
        <dl className="review-stats">
          <div className="review-stats__item">
            <dt>复习</dt>
            <dd>{count}</dd>
          </div>
          <div className="review-stats__item">
            <dt>正确率</dt>
            <dd>{count ? `${accuracy}%` : '—'}</dd>
          </div>
          <div className="review-stats__item">
            <dt>连续学习</dt>
            <dd>{streakDays} 天</dd>
          </div>
        </dl>
        {count > 0 && (
          <p className="review-done__text muted">
            {accuracy >= 85
              ? '记得很牢。下次的间隔会拉长。'
              : accuracy >= 60
                ? '大部分记住了。忘掉的那些很快会再出现。'
                : '忘掉不少也正常，正是复习的意义。这些卡片会更快回来。'}
          </p>
        )}
        {skipped > 0 && (
          <p className="review-done__text muted">有 {skipped} 张卡片对应的内容已更新，暂时跳过了。</p>
        )}
        {silentSkipped > 0 && (
          <p className="review-done__text muted">
            有 {silentSkipped} 张听力卡片需要英语发音，这台设备上听不到，先留着，换一台有英语声音的设备再复习。
          </p>
        )}
        <div className="btn-row review-done__actions">
          <Link to="/" className="btn btn--primary">
            回到今日任务
          </Link>
          {moreDue > 0 && count > 0 && (
            <button type="button" className="btn" onClick={onAgain}>
              再来一轮（{moreDue} 张到期）
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
