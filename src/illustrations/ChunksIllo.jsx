// Chunks: two overlapping speech bubbles and a coffee cup.
const label = { fontFamily: 'var(--font-serif)', fill: 'var(--illo-ink)' }

export default function ChunksIllo() {
  return (
    <svg className="illo" viewBox="0 0 300 240" aria-hidden="true">
      <path
        className="blob f-olive"
        d="M150 28 C 224 22, 280 80, 270 148 C 260 212, 194 234, 138 222 C 80 210, 38 162, 50 104 C 60 56, 100 32, 150 28 Z"
      />
      <circle className="blob f-sky" style={{ animationDelay: '.15s, 1.4s' }} cx="252" cy="200" r="24" />
      <g className="hand">
        <g className="pop" style={{ '--d': '.3s' }}>
          <path
            className="ink"
            style={{ fill: 'var(--illo-paper)' }}
            d="M56 30 H162 Q178 30 178 46 V80 Q178 96 162 96 H90 L66 114 L72 96 H56 Q40 96 40 80 V46 Q40 30 56 30 Z"
          />
          <text x="109" y="72" textAnchor="middle" fontSize="26" style={label}>Coffee?</text>
        </g>
        <g className="pop" style={{ '--d': '.7s' }}>
          <path
            className="ink"
            style={{ fill: 'var(--illo-clay)' }}
            d="M140 84 H250 Q266 84 266 100 V134 Q266 150 250 150 H238 L244 170 L216 150 H140 Q124 150 124 134 V100 Q124 84 140 84 Z"
          />
          <text x="195" y="124" textAnchor="middle" fontSize="21" style={label}>Yes, please.</text>
        </g>
        <g className="pop" style={{ '--d': '1s' }}>
          <path className="ink" style={{ fill: 'var(--illo-sand)' }} d="M40 170 H96 V194 Q96 212 78 212 H58 Q40 212 40 194 Z" />
          <path className="ink" d="M96 178 C 110 178, 110 202, 96 202" />
          <path className="ink" d="M28 218 H108" />
        </g>
        <path
          className="ink ink-thin float"
          style={{ '--d': '1.3s' }}
          d="M58 160 C 52 152, 64 146, 58 138 M78 160 C 72 152, 84 146, 78 138"
        />
      </g>
      <path className="twinkle f-ink" style={{ '--d': '1.5s' }} d="M232 38 Q232 47 241 47 Q232 47 232 56 Q232 47 223 47 Q232 47 232 38 Z" />
      <path className="twinkle f-ink" style={{ '--d': '1.7s' }} d="M150 186 Q150 192 156 192 Q150 192 150 198 Q150 192 144 192 Q150 192 150 186 Z" />
    </svg>
  )
}
