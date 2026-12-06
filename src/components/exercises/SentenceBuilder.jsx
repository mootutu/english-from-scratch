import { useEffect, useMemo, useRef, useState } from 'react'
import { diffErrors, diffSummaryZh, seededShuffle, wordDiff } from '../../lib/compare'
import { focusQuietly } from '../../lib/motion'
import AudioButton from '../AudioButton'
import DiffView from './DiffView'
import './exercises.css'

/** Shuffle the tiles so the answer words never show up in answer order (when there is more than one). */
function buildTiles(words, extra) {
  const tiles = [
    ...words.map((w, i) => ({ key: `w${i}`, text: w, answer: i })),
    ...extra.map((w, i) => ({ key: `x${i}`, text: w, answer: -1 })),
  ]
  const out = seededShuffle(tiles, `${words.join(' ')}|${extra.join(' ')}`)
  const order = () =>
    out
      .filter((t) => t.answer >= 0)
      .map((t) => t.text)
      .join(' ')
  if (words.length > 1 && order() === words.join(' ')) {
    const pos = out.map((t, i) => (t.answer >= 0 ? i : -1)).filter((i) => i >= 0)
    outer: for (let a = 0; a < pos.length; a += 1) {
      for (let b = a + 1; b < pos.length; b += 1) {
        if (out[pos[a]].text !== out[pos[b]].text) {
          ;[out[pos[a]], out[pos[b]]] = [out[pos[b]], out[pos[a]]]
          break outer
        }
      }
    }
  }
  return out
}

/**
 * Put word tiles in order to translate a Chinese sentence (tap to add, tap again to remove).
 * Props:
 *  - zh: the Chinese sentence
 *  - words: the English words in the right order (punctuation on the last tile)
 *  - extra?: distractor tiles
 *  - alternatives?: other accepted full sentences
 *  - explainZh?: shown after checking
 *  - onResult(correct, sentence): once, on the first check
 */
export default function SentenceBuilder({ zh, words = [], extra = [], alternatives = [], explainZh, onResult }) {
  const tiles = useMemo(() => buildTiles(words, extra), [words, extra])
  const byKey = useMemo(() => Object.fromEntries(tiles.map((t) => [t.key, t])), [tiles])
  const [placed, setPlaced] = useState([])
  const [result, setResult] = useState(null) // { correct, sentence, diff }
  const poolRef = useRef(null)
  const lineRef = useRef(null)
  const checkRef = useRef(null)
  const feedbackRef = useRef(null)
  const focusNext = useRef(null)
  const answer = words.join(' ')

  useEffect(() => {
    const want = focusNext.current
    focusNext.current = null
    if (want === 'pool') {
      const free = poolRef.current?.querySelector('.ex-build__tile:not(:disabled)')
      focusQuietly(free || checkRef.current)
    } else if (want === 'line') {
      focusQuietly(lineRef.current?.querySelector('.ex-build__tile:last-child') || poolRef.current?.querySelector('.ex-build__tile:not(:disabled)'))
    }
  }, [placed])

  useEffect(() => {
    if (result) focusQuietly(feedbackRef.current)
  }, [result])

  const used = new Set(placed)
  const locked = Boolean(result)

  function add(key) {
    if (locked || used.has(key)) return
    focusNext.current = 'pool'
    setPlaced((p) => [...p, key])
  }

  function removeAt(i) {
    if (locked) return
    focusNext.current = 'line'
    setPlaced((p) => p.filter((_, j) => j !== i))
  }

  function check() {
    if (locked || !placed.length) return
    const sentence = placed.map((k) => byKey[k].text).join(' ')
    const candidates = [answer, ...alternatives]
    const diffs = candidates.map((c) => ({ c, d: wordDiff(sentence, c) }))
    const hit = diffs.find((x) => x.d.correct)
    const best = hit || diffs.reduce((a, b) => (diffErrors(b.d) < diffErrors(a.d) ? b : a))
    const correct = Boolean(hit)
    // Same words, wrong order: a word diff ("missing new … extra new") would only confuse.
    const bag = (text) => wordDiff(text, '').tokens.map((t) => t.word.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '')).sort().join(' ')
    const orderOnly = !correct && bag(sentence) === bag(best.c)
    setResult({ correct, sentence, diff: best.d, target: best.c, orderOnly })
    onResult?.(correct, sentence)
  }

  const verdict = !result ? '' : result.correct ? `排对了：${result.sentence}` : `还不对。参考答案：${result.target}`

  return (
    <div className="ex ex-build">
      <p className="ex__prompt">用下面的词拼出这句话。</p>
      <p className="ex-build__zh">{zh}</p>

      <div className="ex-build__line" ref={lineRef} aria-label="你的句子" role="group">
        {placed.length === 0 && <span className="ex-build__placeholder">点下面的词，按顺序放到这里</span>}
        {placed.map((k, i) => (
          <button
            type="button"
            key={k}
            lang="en"
            className="ex-build__tile is-placed"
            onClick={() => removeAt(i)}
            disabled={locked}
            aria-label={`${byKey[k].text}，点一下移除`}
          >
            {byKey[k].text}
          </button>
        ))}
      </div>

      {!locked && (
        <div className="ex-build__pool" ref={poolRef} role="group" aria-label="可用的词">
          {tiles.map((t) => (
            <button
              type="button"
              key={t.key}
              lang="en"
              className="ex-build__tile"
              onClick={() => add(t.key)}
              disabled={used.has(t.key)}
            >
              {t.text}
            </button>
          ))}
        </div>
      )}

      {!locked && (
        <div className="btn-row ex__actions">
          <button type="button" className="btn btn--primary" onClick={check} disabled={!placed.length} ref={checkRef}>
            检查
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              focusNext.current = 'pool'
              setPlaced([])
            }}
            disabled={!placed.length}
          >
            清空
          </button>
        </div>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        {verdict}
      </p>

      {result && (
        <div
          ref={feedbackRef}
          tabIndex={-1}
          className={`feedback ${result.correct ? 'feedback--ok' : 'feedback--bad'} ex__feedback`}
        >
          {result.correct ? (
            <p className="ex__feedback-text">排对了。</p>
          ) : (
            <>
              {result.orderOnly ? (
                <p className="ex__feedback-text">词都选对了，顺序还不对。看看正确的顺序：</p>
              ) : (
                <>
                  <p className="ex__feedback-text">{diffSummaryZh(result.diff) || '顺序还不对'}。对照一下：</p>
                  <DiffView diff={result.diff} />
                </>
              )}
            </>
          )}
          <div className="ex__listen">
            <AudioButton text={result.correct ? result.sentence : result.target} slow ariaLabel="播放这句话" />
            <span className="ex-build__answer" lang="en">
              {result.correct ? result.sentence : result.target}
            </span>
          </div>
          {explainZh && <p className="ex__feedback-text">{explainZh}</p>}
        </div>
      )}
    </div>
  )
}
