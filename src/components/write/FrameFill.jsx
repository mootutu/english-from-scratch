// Level 1 email (fill in): the frame as text, with an inline input at each ___. Each input is
// labelled 第 N 空 (a lang="zh-CN" label inside the English frame) and described by its Chinese hint (blanksZh[i]); the hint of the blank being filled
// also shows under its line. Enter moves to the next blank.
import { useId, useRef, useState } from 'react'
import { frameSegments } from '../../lib/writingCheck'

/** The frame's segments grouped into lines: [[{ text }, { blank: 0 }, …], …]. */
function frameLines(frame) {
  const lines = [[]]
  for (const seg of frameSegments(frame)) {
    if (seg.text === undefined) {
      lines[lines.length - 1].push(seg)
      continue
    }
    seg.text.split('\n').forEach((piece, k) => {
      if (k > 0) lines.push([])
      if (piece) lines[lines.length - 1].push({ text: piece })
    })
  }
  return lines
}

const inputSize = (v) => Math.min(40, Math.max(8, String(v || '').length + 2))

/**
 * @param {{ frame: string, values: string[], hints?: string[], onChange: (i: number, v: string) => void,
 *   inputRef?: (i: number, el: HTMLInputElement|null) => void }} props
 */
export default function FrameFill({ frame, values, hints = [], onChange, inputRef }) {
  const ids = useId()
  const [active, setActive] = useState(null)
  const refs = useRef([])
  const lines = frameLines(frame)
  const count = values.length

  function setRef(i, el) {
    refs.current[i] = el
    inputRef?.(i, el)
  }

  function onKeyDown(e, i) {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const next = refs.current[i + 1]
    if (next) next.focus()
  }

  return (
    <div className="email-frame">
      <div className="email-frame__text" lang="en">
        {lines.map((segs, li) => {
          const hasActive = active !== null && segs.some((s) => s.blank === active)
          return (
            <div key={li} className={`email-frame__line ${segs.length ? '' : 'is-empty'}`}>
              {segs.map((s, k) =>
                s.text !== undefined ? (
                  <span key={k}>{s.text}</span>
                ) : (
                  <span key={k} className={`email-blank ${values[s.blank]?.trim() ? 'is-filled' : ''}`}>
                    <span className="email-blank__no mono" aria-hidden="true">
                      {s.blank + 1}
                    </span>
                    {/* The label is Chinese inside an English block: its own lang, so screen readers
                        read it with a Chinese voice. */}
                    <span id={`${ids}-l${s.blank}`} className="sr-only" lang="zh-CN">
                      第 {s.blank + 1} 空（共 {count} 空）
                    </span>
                    <input
                      ref={(el) => setRef(s.blank, el)}
                      id={`${ids}-b${s.blank}`}
                      className="email-blank__input"
                      type="text"
                      value={values[s.blank] || ''}
                      size={inputSize(values[s.blank])}
                      onChange={(e) => onChange(s.blank, e.target.value)}
                      onFocus={() => setActive(s.blank)}
                      onKeyDown={(e) => onKeyDown(e, s.blank)}
                      aria-labelledby={`${ids}-l${s.blank}`}
                      aria-describedby={hints[s.blank] ? `${ids}-h${s.blank}` : undefined}
                      enterKeyHint={s.blank < count - 1 ? 'next' : 'done'}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                    />
                  </span>
                ),
              )}
              {hasActive && hints[active] && (
                <span className="email-frame__hint" lang="zh-CN" aria-hidden="true">
                  <span className="mono">{active + 1}</span> {hints[active]}
                </span>
              )}
            </div>
          )
        })}
      </div>
      {hints.some(Boolean) && (
        <>
          <h3 className="email-frame__hints-title" id={`${ids}-hints`}>
            每个空的提示
          </h3>
          <ol className="email-hints" aria-labelledby={`${ids}-hints`}>
            {Array.from({ length: count }, (_, i) => (
              <li key={i} id={`${ids}-h${i}`} className={active === i ? 'is-active' : ''}>
                <span className="email-hints__no mono" aria-hidden="true">
                  {i + 1}
                </span>
                <span>{hints[i] || '自己想一想'}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}
