// Home: an open book with sprouts growing from its pages, carrying A, B, C.
const label = { fontFamily: 'var(--font-serif)', fill: 'var(--illo-ink)', fontWeight: 600 }

export default function HomeIllo() {
  return (
    <svg className="illo" viewBox="0 0 300 240" aria-hidden="true">
      <path
        className="blob f-olive"
        d="M152 34 C 224 28, 280 86, 270 152 C 260 212, 196 232, 142 222 C 84 212, 40 166, 50 110 C 58 62, 102 38, 152 34 Z"
      />
      <circle className="blob f-sky" style={{ animationDelay: '.15s, 1.4s' }} cx="54" cy="62" r="24" />
      <g className="hand">
        <g className="pop" style={{ '--d': '.3s' }}>
          <path
            className="ink"
            style={{ fill: 'var(--illo-clay)' }}
            d="M44 140 C 88 132, 124 134, 150 146 C 176 134, 212 132, 256 140 L256 200 C 212 192, 176 194, 150 208 C 124 194, 88 192, 44 200 Z"
          />
          <path
            className="ink"
            style={{ fill: 'var(--illo-paper)' }}
            d="M150 198 C 124 186, 88 184, 54 190 L54 134 C 88 126, 124 128, 150 140 Z"
          />
          <path
            className="ink"
            style={{ fill: 'var(--illo-paper)' }}
            d="M150 198 C 176 186, 212 184, 246 190 L246 134 C 212 126, 176 128, 150 140 Z"
          />
          <path
            className="ink ink-thin"
            d="M68 156 C 90 151, 112 152, 134 158 M68 170 C 90 165, 112 166, 134 172 M166 158 C 188 152, 210 151, 232 156 M166 172 C 188 166, 210 165, 232 170"
          />
        </g>

        <path className="ink draw" style={{ '--d': '.8s', '--len': 50 }} d="M98 131 C 98 118, 94 108, 98 96" />
        <path className="ink draw" style={{ '--d': '.9s', '--len': 80 }} d="M150 140 C 150 116, 146 96, 150 72" />
        <path className="ink draw" style={{ '--d': '1s', '--len': 50 }} d="M202 131 C 202 118, 206 108, 202 96" />

        <path
          className="ink pop"
          style={{ '--d': '1.2s', fill: 'var(--illo-olive)' }}
          d="M98 118 C 86 118, 78 110, 78 102 C 90 102, 97 110, 98 118 Z"
        />
        <path
          className="ink pop"
          style={{ '--d': '1.3s', fill: 'var(--illo-olive)' }}
          d="M150 112 C 136 112, 128 102, 128 94 C 140 94, 149 102, 150 112 Z"
        />
        <path
          className="ink pop"
          style={{ '--d': '1.35s', fill: 'var(--illo-olive)' }}
          d="M150 98 C 164 96, 172 86, 170 78 C 158 80, 151 88, 150 98 Z"
        />
        <path
          className="ink pop"
          style={{ '--d': '1.4s', fill: 'var(--illo-olive)' }}
          d="M202 118 C 214 118, 222 110, 222 102 C 210 102, 203 110, 202 118 Z"
        />

        <g className="pop" style={{ '--d': '1.5s' }}>
          <circle className="ink" style={{ fill: 'var(--illo-sky)' }} cx="98" cy="81" r="15" />
          <text x="98" y="88" textAnchor="middle" fontSize="19" style={label}>A</text>
        </g>
        <g className="pop" style={{ '--d': '1.6s' }}>
          <circle className="ink" style={{ fill: 'var(--illo-sand)' }} cx="150" cy="55" r="16" />
          <text x="150" y="62" textAnchor="middle" fontSize="20" style={label}>B</text>
        </g>
        <g className="pop" style={{ '--d': '1.7s' }}>
          <circle className="ink" style={{ fill: 'var(--illo-clay)' }} cx="202" cy="81" r="15" />
          <text x="202" y="88" textAnchor="middle" fontSize="19" style={label}>C</text>
        </g>
      </g>
      <path className="twinkle f-ink" style={{ '--d': '1.8s' }} d="M246 52 Q246 61 255 61 Q246 61 246 70 Q246 61 237 61 Q246 61 246 52 Z" />
      <path className="twinkle f-ink" style={{ '--d': '2s' }} d="M42 106 Q42 112 48 112 Q42 112 42 118 Q42 112 36 112 Q42 112 42 106 Z" />
    </svg>
  )
}
