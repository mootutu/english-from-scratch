// Minimal pairs: "ship" / "sheep" bubbles above a balance (short vs long vowel).
const label = { fontFamily: 'var(--font-serif)', fill: 'var(--illo-ink)' }

export default function PairsIllo() {
  return (
    <svg className="illo" viewBox="0 0 300 240" aria-hidden="true">
      <path
        className="blob f-olive"
        d="M152 40 C 224 34, 278 92, 268 158 C 258 214, 194 232, 140 222 C 82 212, 42 168, 52 112 C 60 66, 104 44, 152 40 Z"
      />
      <circle className="blob f-clay" style={{ animationDelay: '.15s, 1.4s' }} cx="262" cy="206" r="20" />
      <g className="hand">
        <g className="pop" style={{ '--d': '.3s' }}>
          <path className="ink" style={{ fill: 'var(--illo-sand)' }} d="M118 208 C 126 194, 174 194, 182 208 Z" />
          <path className="ink" d="M150 116 V198" />
          <path className="ink" d="M66 108 L234 120" />
          <circle className="f-ink" cx="150" cy="114" r="5" />
        </g>
        <g className="pop" style={{ '--d': '.6s' }}>
          <path className="ink ink-thin" d="M66 108 L44 150 M66 108 L88 150" />
          <path className="ink" style={{ fill: 'var(--illo-paper)' }} d="M36 150 H96 C 92 168, 40 168, 36 150 Z" />
          <circle className="ink" style={{ fill: 'var(--illo-clay)' }} cx="66" cy="143" r="6" />
        </g>
        <g className="pop" style={{ '--d': '.75s' }}>
          <path className="ink ink-thin" d="M234 120 L212 162 M234 120 L256 162" />
          <path className="ink" style={{ fill: 'var(--illo-paper)' }} d="M204 162 H264 C 260 180, 208 180, 204 162 Z" />
          <rect className="ink" style={{ fill: 'var(--illo-clay)' }} x="214" y="149" width="40" height="12" rx="6" />
        </g>
        <g className="float" style={{ '--d': '1s' }}>
          <path
            className="ink"
            style={{ fill: 'var(--illo-paper)' }}
            d="M44 26 H118 Q132 26 132 40 V64 Q132 78 118 78 H82 L66 94 L68 78 H44 Q30 78 30 64 V40 Q30 26 44 26 Z"
          />
          <text x="81" y="60" textAnchor="middle" fontSize="25" style={label}>ship</text>
        </g>
        <g className="float" style={{ '--d': '1.2s' }}>
          <path
            className="ink"
            style={{ fill: 'var(--illo-sky)' }}
            d="M182 34 H258 Q272 34 272 48 V72 Q272 86 258 86 H240 L238 102 L224 86 H182 Q168 86 168 72 V48 Q168 34 182 34 Z"
          />
          <text x="220" y="68" textAnchor="middle" fontSize="25" style={label}>sheep</text>
        </g>
      </g>
      <path className="twinkle f-ink" style={{ '--d': '1.5s' }} d="M150 46 Q150 55 159 55 Q150 55 150 64 Q150 55 141 55 Q150 55 150 46 Z" />
      <path className="twinkle f-ink" style={{ '--d': '1.7s' }} d="M30 196 Q30 202 36 202 Q30 202 30 208 Q30 202 24 202 Q30 202 30 196 Z" />
    </svg>
  )
}
