// Weekly minutes as stacked bars: on-site (bottom, --accent) and outside (top, --info), with a dashed
// reference line for the standard week. Static SVG for sighted readers; the same numbers are in a
// visually hidden table, so the chart itself is hidden from screen readers.
import './charts.css'

const W = 340
const H = 196
const LEFT = 34
const RIGHT = W - 4
const TOP = 14
const BOTTOM = 164
const GAP = 2 // surface gap between the two stacked segments
const STEPS = [30, 60, 90, 120, 150, 180, 240, 300, 360, 480, 600, 900, 1200, 1800]

/** "11/3" from 'YYYY-MM-DD'. */
function shortDate(key) {
  const [, m, d] = key.split('-').map(Number)
  return `${m}/${d}`
}

function roundMin(v) {
  return Math.round(v)
}

/** A bar segment with rounded top corners (radius r) and a square bottom. */
function topRounded(x, y, w, h, r) {
  const rr = Math.min(r, h / 2, w / 2)
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`
}

/**
 * @param {{ weeks: { start: string, onsite: number, external: number, total: number, current: boolean }[],
 *           reference?: number }} props   reference: minutes of a standard week (dashed line)
 */
export default function WeeklyBars({ weeks, reference = 270 }) {
  const peak = Math.max(reference, ...weeks.map((w) => w.total))
  const step = STEPS.find((s) => peak / s <= 4) || Math.ceil(peak / 4 / 60) * 60
  const top = Math.ceil(peak / step) * step
  const y = (v) => BOTTOM - ((BOTTOM - TOP) * v) / top
  const slot = (RIGHT - LEFT) / weeks.length
  const barW = Math.min(18, slot * 0.62)
  const gridValues = []
  for (let v = 0; v <= top; v += step) gridValues.push(v)

  return (
    <figure className="chart-figure">
      <svg className="chart chart--weeks" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        {gridValues.map((v) => (
          <g key={v}>
            <line className={v === 0 ? 'chart__axis' : 'chart__grid'} x1={LEFT} x2={RIGHT} y1={y(v)} y2={y(v)} />
            <text className="chart__tick" x={LEFT - 6} y={y(v) + 4} textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        {weeks.map((w, i) => {
          const x = LEFT + slot * i + (slot - barW) / 2
          const hOn = BOTTOM - y(w.onsite)
          const hExt = BOTTOM - y(w.external)
          const extY = y(w.onsite) - (hOn > 0 && hExt > 0 ? GAP : 0) - hExt
          const showLabel = w.current || (weeks.length - 1 - i) % 3 === 0
          return (
            <g key={w.start}>
              {hOn > 0 && (
                <path
                  className="chart__bar chart__bar--onsite"
                  d={hExt > 0 ? `M${x},${BOTTOM}h${barW}v${-hOn}h${-barW}Z` : topRounded(x, BOTTOM - hOn, barW, hOn, 3)}
                />
              )}
              {hExt > 0 && <path className="chart__bar chart__bar--external" d={topRounded(x, extY, barW, hExt, 3)} />}
              {showLabel && (
                <text
                  className={w.current ? 'chart__tick chart__tick--strong' : 'chart__tick'}
                  x={x + barW / 2}
                  y={BOTTOM + 16}
                  textAnchor={i === weeks.length - 1 ? 'end' : 'middle'}
                  dx={i === weeks.length - 1 ? barW / 2 + 2 : 0}
                >
                  {w.current ? '本周' : shortDate(w.start)}
                </text>
              )}
            </g>
          )
        })}
        <line className="chart__refline" x1={LEFT} x2={RIGHT} y1={y(reference)} y2={y(reference)} />
        <text className="chart__tick chart__tick--halo" x={LEFT + 4} y={y(reference) - 5}>
          {`标准节奏 ${reference}`}
        </text>
      </svg>
      <table className="sr-only">
        <caption>最近 {weeks.length} 周每周学习分钟数（站内和站外）</caption>
        <thead>
          <tr>
            <th scope="col">周（从周一起）</th>
            <th scope="col">站内</th>
            <th scope="col">站外</th>
            <th scope="col">合计</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.start}>
              <th scope="row">{w.current ? `本周（${shortDate(w.start)} 起）` : `${shortDate(w.start)} 起`}</th>
              <td>{roundMin(w.onsite)} 分钟</td>
              <td>{roundMin(w.external)} 分钟</td>
              <td>{roundMin(w.total)} 分钟</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
