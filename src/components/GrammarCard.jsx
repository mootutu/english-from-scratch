import { useId, useState } from 'react'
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

      {card.timeline?.marks?.length > 0 && <GrammarTimeline timeline={card.timeline} Sub={Sub} />}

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

/* ---------- Timeline (content/README.md, "Grammar card timeline") ---------- */

const KIND_ZH = {
  habit: '一排反复出现的点',
  now: '括号框住「现在」',
  past: '「现在」左边的一个点',
  future: '「现在」右边的一个点',
}
const W = 320
const AXIS_Y = 58
const AXIS_L = 14
const AXIS_R = 304

/** Place each mark on the line: x for the mark and for its number badge. */
function layoutTimeline(marks) {
  const hasFuture = marks.some((m) => m.kind === 'future')
  const nowX = hasFuture ? 178 : 210
  let past = 0
  let future = 0
  let habit = 0
  return {
    nowX,
    items: marks.map((m, i) => {
      const n = i + 1
      if (m.kind === 'past') {
        const x = Math.max(36, nowX - 72 - past * 56)
        past += 1
        return { ...m, n, x, badgeX: x, badgeY: AXIS_Y - 26 }
      }
      if (m.kind === 'future') {
        const x = Math.min(AXIS_R - 18, nowX + 64 + future * 40)
        future += 1
        return { ...m, n, x, badgeX: x, badgeY: AXIS_Y - 26 }
      }
      if (m.kind === 'habit') {
        const row = habit
        habit += 1
        return { ...m, n, x: AXIS_L + 18, badgeX: AXIS_L + 14 + row * 22, badgeY: AXIS_Y - 26 }
      }
      // now (and unknown kinds): around the now point
      return { ...m, kind: m.kind === 'now' ? 'now' : 'other', n, x: nowX, badgeX: nowX, badgeY: AXIS_Y - 30 }
    }),
  }
}

/**
 * Static timeline: the line runs from the past (left) to the future (right) with 「现在」 marked;
 * habit = repeated dots along the line, now = a bracket around the now point, past / future = a
 * point left / right of now. Each mark has a number badge that matches the legend below it.
 */
function GrammarTimeline({ timeline, Sub }) {
  const titleId = useId()
  const descId = useId()
  const nowLabel = timeline.now || '现在'
  const { nowX, items } = layoutTimeline(timeline.marks || [])
  const habitDots = []
  for (let x = AXIS_L + 18; x <= AXIS_R - 22; x += 30) if (Math.abs(x - nowX) > 10) habitDots.push(x)
  const desc = [
    `一条从左到右的时间线，左边是过去，右边是将来，中间标着「${nowLabel}」。`,
    ...items.map((m) => `标记 ${m.n} 是${KIND_ZH[m.kind] || '一个记号'}。`),
    '每个标记的例句在下面的列表里。',
  ].join('')

  return (
    <figure className="grammar-timeline">
      <Sub className="grammar-card__sub">时间轴</Sub>
      <svg
        className="grammar-timeline__svg"
        viewBox={`0 0 ${W} 96`}
        role="img"
        aria-labelledby={`${titleId} ${descId}`}
        focusable="false"
      >
        <title id={titleId}>时间轴示意图</title>
        <desc id={descId}>{desc}</desc>

        {/* habit dots sit under everything else */}
        {items.some((m) => m.kind === 'habit') &&
          habitDots.map((x) => <circle key={x} className="gt-habit" cx={x} cy={AXIS_Y} r={4.5} />)}

        <line className="gt-axis" x1={AXIS_L} y1={AXIS_Y} x2={AXIS_R} y2={AXIS_Y} />
        <path className="gt-arrow" d={`M${AXIS_R - 8} ${AXIS_Y - 5} L${AXIS_R} ${AXIS_Y} L${AXIS_R - 8} ${AXIS_Y + 5}`} />

        <line className="gt-now-tick" x1={nowX} y1={AXIS_Y - 12} x2={nowX} y2={AXIS_Y + 12} />
        <circle className="gt-now-point" cx={nowX} cy={AXIS_Y} r={4} />

        {items
          .filter((m) => m.kind === 'now')
          .map((m) => (
            <g key={m.n} className="gt-now">
              <path d={`M${nowX - 20} ${AXIS_Y - 16} h-7 v32 h7`} />
              <path d={`M${nowX + 20} ${AXIS_Y - 16} h7 v32 h-7`} />
            </g>
          ))}
        {items
          .filter((m) => m.kind === 'past')
          .map((m) => (
            <circle key={m.n} className="gt-past" cx={m.x} cy={AXIS_Y} r={6.5} />
          ))}
        {items
          .filter((m) => m.kind === 'future')
          .map((m) => (
            <circle key={m.n} className="gt-future" cx={m.x} cy={AXIS_Y} r={6} />
          ))}

        {items.map((m) => (
          <g key={`b${m.n}`} className={`gt-badge gt-badge--${m.kind}`}>
            <circle cx={m.badgeX} cy={m.badgeY} r={9} />
            <text x={m.badgeX} y={m.badgeY} dy="0.35em" textAnchor="middle">
              {m.n}
            </text>
          </g>
        ))}

        <text className="gt-label" x={AXIS_L} y={AXIS_Y + 30} textAnchor="start">
          过去
        </text>
        <text className="gt-label gt-label--now" x={nowX} y={AXIS_Y + 30} textAnchor="middle">
          {nowLabel}
        </text>
        <text className="gt-label" x={AXIS_R} y={AXIS_Y + 30} textAnchor="end">
          将来
        </text>
      </svg>

      <ol className="grammar-timeline__legend" aria-label="时间轴上的标记">
        {items.map((m) => (
          <li key={m.n} className={`grammar-timeline__item grammar-timeline__item--${m.kind}`}>
            <span className="grammar-timeline__num mono" aria-hidden="true">
              {m.n}
            </span>
            <span className="grammar-timeline__text">
              <span className="sr-only">标记 {m.n}：</span>
              <span className="grammar-timeline__en" lang="en">
                {m.label}
              </span>
              {m.zh && <span className="grammar-timeline__zh">{m.zh}</span>}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  )
}
