// Six-axis skill radar (词汇 语法 听力 阅读 写作 口语), static SVG. An axis without data keeps a dashed
// spoke and the label 还没有数据 instead of being drawn as 0. The shape is filled only when every axis
// has a value; otherwise each value is a spoke + dot, joined only between neighbours that both have
// data, so a missing axis never pulls the outline to the centre.
import { useId } from 'react'
import './charts.css'

const W = 340
const H = 300
const CX = W / 2
const CY = 150
const R = 92
const LABEL_R = R + 20
const RINGS = [0.25, 0.5, 0.75, 1]

const pct = (v) => `${Math.round(v * 100)}%`

function point(i, n, r) {
  const a = -Math.PI / 2 + (2 * Math.PI * i) / n
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)]
}

const fmt = ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`

/** @param {{ axes: { id: string, zh: string, value: number|null }[] }} props */
export default function SkillRadar({ axes }) {
  const id = useId()
  const n = axes.length
  const pts = axes.map((a, i) => (a.value == null ? null : point(i, n, R * Math.max(0, Math.min(1, a.value)))))
  const complete = pts.every(Boolean)
  const withData = axes.filter((a) => a.value != null)
  const desc = withData.length
    ? `${axes.map((a) => `${a.zh} ${a.value == null ? '还没有数据' : pct(a.value)}`).join('，')}。`
    : '六项都还没有数据。做完一次关卡或单元小测以后，这里会画出你的得分。'

  return (
    <svg className="chart chart--radar" viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${id}-t ${id}-d`}>
      <title id={`${id}-t`}>技能雷达图</title>
      <desc id={`${id}-d`}>{desc}</desc>
      {RINGS.map((r) => (
        <polygon
          key={r}
          className={r === 1 ? 'chart__ring chart__ring--outer' : 'chart__ring'}
          points={axes.map((_, i) => fmt(point(i, n, R * r))).join(' ')}
        />
      ))}
      {axes.map((a, i) => {
        const [x, y] = point(i, n, R)
        return (
          <line
            key={a.id}
            className={a.value == null ? 'chart__spoke chart__spoke--empty' : 'chart__spoke'}
            x1={CX}
            y1={CY}
            x2={x}
            y2={y}
          />
        )
      })}
      {complete ? (
        <polygon className="chart__area" points={pts.map(fmt).join(' ')} />
      ) : (
        <>
          {pts.map((p, i) => {
            const next = pts[(i + 1) % n]
            return p && next && n > 2 ? (
              <line key={`e${i}`} className="chart__edge" x1={p[0]} y1={p[1]} x2={next[0]} y2={next[1]} />
            ) : null
          })}
          {pts.map((p, i) =>
            p ? <line key={`s${i}`} className="chart__value-spoke" x1={CX} y1={CY} x2={p[0]} y2={p[1]} /> : null,
          )}
        </>
      )}
      {pts.map((p, i) => (p ? <circle key={`d${i}`} className="chart__dot" cx={p[0]} cy={p[1]} r="4.5" /> : null))}
      {axes.map((a, i) => {
        const [x, y] = point(i, n, LABEL_R)
        const dx = x - CX
        const anchor = Math.abs(dx) < 1 ? 'middle' : dx > 0 ? 'start' : 'end'
        // Top label sits above its point, bottom label below, side labels centred on it.
        const top = y < CY - R
        const bottom = y > CY + R
        const y1 = top ? y - 16 : bottom ? y + 10 : y - 4
        return (
          <g key={`l${a.id}`} className="chart__axis-label">
            <text x={x} y={y1} textAnchor={anchor} className="chart__label chart__label--strong">
              {a.zh}
            </text>
            <text
              x={x}
              y={y1 + 15}
              textAnchor={anchor}
              className={a.value == null ? 'chart__label chart__label--empty' : 'chart__num'}
            >
              {a.value == null ? '还没有数据' : pct(a.value)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
