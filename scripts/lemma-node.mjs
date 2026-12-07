// Load src/lib/lemma.js in plain Node for scripts/check-content.mjs.
// lemma.js imports the site content index ('../content'), which uses Vite's import.meta.glob and
// cannot run in Node. Its pure functions (tokenize, createLemmaIndex, annotate, deriveLemmas …) do
// not need it: the check builds its own indexes. So the content import is replaced by empty stubs
// and the patched source is imported as a data: module. The rules stay the page's own rules.
import { readFileSync } from 'node:fs'

const CONTENT_IMPORT = /^import\s*\{([^}]*)\}\s*from\s*['"]\.\.\/content(?:\/index\.js)?['"]\s*;?[ \t]*$/m

/**
 * @param {string} file absolute path of src/lib/lemma.js
 * @returns {Promise<object>} the module's exports
 */
export async function loadLemma(file) {
  const src = readFileSync(file, 'utf8')
  const m = CONTENT_IMPORT.exec(src)
  if (!m) throw new Error("lemma.js no longer imports its content as `import { … } from '../content'`; update scripts/lemma-node.mjs")
  // Empty stand-ins: arrays for lists, objects for *ById maps (only getLemmaIndex() reads them).
  const stubs = m[1]
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((name) => {
      const local = name.split(/\s+as\s+/).pop()
      return `${local} = ${/ById$/.test(local) ? '{}' : '[]'}`
    })
  const patched = src.replace(CONTENT_IMPORT, stubs.length ? `const ${stubs.join(', ')}` : '')
  if (/^import\s/m.test(patched)) throw new Error('lemma.js has imports other than ../content; update scripts/lemma-node.mjs')
  return import(`data:text/javascript;base64,${Buffer.from(patched).toString('base64')}`)
}
