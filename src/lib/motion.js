// Programmatic scrolling must respect prefers-reduced-motion itself: an explicit
// behavior: 'smooth' overrides the CSS scroll-behavior reset in base.css.

export function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/** 'smooth', or 'auto' when the learner asked for less motion. */
export function scrollBehavior() {
  return prefersReducedMotion() ? 'auto' : 'smooth'
}

/** Move keyboard / screen-reader focus to an element without scrolling it (scrolling is handled separately). */
export function focusQuietly(el) {
  if (!el) return
  try {
    el.focus({ preventScroll: true })
  } catch {
    el.focus()
  }
}
