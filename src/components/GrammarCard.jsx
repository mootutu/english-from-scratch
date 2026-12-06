import { useState } from 'react'
import AudioButton from './AudioButton'
import Choice from './exercises/Choice'
import './GrammarCard.css'

/**
 * Micro grammar card (docs/ROADMAP.md, GrammarCard): Chinese explanation, table, examples,
 * the typical Chinese-speaker pitfall and 2 quick exercises.
 * Props:
 *  - card: grammar JSON (content/grammar/g_*.json)
 *  - compact: tighter layout without the quick exercises (for previews / reference lists)
 *  - headingLevel: level of the card title (default 2); sub-headings use the next level
 */
export default function GrammarCard({ card, compact = false, headingLevel = 2 }) {
  const [quickDone, setQuickDone] = useState({})
  if (!card) return null
  const H = `h${Math.min(6, Math.max(1, headingLevel))}`
  const Sub = `h${Math.min(6, Math.max(1, headingLevel) + 1)}`
  const quick = compact ? [] : (card.quick || []).filter((q) => q.type === 'choice' || !q.type)
  const examples = card.examples || []
  const doneCount = Object.keys(quickDone).length
  const rightCount = Object.values(quickDone).filter(Boolean).length

  return (
    <article className={`grammar-card ${compact ? 'grammar-card--compact' : ''}`}>
      <header className="grammar-card__head">
        <H className="grammar-card__title">{card.titleZh}</H>
        {card.titleEn && (
          <p className="grammar-card__title-en" lang="en">
            {card.titleEn}
          </p>
        )}
      </header>

      {(card.explainZh || []).length > 0 && (
        <ol className="grammar-card__explain">
          {card.explainZh.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
      )}

      {card.table?.rows?.length > 0 && (
        <div className="grammar-card__table-wrap" tabIndex={0} role="region" aria-label="语法表">
          <table className="grammar-card__table">
            {card.table.head?.length > 0 && (
              <thead>
                <tr>
                  {card.table.head.map((h, i) => (
                    <th key={i} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {card.table.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c} lang={/[一-鿿]/.test(cell) ? undefined : 'en'}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {examples.length > 0 && (
        <section className="grammar-card__section">
          <Sub className="grammar-card__sub">例句</Sub>
          <ul className="grammar-card__examples">
            {examples.map((ex, i) => (
              <li key={i} className="grammar-card__example">
                <AudioButton audio={ex.audio} text={ex.say || ex.en} ariaLabel={`播放 ${ex.en}`} />
                <span className="grammar-card__example-text">
                  <span className="grammar-card__en" lang="en">
                    {ex.en}
                  </span>
                  {ex.zh && <span className="grammar-card__zh">{ex.zh}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {card.pitfallZh && (
        <div className="notice notice--warn grammar-card__pitfall">
          <p>
            <strong>中文母语者常错：</strong>
            {card.pitfallZh}
          </p>
        </div>
      )}

      {quick.length > 0 && (
        <section className="grammar-card__section grammar-card__quick">
          <div className="grammar-card__quick-head">
            <Sub className="grammar-card__sub">小练习</Sub>
            {doneCount > 0 && (
              <span className="mono muted">
                {rightCount} / {quick.length}
              </span>
            )}
          </div>
          {quick.map((q, i) => (
            <div key={i} className="grammar-card__quick-item">
              <Choice
                prompt={q.prompt}
                promptAudio={q.promptAudio}
                options={q.options || []}
                answer={q.answer}
                explainZh={q.explainZh}
                onResult={(correct) => setQuickDone((d) => (i in d ? d : { ...d, [i]: Boolean(correct) }))}
              />
            </div>
          ))}
        </section>
      )}
    </article>
  )
}
