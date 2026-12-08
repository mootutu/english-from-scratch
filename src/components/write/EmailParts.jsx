// Level 2 email (semi-open): one box per part (labelZh, hintZh, a 句库 whose phrases go into the box
// at the cursor). Level 3 (free): the parts as a reminder list, each 句库 collapsed.
import { useId, useRef } from 'react'
import { isOwnLinePhrase } from '../../lib/writingCheck'
import PhraseChips from './PhraseChips'
import { insertPhrase, selectLater } from './insertPhrase'

/**
 * @param {{ parts: object[], values: string[], onChange: (i: number, v: string) => void, to?: string }} props
 */
export function PartsEditor({ parts, values, onChange, to }) {
  const ids = useId()
  const refs = useRef([])

  function pick(i, phrase) {
    const { next, from, to: end } = insertPhrase(refs.current[i], values[i] || '', phrase)
    onChange(i, next)
    selectLater(() => refs.current[i], from, end)
  }

  // The first box starts with the greeting: the 句库's own greeting when it has one ("Dear Sir or
  // Madam,"), else "Hi Anna,". Other boxes show their first 句库 phrase.
  const placeholder = (part, i) => {
    const first = part.bank?.[0]
    if (i === 0 && to && !(first && isOwnLinePhrase(first))) return `Hi ${to},`
    return first ? first.replace(/_{2,}/g, '…') : ''
  }

  return (
    <ol className="write-steps email-parts">
      {parts.map((part, i) => (
        <li key={i} className="write-step email-part">
          <div className="write-step__head">
            <span className="write-step__no mono" aria-hidden="true">
              {i + 1}
            </span>
            <label className="write-step__label" htmlFor={`${ids}-p${i}`} id={`${ids}-l${i}`}>
              {part.labelZh}
            </label>
          </div>
          {part.hintZh && (
            <p className="write-step__hint" id={`${ids}-h${i}`}>
              {part.hintZh}
            </p>
          )}
          <textarea
            id={`${ids}-p${i}`}
            ref={(el) => {
              refs.current[i] = el
            }}
            className="write-area email-part__area"
            lang="en"
            rows={3}
            value={values[i] || ''}
            onChange={(e) => onChange(i, e.target.value)}
            aria-describedby={part.hintZh ? `${ids}-h${i}` : undefined}
            placeholder={placeholder(part, i)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          {(part.bank || []).length > 0 && (
            <>
              <p className="email-part__bank-title" id={`${ids}-k${i}`}>
                句库：点一句放进框里
              </p>
              <PhraseChips phrases={part.bank} onPick={(p) => pick(i, p)} labelledBy={`${ids}-k${i}`} />
            </>
          )}
        </li>
      ))}
    </ol>
  )
}

/**
 * @param {{ parts: object[], onPick?: (phrase: string) => void }} props onPick: put a phrase in the box
 */
export function PartsReminder({ parts, onPick }) {
  const ids = useId()
  if (!parts?.length) return null
  return (
    <ol className="email-reminder">
      {parts.map((part, i) => (
        <li key={i} className="email-reminder__item">
          <div className="email-reminder__head">
            <span className="write-step__no mono" aria-hidden="true">
              {i + 1}
            </span>
            <strong>{part.labelZh}</strong>
          </div>
          {part.hintZh && <p className="write-step__hint">{part.hintZh}</p>}
          {(part.bank || []).length > 0 && (
            <details className="email-reminder__bank">
              <summary id={`${ids}-s${i}`}>句库（{part.bank.length} 句）</summary>
              {onPick ? (
                <PhraseChips phrases={part.bank} onPick={onPick} labelledBy={`${ids}-s${i}`} />
              ) : (
                <ul className="email-reminder__list" lang="en">
                  {part.bank.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
            </details>
          )}
        </li>
      ))}
    </ol>
  )
}
