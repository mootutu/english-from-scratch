// Alphabet: stacked letter blocks Aa / Bb with a speech wave.
const label = { fontFamily: 'var(--font-serif)', fill: 'var(--illo-ink)', fontWeight: 600 }

export default function AlphabetIllo() {
  return (
    <svg className="illo" viewBox="0 0 300 240" aria-hidden="true">
      <path
        className="blob f-sky"
        d="M148 30 C 220 24, 278 82, 268 150 C 258 212, 192 234, 136 222 C 78 210, 38 162, 50 104 C 60 58, 98 34, 148 30 Z"
      />
      <circle className="blob f-olive" style={{ animationDelay: '.15s, 1.4s' }} cx="246" cy="58" r="26" />
      <g className="hand">
        <g className="pop" style={{ '--d': '.3s' }}>
          <path className="ink" style={{ fill: 'var(--illo-sand)' }} d="M60 132 L76 118 H162 L146 132 Z" />
          <path className="ink" style={{ fill: 'var(--illo-panel)' }} d="M146 132 L162 118 V194 L146 208 Z" />
          <rect className="ink" style={{ fill: 'var(--illo-clay)' }} x="60" y="132" width="86" height="76" rx="3" />
          <text x="103" y="184" textAnchor="middle" fontSize="40" style={label}>Aa</text>
        </g>
        <g className="pop" style={{ '--d': '.65s' }}>
          <g transform="rotate(-6 112 96)">
            <path className="ink" style={{ fill: 'var(--illo-sand)' }} d="M80 66 L92 56 H154 L142 66 Z" />
            <path className="ink" style={{ fill: 'var(--illo-panel)' }} d="M142 66 L154 56 V114 L142 124 Z" />
            <rect className="ink" style={{ fill: 'var(--illo-paper)' }} x="80" y="66" width="62" height="58" rx="3" />
            <text x="111" y="106" textAnchor="middle" fontSize="30" style={label}>Bb</text>
          </g>
        </g>
        <path
          className="ink draw"
          style={{ '--d': '1s', '--len': 80 }}
          d="M174 72 C 182 80, 182 96, 174 104 M188 62 C 202 76, 202 100, 188 114"
        />
        <path
          className="ink draw"
          style={{ '--d': '1.2s', '--len': 260 }}
          d="M180 160 C 186 160, 188 146, 194 146 C 200 146, 200 174, 206 174 C 212 174, 212 132, 218 132 C 224 132, 224 188, 230 188 C 236 188, 236 148, 242 148 C 248 148, 248 168, 254 168 C 258 168, 260 160, 268 160"
        />
      </g>
      <path className="twinkle f-ink" style={{ '--d': '1.6s' }} d="M232 98 Q232 107 241 107 Q232 107 232 116 Q232 107 223 107 Q232 107 232 98 Z" />
      <path className="twinkle f-ink" style={{ '--d': '1.8s' }} d="M44 86 Q44 92 50 92 Q44 92 44 98 Q44 92 38 92 Q44 92 44 86 Z" />
    </svg>
  )
}
