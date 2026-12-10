// Tests for src/lib/lemma.js and the exposure / unlock rules in src/lib/readers.js.
// Run: node src/lib/lemma.test.mjs   (loads the modules through Vite's SSR loader, so the real
// content index with import.meta.glob works; no port is opened).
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
  // A tiny in-memory localStorage so lib/storage.js can load.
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

  const L = await server.ssrLoadModule('/src/lib/lemma.js')
  const C = await server.ssrLoadModule('/src/content/index.js')
  const ids = (tok) => L.lookup(tok).map((c) => c.itemId)
  const has = (tok, id) => assert.ok(ids(tok).includes(id), `${tok} → ${JSON.stringify(ids(tok))}, expected ${id}`)
  const hasNot = (tok, id) => assert.ok(!ids(tok).includes(id), `${tok} → ${JSON.stringify(ids(tok))}, did not expect ${id}`)
  const none = (tok) => assert.deepEqual(ids(tok), [], `${tok} should match nothing`)

  /* ---------------- tokenize */
  test('tokenize keeps punctuation separate and covers the text', () => {
    const s = 'Hi, I’m Anna. At 9:30 she buys a T-shirt for $3.50 (cheap!).'
    const toks = L.tokenize(s)
    assert.equal(toks.map((t) => t.text).join(''), s)
    const words = toks.filter((t) => t.type === 'word').map((t) => t.text)
    assert.deepEqual(words, ['Hi', 'I’m', 'Anna', 'At', '9:30', 'she', 'buys', 'a', 'T-shirt', 'for', '3.50', 'cheap'])
    assert.ok(toks.some((t) => t.type === 'punct' && t.text === '$'))
    assert.ok(toks.some((t) => t.type === 'punct' && t.text === '!).'))
  })
  test("tokenize: trailing plural possessive apostrophe is punctuation; o'clock is one word", () => {
    const words = L.tokenize("My parents' car. It's six o'clock.").filter((t) => t.type === 'word').map((t) => t.text)
    assert.deepEqual(words, ['My', 'parents', 'car', "It's", 'six', "o'clock"])
  })

  /* ---------------- case, punctuation */
  test('case and surrounding punctuation', () => {
    has('The', 'sw_the')
    has('"Teacher,"', 'lx_teacher')
    has('I', 'sw_i')
    has('Chinese', 'lx_chinese')
  })

  /* ---------------- contractions */
  test("I'm → I + am", () => {
    const a = L.analyzeWord('I’m')
    assert.deepEqual(a.parts.map((p) => p.text), ['i', 'am'])
    has("I'm", 'sw_i')
  })
  test("don't / doesn't / can't / won't / isn't", () => {
    assert.deepEqual(L.expandContraction("don't"), ['do', 'not'])
    has("don't", 'sw_do')
    has("don't", 'w_not')
    has("doesn't", 'sw_does')
    assert.deepEqual(L.expandContraction("can't"), ['can', 'not'])
    has("can't", 'lx_can')
    assert.deepEqual(L.expandContraction("won't"), ['will', 'not'])
    has("isn't", 'sw_is')
  })
  test("it's = it is, let's = let us, Mei's / mom's = possessive", () => {
    assert.deepEqual(L.expandContraction("it's"), ['it', 'is'])
    has("It's", 'sw_it')
    has("It's", 'sw_is')
    assert.deepEqual(L.expandContraction("let's"), ['let', 'us'])
    assert.deepEqual(L.expandContraction("Mei's"), ['mei'])
    none("Mei's")
    has("teacher's", 'lx_teacher')
    hasNot("teacher's", 'sw_is')
  })
  test("you're / we've / they'll", () => {
    assert.deepEqual(L.expandContraction("you're"), ['you', 'are'])
    has("you're", 'sw_you')
    has("you're", 'sw_are')
    assert.deepEqual(L.expandContraction("we've"), ['we', 'have'])
    has("we've", 'sw_have')
    assert.deepEqual(L.expandContraction("they'll"), ['they', 'will'])
  })
  test("o'clock is an exact entry, not a contraction", () => {
    assert.deepEqual(ids("o'clock"), ['lx_o_clock'])
  })

  /* ---------------- regular inflections */
  test('-s / -es / -ies / -ves', () => {
    has('works', 'lx_work')
    has('teachers', 'lx_teacher')
    has('buses', 'w_bus')
    has('boxes', 'w_box')
    has('studies', 'lx_study')
    has('cities', 'lx_city')
    has('shelves', 'lx_shelf')
    has('goes', 'iv_go')
  })
  test('-ed / -d / -ied, with consonant doubling', () => {
    has('worked', 'lx_work')
    has('liked', 'lx_like')
    has('stopped', 'w_stop')
    has('studied', 'lx_study')
    has('danced', 'lx_dance')
  })
  test('-ing with e-drop and doubling', () => {
    has('working', 'lx_work')
    has('making', 'iv_make')
    has('dancing', 'lx_dance')
    has('running', 'lx_run')
    has('swimming', 'lx_swim')
    has('shopping', 'w_shop')
    has('sitting', 'w_sit')
  })
  test('short CVC stems would double: hoped / hates / notes are not hop / hat / not', () => {
    for (const [tok, id] of [
      ['hoped', 'w_hop'],
      ['hoping', 'w_hop'],
      ['hopes', 'w_hop'],
      ['hated', 'w_hat'],
      ['hates', 'w_hat'],
      ['notes', 'w_not'],
      ['noted', 'w_not'],
      ['noting', 'w_not'],
      ['mated', 'w_mat'],
      ['pines', 'w_pin'],
      ['cuted', 'iv_cut'],
    ])
      hasNot(tok, id)
    has('hopped', 'w_hop')
    has('hats', 'w_hat')
    has('coming', 'sw_come')
    has('played', 'lx_play')
    has('dishes', 'w_dish')
    assert.deepEqual(
      L.deriveLemmas('hopes').map((d) => d.lemma),
      ['hope'],
    )
  })
  test('-er / -est / -ly only for adjectives', () => {
    has('bigger', 'w_big')
    has('cheaper', 'lx_cheap')
    has('cuter', 'lx_cute')
    has('earliest', 'lx_early')
    // not adjectives: no -er
    hasNot('teacher', 'lx_teach')
    hasNot('mother', 'w_moth')
    hasNot('matter', 'w_mat')
  })
  test('S3 comparison and -ly adverbs: -le adjectives, -ically, irregular less / further (M4b)', () => {
    const idx = L.createLemmaIndex({
      lexicon: [
        { id: 'lx_simple', en: 'simple', pos: 'adj' },
        { id: 'lx_gentle', en: 'gentle', pos: 'adj' },
        { id: 'lx_comfortable', en: 'comfortable', pos: 'adj' },
        { id: 'lx_basic', en: 'basic', pos: 'adj' },
        { id: 'lx_full', en: 'full', pos: 'adj' },
        { id: 'lx_true', en: 'true', pos: 'adj' },
        { id: 'lx_careful', en: 'careful', pos: 'adj' },
        { id: 'lx_easy', en: 'easy', pos: 'adj' },
        { id: 'lx_little', en: 'little', pos: 'adj' },
        { id: 'lx_far', en: 'far', pos: 'adj' },
        { id: 'lx_able', en: 'able', pos: 'adj' },
        { id: 'lx_table', en: 'table', pos: 'n' },
      ],
    })
    const at = (tok) => L.lookup(tok, idx).map((c) => c.itemId)
    for (const [tok, id] of [
      ['simply', 'lx_simple'],
      ['gently', 'lx_gentle'],
      ['comfortably', 'lx_comfortable'],
      ['basically', 'lx_basic'],
      ['fully', 'lx_full'],
      ['truly', 'lx_true'],
      ['carefully', 'lx_careful'],
      ['easily', 'lx_easy'],
      ['simpler', 'lx_simple'],
      ['simplest', 'lx_simple'],
      ['easier', 'lx_easy'],
      ['less', 'lx_little'],
      ['least', 'lx_little'],
      ['further', 'lx_far'],
      ['farther', 'lx_far'],
    ])
      assert.ok(at(tok).includes(id), `${tok} → ${JSON.stringify(at(tok))}, expected ${id}`)
    assert.deepEqual(at('tably'), [], 'a noun takes no -ly')
    assert.deepEqual(at('ably'), ['lx_able'], 'able → ably')
  })
  test('function words never take endings', () => {
    none('as') // not a + s
    hasNot('its', 'sw_it') // its is its own word
    has('its', 'lx_its')
    hasNot('this', 'sw_the')
    hasNot('news', 'lx_new') // adjectives take no -s
  })
  test('no false short stems', () => {
    hasNot('bed', 'sw_a')
    none('sing'.slice(0, 1))
    hasNot('evening', 'lx_even')
  })

  /* ---------------- irregular */
  test('irregular verbs: past and base map to the iv_ item, several senses kept', () => {
    has('went', 'iv_go')
    has('bought', 'iv_buy')
    const left = ids('left')
    assert.ok(left.includes('lx_left') && left.includes('iv_leave'), `left → ${left}`)
    const read = L.lookup('read').filter((c) => c.itemId === 'iv_read')
    assert.equal(read.length, 2, 'read: base and past senses')
    assert.ok(L.lookup('bought').find((c) => c.itemId === 'iv_buy').isPast)
  })
  test('irregular plurals and be / have forms', () => {
    has('children', 'lx_child')
    has('people', 'lx_people')
    has('women', 'lx_woman')
    has('has', 'lx_has')
    has('has', 'sw_have')
    has('was', 'sw_was')
  })
  test('lexicon forms[] are indexed (fixture index)', () => {
    const idx = L.createLemmaIndex({
      lexicon: [{ id: 'lx_child', en: 'child', pos: 'n', zh: '孩子', forms: ['kiddos'] }],
    })
    assert.deepEqual(L.lookup('kiddos', idx).map((c) => c.itemId), ['lx_child'])
    assert.deepEqual(L.lookup('childs', idx).map((c) => c.itemId), ['lx_child'])
  })

  /* ---------------- reader words, phrases */
  test('glossary words (rw_) with inflections', () => {
    has('classes', 'rw_class')
    has('funnier', 'rw_funny')
    has('candles', 'rw_candle')
    has('crowded', 'rw_crowded')
  })
  test('phrases: get up / gets up / went home / watched TV / the US / looks after', () => {
    const phraseOf = (s, word) => L.annotate(s).find((t) => t.norm === word)?.phrase?.candidates.map((c) => c.itemId) || []
    assert.deepEqual(phraseOf('I get up at seven.', 'get'), ['lx_get_up'])
    assert.deepEqual(phraseOf('She gets up early.', 'up'), ['lx_get_up'])
    assert.deepEqual(phraseOf('He went home late.', 'went'), ['lx_go_home'])
    assert.deepEqual(phraseOf('We watched TV.', 'tv'), ['lx_watch_tv'])
    assert.deepEqual(phraseOf('Tom is from the US.', 'us'), ['lx_the_us'])
    // rw_look_after (an S2 story word), and lx_look_after once a lesson teaches it (S3 U2).
    assert.deepEqual(
      phraseOf('Mei looks after the cat.', 'after'),
      [...(C.lexById.lx_look_after ? ['lx_look_after'] : []), 'rw_look_after'],
    )
    assert.deepEqual(phraseOf('I get. Up!', 'get'), [], 'punctuation breaks a phrase')
    assert.deepEqual(phraseOf('Take the bus home.', 'bus'), ['lx_take_the_bus'])
  })

  /* ---------------- S3 phrase entries (type: "phrase", README "M4a additions") */
  const s3Idx = L.createLemmaIndex({
    sightWords: [{ id: 'sw_it', en: 'it' }],
    lexicon: [
      { id: 'lx_find_out', en: 'find out', pos: 'v', type: 'phrase', forms: ['found out'] },
      { id: 'lx_take_a_photo', en: 'take a photo', pos: 'v', type: 'phrase', forms: ['took a photo', 'taken a photo'] },
      { id: 'lx_take_a_day_off', en: 'take a day off', pos: 'v', type: 'phrase', forms: ['took a day off', 'taken a day off'] },
      { id: 'lx_by_the_way', en: 'by the way', pos: 'phrase', type: 'phrase', forms: [] },
      { id: 'lx_look_forward_to', en: 'look forward to', pos: 'v', type: 'phrase', forms: [] },
      { id: 'lx_do_your_best', en: 'do your best', pos: 'v', type: 'phrase', forms: ['did your best', 'done your best'] },
      { id: 'lx_turn_on', en: 'turn on', pos: 'v', type: 'phrase', forms: [] },
      { id: 'lx_put_on', en: 'put on', pos: 'v', type: 'phrase', forms: [] },
      { id: 'lx_back_up', en: 'back up', pos: 'v', type: 'phrase', forms: [] },
      { id: 'lx_get_on', en: 'get on', pos: 'v', type: 'phrase', forms: ['got on'] },
      { id: 'lx_pick_up', en: 'pick up', pos: 'v', type: 'phrase', forms: ['picked up'] },
      { id: 'lx_table', en: 'table', pos: 'n', type: 'word', forms: [] },
    ],
  })
  const s3Phrase = (s, word) => L.annotate(s, s3Idx).find((t) => t.norm === word)?.phrase?.candidates.map((c) => c.itemId) || []
  test('S3 phrases and their forms map in running text', () => {
    assert.deepEqual(s3Phrase('She found out the truth.', 'found'), ['lx_find_out'])
    assert.deepEqual(s3Phrase('She found out the truth.', 'out'), ['lx_find_out'])
    assert.deepEqual(s3Phrase('He finds out later.', 'finds'), ['lx_find_out'])
    assert.deepEqual(s3Phrase('I took a photo of Tofu.', 'photo'), ['lx_take_a_photo'])
    assert.deepEqual(s3Phrase('She takes a photo.', 'a'), ['lx_take_a_photo'])
    assert.deepEqual(s3Phrase('They have taken a photo.', 'taken'), ['lx_take_a_photo'])
    assert.deepEqual(s3Phrase('By the way, are you free?', 'way'), ['lx_by_the_way'])
    assert.deepEqual(s3Phrase('I took a day off.', 'off'), ['lx_take_a_day_off'])
    assert.deepEqual(s3Phrase("I'm looking forward to it.", 'forward'), ['lx_look_forward_to'])
    assert.deepEqual(s3Phrase('By the, way.', 'by'), [], 'punctuation breaks a phrase')
    assert.deepEqual(s3Phrase('We are taking photos.', 'taking'), [], 'take photos is another phrase')
  })
  test('S3 phrases: any possessive for "your", object pronouns inside phrasal verbs', () => {
    assert.deepEqual(s3Phrase('I did my best.', 'my'), ['lx_do_your_best'])
    assert.deepEqual(s3Phrase('She always does her best.', 'does'), ['lx_do_your_best'])
    assert.deepEqual(s3Phrase('Turn it on.', 'turn'), ['lx_turn_on'])
    assert.deepEqual(s3Phrase('Turn it back on, please.', 'on'), ['lx_turn_on'])
    assert.deepEqual(s3Phrase('Back them up today.', 'up'), ['lx_back_up'])
    const toks = L.annotate('Turn it off and turn it back on.', s3Idx)
    assert.equal(toks.find((t) => t.norm === 'it').phrase, undefined, 'the pronoun is not part of the phrase')
    assert.equal(toks.find((t) => t.norm === 'turn').phrase, undefined, 'turn off is not in this index')
    assert.equal(toks.filter((t) => t.norm === 'turn')[1].phrase.text, 'turn it back on', 'text spans the pronoun')
    assert.deepEqual(s3Phrase('Put it on the table.', 'put'), [], 'on + the table is a preposition')
    assert.deepEqual(s3Phrase('Put it on, please.', 'put'), ['lx_put_on'])
    // The particle must end the verb phrase: before a day, a time or a noun it is a preposition.
    assert.deepEqual(s3Phrase('I got it on Monday.', 'got'), [], 'on Monday is a time, not get on')
    assert.deepEqual(s3Phrase('We got them on time.', 'got'), [])
    assert.deepEqual(s3Phrase('Did you get it on sale?', 'get'), [])
    assert.deepEqual(s3Phrase('Put it on there.', 'put'), [])
    assert.deepEqual(s3Phrase("I'll pick you up at the station.", 'pick'), ['lx_pick_up'], 'at starts something new')
    assert.deepEqual(s3Phrase('Pick me up after work.', 'pick'), ['lx_pick_up'])
    assert.ok(!L.itemIdsInText(['I got it on Monday.'], s3Idx).has('lx_get_on'))
    assert.deepEqual(s3Phrase('Turn the big light on.', 'turn'), [], 'only a pronoun, a name or a determiner + one word may stand between')
  })
  test('S3 phrases: a short noun object or a name inside a phrasal verb (M4b)', () => {
    assert.deepEqual(s3Phrase('Turn the light on.', 'turn'), ['lx_turn_on'])
    assert.deepEqual(s3Phrase('Please turn the TV back on.', 'on'), ['lx_turn_on'])
    assert.deepEqual(s3Phrase('Back your files up before you go.', 'up'), ['lx_back_up'])
    assert.deepEqual(s3Phrase('Can you pick Lily up at six?', 'pick'), ['lx_pick_up'])
    assert.deepEqual(s3Phrase('Pick her bag up, please.', 'up'), ['lx_pick_up'], 'her as a determiner')
    assert.deepEqual(s3Phrase('Pick her up after work.', 'pick'), ['lx_pick_up'], 'her as a pronoun')
    assert.deepEqual(s3Phrase('Put your coat on.', 'put'), ['lx_put_on'])
    const toks = L.annotate('Turn the light on.', s3Idx)
    assert.equal(toks.find((t) => t.norm === 'light').phrase, undefined, 'the object is not part of the phrase')
    assert.equal(toks.find((t) => t.norm === 'turn').phrase.text, 'Turn the light on')
    // Still a preposition when something else follows the particle.
    assert.deepEqual(s3Phrase('Put the cake on the table.', 'put'), [])
    assert.deepEqual(s3Phrase('We got the tickets on Friday.', 'got'), [])
    assert.deepEqual(s3Phrase('I got Lily on Monday.', 'got'), [])
    assert.deepEqual(s3Phrase('I get a bus on weekdays.', 'get'), [])
    assert.deepEqual(s3Phrase('Turn the up.', 'turn'), [], 'a determiner needs a word that is not the particle')
  })
  test('three-word phrasal verbs and collocations stay together, with their verb inflected (M4b)', () => {
    const idx = L.createLemmaIndex({
      lexicon: [
        { id: 'lx_run_out_of', en: 'run out of', pos: 'v', type: 'phrase', forms: ['ran out of'] },
        { id: 'lx_cut_down_on', en: 'cut down on', pos: 'v', type: 'phrase', forms: [] },
        { id: 'lx_get_along_with', en: 'get along with', pos: 'v', type: 'phrase', forms: ['got along with'] },
        { id: 'lx_make_a_decision', en: 'make a decision', pos: 'v', type: 'phrase', forms: ['made a decision'] },
        { id: 'lx_turn_up', en: 'turn up', pos: 'v', type: 'phrase', forms: [] },
      ],
    })
    const ph = (s, word) => L.annotate(s, idx).find((t) => t.norm === word)?.phrase?.candidates.map((c) => c.itemId) || []
    assert.deepEqual(ph('We ran out of milk.', 'of'), ['lx_run_out_of'])
    assert.deepEqual(ph("We're running out of time.", 'running'), ['lx_run_out_of'])
    assert.deepEqual(ph('I am cutting down on sugar.', 'cutting'), ['lx_cut_down_on'])
    assert.deepEqual(ph('He cuts down on coffee.', 'on'), ['lx_cut_down_on'])
    assert.deepEqual(ph('Tom gets along with everyone.', 'with'), ['lx_get_along_with'])
    assert.deepEqual(ph('We made a decision.', 'decision'), ['lx_make_a_decision'])
    assert.deepEqual(ph('Turn the music up, please.', 'up'), ['lx_turn_up'])
    assert.deepEqual(ph('We ran out.', 'ran'), [], 'not the whole phrase')
  })
  test('S3 phrase words in a text are not new words', () => {
    const unknown = (s) =>
      L.annotate(s, s3Idx)
        .filter((t) => t.type === 'word' && !L.tokenCandidates(t).length)
        .map((t) => t.norm)
    assert.deepEqual(unknown('By the way, I found out. I took a day off.'), ['i', 'i'])
    assert.equal(L.countWordsForItems(['I took a photo. She takes a photo.'], new Set(['lx_take_a_photo']), s3Idx), 2)
    assert.ok(L.itemIdsInText(['Turn it on.'], s3Idx).has('sw_it'), 'the pronoun keeps its own item')
  })

  test('every S3 phrase entry and each of its forms is found as that phrase (site index)', () => {
    for (const w of C.s3Lexicon.filter((x) => x.type === 'phrase' && /\s/.test(String(x.en).trim()))) {
      for (const text of [w.en, ...(w.forms || [])]) {
        const words = L.annotate(`${text}.`).filter((t) => t.type === 'word')
        const ok = words.every((t) => (t.phrase?.candidates || []).some((c) => c.itemId === w.id))
        assert.ok(ok, `"${text}" (${w.id}) → ${words.map((t) => `${t.norm}:${(t.phrase?.candidates || []).map((c) => c.itemId)}`).join(' ')}`)
      }
    }
  })

  test('inside a phrase, a word keeps only its exact readings', () => {
    const living = L.itemIdsInText(['We sit in the living room.'])
    assert.ok(living.has('lx_living_room'))
    assert.ok(!living.has('lx_live'), 'living room is not the verb live')
    const has2 = L.itemIdsInText(['She has breakfast at seven.'])
    assert.ok(has2.has('lx_have_breakfast'))
    assert.ok(!has2.has('iv_have') && !has2.has('sw_have'), `has breakfast → ${[...has2]}`)
    assert.ok(L.itemIdsInText(['She has a cat.']).has('sw_have'), 'outside a phrase has → have stays')
    assert.equal(L.countWordsForItems(['He has a dog. She has a cat.'], new Set(['lx_has', 'sw_have', 'iv_have'])), 1)
  })

  /* ---------------- real readers */
  test('every S1 reader / S2 story glossary word is found in its text as an rw_ item', () => {
    const rid = (en) => `rw_${en.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`
    for (const r of Object.values(C.allReadersById)) {
      const found = L.itemIdsInText(r.sentences)
      for (const g of r.glossary || []) assert.ok(found.has(rid(g.en)), `${r.id}: glossary "${g.en}" not found in the text`)
    }
  })
  test('most words of the S1 readers match something', () => {
    let total = 0
    let hit = 0
    const misses = new Map()
    for (const r of C.s1Readers) {
      for (const s of r.sentences) {
        for (const t of L.annotate(s.en)) {
          if (t.type !== 'word' || /^\d/.test(t.norm)) continue
          total += 1
          if (L.tokenCandidates(t).length) hit += 1
          else misses.set(t.norm, (misses.get(t.norm) || 0) + 1)
        }
      }
    }
    const share = hit / total
    if (process.env.VERBOSE) console.log(`S1 reader coverage ${(share * 100).toFixed(1)}%`, [...misses].sort((a, b) => b[1] - a[1]))
    assert.ok(share > 0.8, `coverage ${share}`)
  })

  /* ---------------- readers.js: exposure, unlock */
  const S = await server.ssrLoadModule('/src/lib/storage.js')
  const R = await server.ssrLoadModule('/src/lib/readers.js')
  const srs = await server.ssrLoadModule('/src/lib/srs.js')
  test('completeReader records one exposure per enrolled item, once per reading', () => {
    const r = C.s1Readers[0]
    S.update((s) => {
      s.progress.tests.test_s0 = { passedAt: '2026-01-01' }
      s.progress.lessons[r.afterLessonId] = { status: 'done' }
    })
    assert.equal(R.readerStatus(r.id), 'open')
    const inText = [...L.itemIdsInText(r.sentences)]
    const enrolled = inText.filter((id) => /^(lx|sw)_/.test(id)).slice(0, 3)
    const { kind } = C.itemById(enrolled[0])
    for (const id of enrolled) srs.enroll({ itemId: id, kind: C.itemById(id).kind, faces: C.FACES[C.itemById(id).kind] })
    assert.ok(kind)
    const res = R.completeReader(r.id, { score: 1 })
    assert.deepEqual([...res.exposed].sort(), [...enrolled].sort())
    for (const id of enrolled) assert.equal(S.getState().exposure[id], 1)
    R.completeReader(r.id, { score: 1, countExposure: false })
    for (const id of enrolled) assert.equal(S.getState().exposure[id], 1)
    R.completeReader(r.id, { score: 0.5 })
    for (const id of enrolled) assert.equal(S.getState().exposure[id], 2)
    assert.equal(S.getState().progress.readers[r.id].score, 1)
    const notEnrolled = inText.find((id) => !enrolled.includes(id))
    if (notEnrolled) assert.equal(S.getState().exposure[notEnrolled], undefined)
  })
  test('S2 stories need S2 and their lesson; readersForUnit stays S1 by default', () => {
    for (const st of C.s2Stories) {
      const p = { tests: {}, lessons: { [st.afterLessonId]: { status: 'done' } }, readers: {} }
      assert.equal(R.readerStatus(st.id, p), 'locked')
      p.tests.test_s1 = { passedAt: 'x' }
      assert.equal(R.readerStatus(st.id, p), 'open')
    }
    assert.ok(R.readersForUnit(1).every((r) => r.stage !== 2 && r.id.startsWith('s1-')))
    assert.equal(R.readerAfterLesson('nope'), null)
  })
} finally {
  await server.close()
}

console.log(`${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
