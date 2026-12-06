// Tests for the transform comparison in src/lib/compare.js (content/README.md, "Exercise type transform")
// and the dialogue shadowing timing helpers in src/components/lesson/dialogueSpeech.js.
// Run: node src/lib/compare.test.mjs   (loads the modules through Vite's SSR loader; no port is opened).
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('../..', import.meta.url))
const server = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})

let failed = 0
let passed = 0
function test(name, fn) {
  try {
    fn()
    passed += 1
  } catch (e) {
    failed += 1
    console.error(`✗ ${name}\n  ${e.message.split('\n').join('\n  ')}`)
  }
}

try {
  const mem = new Map()
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
    key: (i) => [...mem.keys()][i] ?? null,
    get length() {
      return mem.size
    },
  }

  const C = await server.ssrLoadModule('/src/lib/compare.js')
  const ok = (given, answers, msg) => assert.ok(C.transformMatch(given, answers).correct, msg || `${given} should be accepted`)
  const no = (given, answers, msg) => assert.ok(!C.transformMatch(given, answers).correct, msg || `${given} should be rejected`)

  const cont = ['She is working here.', "She's working here."]
  const neg = ["Mia isn't sleeping.", 'Mia is not sleeping.', "Mia's not sleeping."]
  const q = ['Are they playing cards?']

  test('a mixed run of final marks is a wrong mark', () => {
    no('She is working here?.', ['She is working here.'])
    no('Are they playing cards.?', ['Are they playing cards?'])
    assert.ok(C.transformMatch('She is working here?.', ['She is working here.']).markWrong)
    ok('Are they playing cards??', ['Are they playing cards?'])
  })
  test('exact answers and every listed alternative are accepted', () => {
    ok('She is working here.', cont)
    ok("She's working here.", cont)
    for (const a of neg) ok(a, neg)
    assert.equal(C.transformMatch("She's working here.", cont).matchIndex, 1)
  })

  test('spaces are trimmed and collapsed; space before the final mark is fine', () => {
    ok('  She   is working    here. ', cont)
    ok('She is working here .', cont)
    ok('Are they playing cards ?', q)
  })

  test('full-width punctuation and curly quotes are normalized', () => {
    ok('She’s working here.', cont)
    ok('She is working here。', cont)
    ok('Are they playing cards？', q)
    ok('Mia isn‘t sleeping.', neg)
    ok('She is working here．', cont)
  })

  test('first letter is case-insensitive, the rest is not', () => {
    ok('she is working here.', cont)
    ok("mia's not sleeping.", neg)
    no('She is Working here.', cont)
    no('SHE IS WORKING HERE.', cont)
    const r = C.transformMatch('she is working here.', cont)
    assert.ok(r.capitalMissed)
    assert.ok(!C.transformMatch('She is working here.', cont).capitalMissed)
  })

  test('missing final punctuation is accepted', () => {
    ok('She is working here', cont)
    ok('Are they playing cards', q)
    const r = C.transformMatch('Are they playing cards', q)
    assert.ok(r.markMissing)
    assert.ok(!C.transformMatch('Are they playing cards?', q).markMissing)
  })

  test("a final mark of the wrong type is rejected (the first answer's mark decides)", () => {
    no('Are they playing cards.', q)
    no('She is working here?', cont)
    no('She is working here!', cont)
    const r = C.transformMatch('Are they playing cards.', q)
    assert.ok(r.markWrong)
    assert.ok(r.wordsOk, 'all words are right, only the mark differs')
    ok('Are they playing cards?!?', q, '! next to ? is emphasis')
  })

  test('wrong words are rejected; the diff is against the closest accepted answer', () => {
    no('She working here.', cont)
    const r = C.transformMatch('She are working here.', cont)
    assert.ok(!r.correct)
    assert.equal(r.closest, 'She is working here.')
    assert.deepEqual(
      r.diff.tokens.map((t) => t.status),
      ['ok', 'wrong', 'ok', 'ok'],
    )
    const r2 = C.transformMatch("She's work here.", cont)
    assert.equal(r2.closest, "She's working here.", 'contraction answer is closer')
    assert.equal(C.diffErrors(r2.diff), 1)
    const r3 = C.transformMatch('Mia not sleeping.', neg)
    assert.equal(r3.closest, 'Mia is not sleeping.')
    assert.equal(C.diffSummaryZh(r3.diff), '漏了 1 个词')
    assert.ok(!r3.wordsOk)
  })

  test('internal punctuation and case still have to match (words-ok flag for feedback)', () => {
    const answers = ['Yes, I am.']
    no('Yes I am.', answers)
    const r = C.transformMatch('Yes I am.', answers)
    assert.ok(r.wordsOk)
    assert.ok(!r.markWrong)
  })

  test('empty input and empty answer lists are never correct', () => {
    no('', cont)
    no('   ', cont)
    no('.', cont)
    no('She is working here.', [])
    const r = C.transformMatch('', cont)
    assert.ok(!r.wordsOk)
    assert.equal(r.closest, 'She is working here.')
  })

  test('answers without a final mark accept any final mark', () => {
    ok('Good morning!', ['Good morning'])
    ok('Good morning.', ['Good morning'])
  })

  test('sentenceParts', () => {
    assert.deepEqual(C.sentenceParts(' What’s Ben doing ？ '), { body: "what's Ben doing", mark: '?' })
    assert.deepEqual(C.sentenceParts('"Hi," she says.'), { body: '"hi," she says', mark: '.' })
    assert.deepEqual(C.sentenceParts('I am'), { body: 'i am', mark: '' })
  })

  const Content = await server.ssrLoadModule('/src/content/index.js')
  const lessons = Content.s2Lessons || []
  let transformCount = 0
  test('S2 transform exercises: all answers accepted, the from sentence is not', () => {
    for (const lesson of lessons) {
      for (const ex of lesson.exercises || []) {
        if (ex.type !== 'transform') continue
        transformCount += 1
        assert.ok(Array.isArray(ex.answers) && ex.answers.length, `${ex.id}: answers`)
        for (const a of ex.answers) ok(a, ex.answers, `${ex.id}: ${a}`)
        if (!ex.answers.includes(ex.from)) no(ex.from, ex.answers, `${ex.id}: from should not be accepted`)
      }
    }
  })
  test('S2 lessons have transform exercises to check', () => assert.ok(transformCount > 0))

  /* ---------------- dialogue shadowing timing */
  const D = await server.ssrLoadModule('/src/components/lesson/dialogueSpeech.js')
  test('estimateLineMs grows with words and with slower speed', () => {
    const short = D.estimateLineMs({ en: 'Hi.' }, 1)
    const long = D.estimateLineMs({ en: 'I usually take the bus to work at eight.' }, 1)
    assert.ok(long > short)
    assert.ok(D.estimateLineMs({ en: 'I usually take the bus.' }, 0.7) > D.estimateLineMs({ en: 'I usually take the bus.' }, 1))
    assert.ok(D.estimateLineMs({ en: 'It is 7:45.', say: 'It is seven forty-five.' }, 1) > D.estimateLineMs({ en: 'It is 7:45.' }, 1))
  })
  test('shadowPauseMs is 1.5 × the measured duration, falling back to the estimate', () => {
    const line = { en: 'I usually take the bus to work.' }
    assert.equal(D.shadowPauseMs(line, 2000, 1), 3000)
    const est = D.estimateLineMs(line, 1)
    assert.equal(D.shadowPauseMs(line, null, 1), Math.round(est * 1.5))
    assert.equal(D.shadowPauseMs(line, 40, 1), Math.round(est * 1.5), 'implausibly short measurement')
    assert.ok(D.shadowPauseMs({ en: 'Hi.' }, 200, 1) >= 1500, 'minimum pause')
    assert.ok(D.shadowPauseMs(line, 60000, 1) <= 15000, 'maximum pause')
  })
  test('defaultDialogueRate by stage', () => {
    assert.equal(D.defaultDialogueRate(1), 0.85)
    assert.equal(D.defaultDialogueRate(2), 0.85)
    assert.ok(D.DIALOGUE_RATES.includes(D.defaultDialogueRate(3)))
    assert.deepEqual(D.DIALOGUE_RATES, [0.7, 0.85, 1])
  })
} finally {
  await server.close()
}

console.log(`${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
