// Words learnt against the route's cumulative reference lines (S0 ≈ 120 … S5 ≈ 3000 = B1), as one
// horizontal bar with a tick per stage. Static SVG; title/desc carry the numbers for screen readers.
import { useId } from 'react'
import './charts.css'

const W = 340
const X0 = 8
const X1 = W - 8
const BAR_Y = 30
const BAR_H = 16
/** Rough width of a label in viewBox units (11px mono-ish digits and Latin letters). */
const labelWidth = (text) => text.length * 6.6
const labelOf = (r) => `S${r.stage}${r.cefr ? ` · ${r.cefr}` : ''}`

/**
 * @param {{ words: number, refs: {stage:number, words:number, cefr:string|null}[], scaleMax: number,
 *           currentStage: number }} props
 */
export default function WordsBar({ words, refs, scaleMax, currentStage }) {
  const id = useId()
  const max = scaleMax > 0 ? scaleMax : 1
  const x = (v) => X0 + ((X1 - X0) * Math.min(v, max)) / max
  const fill = Math.max(0, x(words) - X0)

  // Labels: the current stage's and the last tick's always show; another shows only when it keeps
  // clear of every label already shown (ticks crowd near 0 for later stages).
  const ticks = refs.map((r, i) => ({
    ...r,
    x: x(r.words),
    label: labelOf(r),
    show: r.stage === currentStage || i === refs.length - 1,
  }))
  const clear = (a, b) => Math.abs(a.x - b.x) >= (labelWidth(a.label) + labelWidth(b.label)) / 2 + 6
  for (const t of ticks) {
    if (!t.show) t.show = ticks.every((o) => o === t || !o.show || clear(o, t))
  }
  const anchor = (tx) => (tx > X1 - 24 ? 'end' : tx < X0 + 24 ? 'start' : 'middle')

  const desc = `你练过 ${words} 个单词。参考线：${refs
    .map((r) => `S${r.stage} 学完约 ${r.words} 词${r.cefr ? `（${r.cefr}）` : ''}`)
    .join('，')}。`

  return (
    <svg
      className="chart chart--words"
      viewBox={`0 0 ${W} 84`}
      role="img"
      aria-labelledby={`${id}-t ${id}-d`}
    >
      <title id={`${id}-t`}>已学单词和参考线</title>
      <desc id={`${id}-d`}>{desc}</desc>
      <rect className="chart__track" x={X0} y={BAR_Y} width={X1 - X0} height={BAR_H} rx="4" />
      {fill > 0 && <rect className="chart__fill" x={X0} y={BAR_Y} width={Math.max(fill, 4)} height={BAR_H} rx="4" />}
      {ticks.map((t) => {
        const current = t.stage === currentStage
        return (
          <g key={t.stage} className={current ? 'chart__ref chart__ref--current' : 'chart__ref'}>
            <line x1={t.x} x2={t.x} y1={BAR_Y - 6} y2={BAR_Y + BAR_H + 6} />
            {t.show && (
              <>
                <text x={t.x} y={BAR_Y - 11} textAnchor={anchor(t.x)} className="chart__label">
                  {t.label}
                </text>
                <text x={t.x} y={BAR_Y + BAR_H + 20} textAnchor={anchor(t.x)} className="chart__num">
                  {t.words}
                </text>
              </>
            )}
          </g>
        )
      })}
    </svg>
  )
}
