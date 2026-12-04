// Normalise learner answers: full-width → half-width, curly quotes, whitespace, case.
export function normalizeAnswer(text, { keepCase = false } = {}) {
  let s = String(text ?? '')
    .replace(/[！-～]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/　/g, ' ')
    .replace(/[‘’′]/g, "'")
    .replace(/[“”″]/g, '"')
    .replace(/。/g, '.')
    .replace(/、/g, ',')
    .replace(/\s+/g, ' ')
    .trim()
  if (!keepCase) s = s.toLowerCase()
  return s
}

/** Loose compare used for single words / short phrases: ignores trailing punctuation. */
export function answersMatch(given, expected) {
  const strip = (x) => normalizeAnswer(x).replace(/[.!?,;:]+$/g, '')
  const list = Array.isArray(expected) ? expected : [expected]
  return list.some((e) => strip(given) === strip(e))
}
