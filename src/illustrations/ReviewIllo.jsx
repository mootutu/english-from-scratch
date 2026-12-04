// Review: a stack of flashcards with an hourglass and a repeat arrow.
const label = { fontFamily: 'var(--font-serif)', fill: 'var(--illo-ink)' }

export default function ReviewIllo() {
  return (
    <svg className="illo" viewBox="0 0 300 240" aria-hidden="true">
      <path
        className="blob f-sky"
        d="M150 32 C 222 26, 278 84, 268 152 C 258 212, 194 232, 140 222 C 82 212, 40 164, 50 106 C 58 60, 102 36, 150 32 Z"
      />
      <circle className="blob f-olive" style={{ animationDelay: '.15s, 1.4s' }} cx="254" cy="204" r="22" />
      <g className="hand">
        <g className="pop" style={{ '--d': '.3s' }}>
          <g transform="rotate(9 118 146)">
            <rect className="ink" style={{ fill: 'var(--illo-clay)' }} x="64" y="104" width="112" height="78" rx="8" />
          </g>
          <g transform="rotate(-5 118 146)">
            <rect className="ink" style={{ fill: 'var(--illo-sand)' }} x="62" y="108" width="112" height="78" rx="8" />
          </g>
          <rect className="ink" style={{ fill: 'var(--illo-paper)' }} x="58" y="114" width="112" height="78" rx="8" />
          <text x="114" y="150" textAnchor="middle" fontSize="25" style={label}>sheep</text>
          <text x="114" y="176" textAnchor="middle" fontSize="15" style={{ ...label, opacity: 0.7 }}>/iː/</text>
        </g>
        <path
          className="ink draw"
          style={{ '--d': '.9s', '--len': 130, strokeWidth: 2.8 }}
          d="M118 64 A 22 22 0 1 1 110 47"
        />
        <path className="ink pop" style={{ '--d': '1.4s', strokeWidth: 2.8 }} d="M101 49 L112 49 L110 38" />
        <g className="pop" style={{ '--d': '.7s' }}>
          <path
            className="ink"
            style={{ fill: 'var(--illo-paper)' }}
            d="M204 66 H246 C 246 102, 228 112, 228 126 C 228 140, 246 150, 246 186 H204 C 204 150, 222 140, 222 126 C 222 112, 204 102, 204 66 Z"
          />
          <path className="f-clay" d="M211 84 H239 C 236 100, 229 108, 225 116 C 221 108, 214 100, 211 84 Z" />
          <path className="f-clay" d="M210 184 C 214 168, 236 168, 240 184 Z" />
          <rect className="ink" style={{ fill: 'var(--illo-olive)' }} x="192" y="56" width="66" height="10" rx="4" />
          <rect className="ink" style={{ fill: 'var(--illo-olive)' }} x="192" y="186" width="66" height="10" rx="4" />
        </g>
        <path className="ink ink-thin draw" style={{ '--d': '1.2s', '--len': 50 }} d="M225 120 V170" />
      </g>
      <path className="twinkle f-ink" style={{ '--d': '1.6s' }} d="M270 92 Q270 101 279 101 Q270 101 270 110 Q270 101 261 101 Q270 101 270 92 Z" />
      <path className="twinkle f-ink" style={{ '--d': '1.8s' }} d="M40 80 Q40 86 46 86 Q40 86 40 92 Q40 86 34 86 Q40 86 40 80 Z" />
    </svg>
  )
}
