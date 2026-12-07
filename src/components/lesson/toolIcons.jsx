// Line icons for the S2 practice tools (不规则动词, 错题本, 写作, 作品集, 站外资源) on the home page
// and the map. Same ink style as components/Icons.jsx.
const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

/** go → went: two words joined by a bent arrow. */
export const IconVerb = (p) => (
  <svg {...base} {...p}>
    <path d="M4 7h9a4 4 0 0 1 0 8H6" />
    <path d="M9 12l-3 3 3 3" />
  </svg>
)

/** A notebook with a mark in the margin. */
export const IconMistakes = (p) => (
  <svg {...base} {...p}>
    <rect x="5" y="3.5" width="14" height="17" rx="2" />
    <path d="M9 3.5v17" />
    <path d="M12 9h4M12 13h4" />
    <path d="M6.6 8.4l1 1M7.6 8.4l-1 1" />
  </svg>
)

export const IconPen = (p) => (
  <svg {...base} {...p}>
    <path d="M4 20l1-4L16 5l3 3L8 19z" />
    <path d="M14 7l3 3" />
    <path d="M13 20h7" />
  </svg>
)

export const IconFolder = (p) => (
  <svg {...base} {...p}>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <path d="M7 13h10" />
  </svg>
)

export const IconLink = (p) => (
  <svg {...base} {...p}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </svg>
)
