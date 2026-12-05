import { useEffect, useMemo, useRef, useState } from 'react'
import { phonemesById } from '../../content'
import { isSilent } from '../../lib/audio'
import { useCanSpeak } from '../../lib/capability'
import { graphemePhoneme, playTileSound } from '../../lib/phonics'
import AudioButton from '../AudioButton'
import IpaText from '../IpaText'
import NoVoiceNotice from '../NoVoiceNotice'
import './exercises.css'

/** Small deterministic PRNG so the same word always gets the same tile order. */
function seeded(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

/**
 * Build the tile pool: the word's graphemes plus distractors, shuffled so the answer
 * graphemes never appear in answer order (when the word has more than one segment).
 */
function buildTiles(word, distractors) {
  const segs = word.segments || []
  const tiles = [
    ...segs.map((s, i) => ({ key: `s${i}`, g: s.g, answer: i, phonemeId: s.phonemeId })),
    ...distractors.map((g, i) => ({ key: `d${i}`, g, answer: -1, phonemeId: graphemePhoneme[g.toLowerCase()] })),
  ]
  const rand = seeded(`${word.en}|${distractors.join(',')}`)
  for (let i = tiles.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    ;[tiles[i], tiles[j]] = [tiles[j], tiles[i]]
  }
  const answerText = segs.map((s) => s.g).join('|')
  const visibleAnswerOrder = () =>
    tiles
      .filter((t) => t.answer >= 0)
      .map((t) => t.g)
      .join('|')
  if (segs.length > 1 && visibleAnswerOrder() === answerText) {
    // Swap answer tiles until the visible order differs (skips identical graphemes).
    const pos = tiles.map((t, i) => (t.answer >= 0 ? i : -1)).filter((i) => i >= 0)
    outer: for (let a = 0; a < pos.length; a += 1) {
      for (let b = a + 1; b < pos.length; b += 1) {
        if (tiles[pos[a]].g !== tiles[pos[b]].g) {
          ;[tiles[pos[a]], tiles[pos[b]]] = [tiles[pos[b]], tiles[pos[a]]]
          break outer
        }
      }
    }
  }
  return tiles
}

/**
 * Listen and spell with grapheme tiles (phone-friendly: tap, no typing).
 * Props:
 *  - word: { en, zh, ipa, ipaAlt?, segments: [{g, phonemeId}], audio, say? }
 *  - distractors: extra grapheme tiles
 *  - onResult(correct, attempt): called on every 检查
 *  - showMeaning: show the Chinese meaning before answering
 *  - testMode: for stage tests: no right/wrong and no lock. The slots stay editable, and
 *    onResult(null, attempt | null, confirmed) reports the current spelling on every change
 *    (null while a slot is empty); the 选好了 button reports it with confirmed = true.
 */
export default function SpellTiles({ word, distractors = [], onResult, showMeaning = true, testMode = false }) {
  const segs = useMemo(() => word.segments || [], [word])
  const tiles = useMemo(() => buildTiles(word, distractors), [word, distractors])
  const [slots, setSlots] = useState(() => segs.map(() => null))
  const [result, setResult] = useState(null) // null | { correct, wrongSlots: number[] }
  const silent = isSilent({ audio: word.audio, fallbackText: word.say || word.en }, useCanSpeak())
  const tilesRef = useRef(null)
  const checkRef = useRef(null)
  // Where keyboard focus should go after the next render: 'tile' | 'check' | null.
  // Used tiles become disabled, so without this focus would fall back to <body>.
  const focusNext = useRef(null)

  useEffect(() => {
    const want = focusNext.current
    focusNext.current = null
    if (want === 'check') checkRef.current?.focus()
    else if (want === 'tile') tilesRef.current?.querySelector('.ex-tile:not(:disabled)')?.focus()
  }, [slots])

  const tileByKey = useMemo(() => Object.fromEntries(tiles.map((t) => [t.key, t])), [tiles])
  const used = new Set(slots.filter(Boolean))
  const full = slots.every(Boolean)
  const locked = Boolean(result)

  const spelled = (list) => list.map((k) => tileByKey[k].g).join('')

  /** testMode: tell the test what is spelled now (null until every slot is filled). */
  function report(next) {
    if (testMode) onResult?.(null, next.every(Boolean) ? spelled(next) : null, false)
  }

  function place(tile) {
    if (locked || used.has(tile.key)) return
    const idx = slots.indexOf(null)
    if (idx < 0) return
    const next = [...slots]
    next[idx] = tile.key
    focusNext.current = next.every(Boolean) ? 'check' : 'tile'
    setSlots(next)
    report(next)
    // Say the tile's sound (not its letter name); see playTileSound.
    if (tile.phonemeId) playTileSound(tile.phonemeId)
  }

  function removeAt(i) {
    if (locked || !slots[i]) return
    const next = [...slots]
    next[i] = null
    focusNext.current = 'tile'
    setSlots(next)
    report(next)
  }

  function check() {
    if (!full || locked) return
    if (testMode) {
      onResult?.(null, spelled(slots), true)
      return
    }
    const graphemes = slots.map((k) => tileByKey[k].g)
    const attempt = graphemes.join('')
    const wrongSlots = graphemes.map((g, i) => (g === segs[i].g ? -1 : i)).filter((i) => i >= 0)
    const correct = wrongSlots.length === 0 || attempt.toLowerCase() === word.en.toLowerCase()
    setResult({ correct, wrongSlots: correct ? [] : wrongSlots, graphemes })
    onResult?.(correct, attempt)
  }

  function retry() {
    focusNext.current = 'tile'
    const next = segs.map(() => null)
    setSlots(next)
    setResult(null)
    report(next)
  }

  const firstWrong = result && !result.correct ? result.wrongSlots[0] : null
  const firstWrongPh = firstWrong != null ? phonemesById[segs[firstWrong].phonemeId] : null
  const verdict = !result ? '' : result.correct ? `拼对了：${word.en}` : `不对。正确拼写是 ${word.en}。`

  if (silent && !result) {
    return (
      <div className="ex ex-spell">
        <p className="ex__prompt">听一听，用字母块拼出这个词。</p>
        <NoVoiceNotice what="这道题" />
      </div>
    )
  }

  return (
    <div className="ex ex-spell">
      <p className="ex__prompt">听一听，用字母块拼出这个词。</p>
      <div className="ex__listen">
        <AudioButton audio={word.audio} text={word.say || word.en} slow label="播放" />
        {showMeaning && <span className="ex__hint">{word.zh}</span>}
      </div>

      <div className="ex-spell__slots" aria-label="你的拼写">
        {slots.map((key, i) => {
          const state = result
            ? result.correct || !result.wrongSlots.includes(i)
              ? 'is-right'
              : 'is-wrong'
            : ''
          return (
            <button
              type="button"
              key={i}
              className={`ex-spell__slot ${key ? 'is-filled' : ''} ${state}`}
              onClick={() => removeAt(i)}
              disabled={locked || !key}
              aria-label={key ? `第 ${i + 1} 格：${tileByKey[key].g}，点一下移除` : `第 ${i + 1} 格，空`}
            >
              {key ? tileByKey[key].g : ''}
            </button>
          )
        })}
      </div>

      <div className="ex-spell__tiles" aria-label="字母块" ref={tilesRef}>
        {tiles.map((t) => (
          <button
            type="button"
            key={t.key}
            className="ex-tile"
            onClick={() => place(t)}
            disabled={locked || used.has(t.key) || full}
            aria-label={`字母块 ${t.g}`}
          >
            {t.g}
          </button>
        ))}
      </div>

      {!result && (
        <div className="btn-row ex__actions">
          <button type="button" className="btn btn--primary" onClick={check} disabled={!full} ref={checkRef}>
            {testMode ? '选好了' : '检查'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={retry} disabled={!slots.some(Boolean)}>
            清空
          </button>
        </div>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        {verdict}
      </p>

      {result?.correct && (
        <div className="feedback feedback--ok ex__feedback">
          <strong className="ex__word">{word.en}</strong>
          <span>{word.zh}</span>
          <IpaText ipa={word.ipa} ipaAlt={word.ipaAlt} />
          <div className="ex__feedback-line">拼对了。</div>
        </div>
      )}

      {result && !result.correct && (
        <div className="feedback feedback--bad ex__feedback">
          <div className="ex__feedback-line">
            正确拼写：
            <span className="ex-spell__answer">
              {segs.map((s, i) => (
                <span key={i} className={result.wrongSlots.includes(i) ? 'is-wrong' : ''}>
                  {s.g}
                </span>
              ))}
            </span>
            <span className="ex__hint">{word.zh}</span>
            <IpaText ipa={word.ipa} ipaAlt={word.ipaAlt} />
          </div>
          {firstWrong != null && (
            <p className="ex__feedback-text">
              第 {firstWrong + 1} 格应该是 <strong>{segs[firstWrong].g}</strong>
              {firstWrongPh?.ipa && <span className="ipa">（{firstWrongPh.ipa}）</span>}
              ，你放的是 {result.graphemes[firstWrong]}。再听一遍整词，注意这个音。
            </p>
          )}
          <div className="btn-row ex__actions">
            <AudioButton audio={word.audio} text={word.say || word.en} slow label="再听一遍" />
            <button type="button" className="btn btn--sm" onClick={retry}>
              再试一次
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
