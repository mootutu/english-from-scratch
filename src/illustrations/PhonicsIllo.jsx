// Phonics: open lips with sound waves and floating IPA symbols.
const label = { fontFamily: 'var(--font-serif)', fill: 'var(--illo-ink)' }

export default function PhonicsIllo() {
  return (
    <svg className="illo" viewBox="0 0 300 240" aria-hidden="true">
      <path
        className="blob f-olive"
        d="M150 36 C 222 30, 278 88, 268 154 C 258 212, 194 232, 140 222 C 82 212, 40 166, 50 110 C 58 64, 102 40, 150 36 Z"
      />
      <circle className="blob f-sky" style={{ animationDelay: '.15s, 1.4s' }} cx="58" cy="192" r="26" />
      <g className="hand">
        <g className="pop" style={{ '--d': '.3s' }}>
          <path
            className="ink"
            style={{ fill: 'var(--illo-clay)' }}
            d="M64 142 C 86 110, 110 102, 130 114 C 150 102, 174 110, 196 142 C 174 182, 86 182, 64 142 Z"
          />
          <path
            className="ink"
            style={{ fill: 'var(--illo-sand)' }}
            d="M82 142 C 104 126, 156 126, 178 142 C 156 162, 104 162, 82 142 Z"
          />
          <path
            className="ink ink-thin"
            style={{ fill: 'var(--illo-paper)' }}
            d="M94 136 C 112 129, 148 129, 166 136 L163 142 C 146 137, 114 137, 97 142 Z"
          />
          <path
            className="ink ink-thin"
            style={{ fill: 'var(--illo-clay)' }}
            d="M106 154 C 116 145, 144 145, 154 154 C 140 159, 120 159, 106 154 Z"
          />
        </g>
        <path
          className="ink draw"
          style={{ '--d': '.9s', '--len': 260 }}
          d="M208 124 C 215 132, 215 152, 208 160 M222 112 C 236 126, 236 158, 222 172 M236 100 C 256 120, 256 164, 236 184"
        />
        <g className="float" style={{ '--d': '1.2s' }}>
          <rect className="ink" style={{ fill: 'var(--illo-sky)' }} x="194" y="34" width="72" height="42" rx="21" />
          <text x="230" y="63" textAnchor="middle" fontSize="24" style={label}>/æ/</text>
        </g>
        <g className="float" style={{ '--d': '1.45s' }}>
          <rect className="ink" style={{ fill: 'var(--illo-paper)' }} x="36" y="46" width="72" height="42" rx="21" />
          <text x="72" y="75" textAnchor="middle" fontSize="24" style={label}>/θ/</text>
        </g>
      </g>
      <path className="twinkle f-ink" style={{ '--d': '1.6s' }} d="M150 50 Q150 58 158 58 Q150 58 150 66 Q150 58 142 58 Q150 58 150 50 Z" />
      <path className="twinkle f-ink" style={{ '--d': '1.8s' }} d="M262 196 Q262 202 268 202 Q262 202 262 208 Q262 202 256 202 Q262 202 262 196 Z" />
    </svg>
  )
}
