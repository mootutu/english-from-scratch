import { useEffect, useMemo, useRef, useState } from 'react'
import { langOf, seededShuffle } from '../../lib/compare'
import { focusQuietly } from '../../lib/motion'
import './exercises.css'

/**
 * Tap one item on the left, then its partner on the right (or the other way round).
 * Props:
 *  - promptZh: instruction
 *  - pairs: [{ left, right }] (3–5)
 *  - onResult(correct, wrongCount): once, when every pair is matched; correct = no wrong tries
 */
export default function Matching({ promptZh, pairs = [], onResult }) {
  const rights = useMemo(() => {
    const idx = pairs.map((_, i) => i)
    let order = seededShuffle(idx, pairs.map((p) => p.left).join('|'))
    // Never show the right column in the same order as the left one.
    if (order.length > 1 && order.every((v, i) => v === i)) order = [...order.slice(1), order[0]]
    return order
  }, [pairs])
  const [matched, setMatched] = useState(() => new Set())
  const [sel, setSel] = useState(null) // { side: 'L'|'R', i }
  const [wrong, setWrong] = useState(0)
  const [flash, setFlash] = useState(null) // { L, R } just tried and wrong
  const [msg, setMsg] = useState('')
  const rootRef = useRef(null)
  const doneRef = useRef(null)
  const reported = useRef(false)
  const done = pairs.length > 0 && matched.size === pairs.length
  const summary = wrong === 0 ? '全部配对，一次都没配错。' : `全部配好了。中间配错了 ${wrong} 次，回头再看看这几对。`

  useEffect(() => {
    if (!done || reported.current) return
    reported.current = true
    onResult?.(wrong === 0, wrong)
    focusQuietly(doneRef.current)
  }, [done, wrong, onResult])

  function tap(side, i) {
    if (done || matched.has(i)) return
    setFlash(null)
    if (!sel || sel.side === side) {
      setSel({ side, i })
      setMsg('')
      return
    }
    const L = side === 'L' ? i : sel.i
    const R = side === 'R' ? i : sel.i
    setSel(null)
    if (L === R) {
      const next = new Set(matched)
      next.add(L)
      setMatched(next)
      setMsg(`配对成功：${pairs[L].left} — ${pairs[L].right}`)
      if (next.size < pairs.length) {
        // Keep focus on the next free item on the same column as the last tap.
        requestAnimationFrame(() => {
          const free = rootRef.current?.querySelector(`.ex-match__col--${side === 'L' ? 'left' : 'right'} .ex-match__item:not(:disabled)`)
          focusQuietly(free)
        })
      }
    } else {
      setWrong((w) => w + 1)
      setFlash({ L, R })
      setMsg(`${pairs[L].left} 和 ${pairs[R].right} 不是一对，再找找。`)
    }
  }

  function itemState(side, i) {
    if (matched.has(i)) return 'is-right'
    if (flash && flash[side] === i) return 'is-wrong'
    if (sel && sel.side === side && sel.i === i) return 'is-selected'
    return ''
  }

  return (
    <div className="ex ex-match" ref={rootRef}>
      <p className="ex__prompt">{promptZh || '把左右两边配成对。'}</p>
      <div className="ex-match__grid">
        <div className="ex-match__col ex-match__col--left" role="group" aria-label="左边">
          {pairs.map((p, i) => (
            <button
              type="button"
              key={i}
              lang={langOf(p.left)}
              className={`ex-match__item ${itemState('L', i)}`}
              onClick={() => tap('L', i)}
              disabled={matched.has(i)}
              aria-pressed={sel?.side === 'L' && sel.i === i}
            >
              {p.left}
            </button>
          ))}
        </div>
        <div className="ex-match__col ex-match__col--right" role="group" aria-label="右边">
          {rights.map((i) => (
            <button
              type="button"
              key={i}
              lang={langOf(pairs[i].right)}
              className={`ex-match__item ${itemState('R', i)}`}
              onClick={() => tap('R', i)}
              disabled={matched.has(i)}
              aria-pressed={sel?.side === 'R' && sel.i === i}
            >
              {pairs[i].right}
            </button>
          ))}
        </div>
      </div>

      <p className={done ? "sr-only" : "ex-match__status"} role="status" aria-live="polite">
        {done ? summary : msg}
      </p>

      {done && (
        <div
          ref={doneRef}
          tabIndex={-1}
          className={`feedback ${wrong === 0 ? 'feedback--ok' : 'feedback--bad'} ex__feedback`}
        >
          <p className="ex__feedback-text">
            {summary}
          </p>
        </div>
      )}
    </div>
  )
}
