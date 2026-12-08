// Put a phrase into a textarea's text at the cursor (the 句库 / 句型 chips). A greeting or closing
// phrase ("Dear Sir or Madam," "Best,") goes on a line of its own.
import { isOwnLinePhrase } from '../../lib/writingCheck'

/**
 * @param {HTMLTextAreaElement|null} el the textarea (its selection decides where the phrase goes)
 * @param {string} value the current text
 * @param {string} phrase
 * @returns {{ next: string, from: number, to: number }} the new text and the range to select:
 *   the first ___ of the phrase, or an empty range after it
 */
export function insertPhrase(el, value, phrase) {
  const start = el ? el.selectionStart : value.length
  const end = el ? el.selectionEnd : value.length
  const before = value.slice(0, start)
  let after = value.slice(end)
  let sep = ''
  let tail = ''
  if (isOwnLinePhrase(phrase)) {
    sep = before && !/\n[ \t]*$/.test(before) ? '\n' : ''
    if (!/^[ \t]*\n/.test(after)) tail = '\n'
    after = after.replace(/^[ \t]+/, '')
  } else {
    sep = before && !/\s$/.test(before) ? ' ' : ''
  }
  const head = sep === '\n' ? before.replace(/[ \t]+$/, '') : before
  const next = `${head}${sep}${phrase}${tail}${after}`
  const at = next.length - after.length - tail.length - phrase.length
  const blankAt = phrase.indexOf('___')
  const from = at + (blankAt >= 0 ? blankAt : phrase.length + tail.length)
  return { next, from, to: blankAt >= 0 ? from + 3 : from }
}

/** Focus the textarea and select a range once React has put the new text in. */
export function selectLater(getEl, from, to) {
  setTimeout(() => {
    const el = getEl()
    if (!el) return
    el.focus()
    try {
      el.setSelectionRange(from, to)
    } catch {
      /* ignore */
    }
  }, 0)
}
