// Tests for src/lib/roleplay.js: the speech-recognition matcher (content/README.md "M4a additions >
// Role-play page"), learner lines, choose-the-line options and progress.roleplay.
// Run: node src/lib/roleplay.test.mjs   (loads the modules through Vite's SSR loader; no port is opened).
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  key: (i) => [...mem.keys()][i] ?? null,
  get length() {
    return mem.size
  },
  clear: () => mem.clear(),
}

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
    console.error(`FAIL ${name}\n  ${String(e.stack || e.message).split('\n').slice(0, 6).join('\n  ')}`)
  }
}

// A small S3-style lesson: Lee (A, the learner) books a hotel room.
const lesson = {
  id: 's3-test-l1',
  stage: 3,
  unit: 1,
  roleplay: { learner: 'A', sceneZh: '你是 Lee，打电话到酒店订房间。', goalsZh: ['说清楚住几晚', '问价格'] },
  dialogue: {
    titleZh: '打电话订房间',
    lines: [
      { speaker: 'B', name: 'Clerk', en: 'Good morning, Park Hotel. How can I help you?', zh: '早上好，公园酒店。有什么可以帮您？' },
      {
        speaker: 'A', name: 'Lee', en: "Hi. I'd like to book a room for two nights, please.", zh: '你好，我想订一个房间，住两晚。',
        alts: ['Hello. Can I book a room for two nights, please?'],
        choices: [
          { en: "Hi. I'd like to book a room for two nights, please.", level: 'good', noteZh: '礼貌。' },
          { en: 'Give me a room. Two nights.', level: 'blunt', noteZh: '像命令。' },
          { en: 'I booked a room two nights ago.', level: 'wrong', noteZh: '意思变了。' },
        ],
      },
      { speaker: 'B', name: 'Clerk', en: 'Sure. When are you arriving?', zh: '好的。您哪天到？' },
      { speaker: 'A', name: 'Lee', en: "I'm arriving on Friday, the 21st.", zh: '我 21 号周五到。' },
      { speaker: 'B', name: 'Clerk', en: 'OK. A double room is $80 a night.', zh: '好的。双人间一晚 80 美元。' },
      { speaker: 'A', name: 'Lee', en: "That's fine. Does it include breakfast?", zh: '可以。含早餐吗？' },
      { speaker: 'B', name: 'Clerk', en: "Yes, it does. Breakfast is from seven to ten o'clock.", zh: '含的。早餐时间是七点到十点。' },
      { speaker: 'A', name: 'Lee', en: "Great. I don't need a car park.", zh: '好。我不需要停车位。' },
    ],
  },
}

try {
  const R = await server.ssrLoadModule('/src/lib/roleplay.js')
  const S = await server.ssrLoadModule('/src/lib/storage.js')
  const { matchSpoken, matchKeys } = R

  const ok = (heard, expected, msg) => {
    const r = matchSpoken(heard, expected)
    assert.equal(r.ok, true, `${msg || heard}: expected accepted, score ${r.score}`)
    return r
  }
  const no = (heard, expected, msg) => {
    const r = matchSpoken(heard, expected)
    assert.equal(r.ok, false, `${msg || heard}: expected not accepted, score ${r.score}`)
    return r
  }

  test('contractions both ways', () => {
    ok("I would like to book a room for two nights please", ["I'd like to book a room for two nights, please."])
    ok("I'd like to book a room for 2 nights please", ["I'd like to book a room for two nights, please."])
    ok('I am arriving on Friday the 21st', ["I'm arriving on Friday, the 21st."])
    ok("I'm arriving on Friday the twenty first", ["I'm arriving on Friday, the 21st."])
    ok('I do not need a car park', ["Great. I don't need a car park."].map((s) => s.replace('Great. ', '')))
    ok("it's eighty dollars a night", ['It is $80 a night.'])
    ok('that is fine does it include breakfast', ["That's fine. Does it include breakfast?"])
    ok("we're leaving on Sunday", ['We are leaving on Sunday.'])
    ok('I cannot come on Monday', ["I can't come on Monday."])
    ok("I won't be late", ['I will not be late.'])
    ok("let's meet at the station", ['Let us meet at the station.'])
    assert.deepEqual(matchKeys("I'm"), matchKeys('I am'))
    assert.deepEqual(matchKeys("don't"), matchKeys('do not'))
    assert.deepEqual(matchKeys("I'd"), matchKeys('I would'))
    assert.deepEqual(matchKeys("it's"), matchKeys('it is'))
    assert.deepEqual(matchKeys("they've"), matchKeys('they have'))
    assert.deepEqual(matchKeys("you'll"), matchKeys('you will'))
    assert.deepEqual(matchKeys("Anna's car"), ["anna's", 'car']) // possessive stays
  })

  test('numbers, times and prices as words or digits', () => {
    ok('the room is 80 dollars a night', ['The room is eighty dollars a night.'])
    ok('the room is eighty dollars a night', ['The room is $80 a night.'])
    ok('see you at 7:30', ['See you at seven thirty.'])
    ok('see you at seven', ["See you at 7 o'clock."])
    ok('see you at 7:00', ["See you at seven o'clock."])
    ok('my flight is at 3 p.m.', ['My flight is at three pm.'])
    ok('my flight is at 3 PM', ['My flight is at 3pm.'])
    ok('I need it for 25 people', ['I need it for twenty-five people.'])
    ok('it costs 120 dollars', ['It costs one hundred and twenty dollars.'])
    ok('it is on the second floor', ['It is on the 2nd floor.'])
    assert.deepEqual(matchKeys('twenty-five'), ['25'])
    assert.deepEqual(matchKeys('$12.50'), ['12', 'dollars', '50'])
    assert.deepEqual(matchKeys('1,200'), ['1200'])
  })

  test('punctuation, case, spelling variants, homophones, fillers', () => {
    ok('ok see you then', ['Okay. See you then!'])
    ok('alright thanks', ['All right, thanks.'])
    ok("I'd like to check-in please", ["I'd like to check in, please."])
    ok('can I send you an e-mail', ['Can I send you an email?'])
    ok('I would like 2 tickets to', ['I would like two tickets, too.'])
    ok('is this seat for you', ['Is this seat four you?'].map((s) => s.replace('four', 'for')))
    const r = ok("um I'd like a uh single room", ["I'd like a single room."])
    assert.equal(r.diff.tokens.some((t) => t.status === 'extra'), false, 'fillers are not shown as extra words')
    ok('  HOW MUCH IS IT PER NIGHT  ', ['How much is it per night?'])
  })

  test('80% threshold: realistic misrecognitions', () => {
    // one word misheard in a long line: 10/11
    ok("I'd like to book a room for two knights please", ["I'd like to book a room for two nights, please."])
    // "a view" heard as "a few": 7/8
    ok('do you have a room with a few', ['Do you have a room with a view?'])
    // a missing "please": 10/11
    ok('I would like to book a room for two nights', ["I'd like to book a room for two nights, please."])
    // word order slip, 5/6 in order
    ok('how much it is per night', ['How much is it per night?'])
    // too little of the line
    no('I like book room', ["I'd like to book a room for two nights, please."])
    no('book room two night', ["I'd like to book a room for two nights, please."])
    no('', ['Yes, please.'])
    no('yes', ['Yes, please.'])
    ok('yes please', ['Yes, please.'])
    // 3 of 4 is below 0.8
    no('does include breakfast', ['Does it include breakfast?'])
    // a different line altogether
    no('what time is breakfast', ['Does it include breakfast?'])
  })

  test('alternatives and several recognition results', () => {
    const r = ok('hello can I book a room for two nights please', [
      "Hi. I'd like to book a room for two nights, please.",
      'Hello. Can I book a room for two nights, please?',
    ])
    assert.equal(r.bestIndex, 1)
    assert.equal(r.best, 'Hello. Can I book a room for two nights, please?')
    assert.equal(r.diff.correct, true)
    // The second recognition alternative is the right one.
    const r2 = ok(['does it include breakfast'.replace('include', 'in clued'), 'does it include breakfast'], [
      'Does it include breakfast?',
    ])
    assert.equal(r2.heard, 'does it include breakfast')
    assert.equal(r2.score, 1)
  })

  test('diff against the closest line, in wordDiff shape', () => {
    const r = no('I going to stay for 3 night', ["I'm going to stay for three nights in Paris."])
    const statuses = r.diff.tokens.map((t) => `${t.status}:${t.word}`)
    assert.deepEqual(statuses, [
      'ok:I',
      'missing:am',
      'ok:going',
      'ok:to',
      'ok:stay',
      'ok:for',
      'ok:3',
      'wrong:night',
      'missing:in',
      'missing:Paris',
    ])
    assert.equal(r.diff.correct, false)
    // contractions on either side do not show up as differences
    const r2 = ok('I am going to stay', ["I'm going to stay."])
    assert.equal(r2.diff.correct, true)
    assert.deepEqual(r2.diff.tokens.map((t) => t.word), ['I', 'am', 'going', 'to', 'stay'])
    const r3 = ok("I'm going to stay", ['I am going to stay.'])
    assert.equal(r3.diff.correct, true)
    assert.deepEqual(r3.diff.tokens.map((t) => t.word), ["I'm", 'going', 'to', 'stay'])
  })

  test('a transcript that turns the meaning around is not accepted', () => {
    // A not / never missing or added (dropping "not" flips the line).
    const late = ['Sounds good. I won\'t be late!', 'Sounds good. See you tomorrow!', "Great. I won't be late!"]
    let r = no('Sounds good. I will be late', late)
    assert.equal(r.reason, 'negation')
    ok('sounds good I will not be late', late)
    ok('sounds good see you tomorrow', late)
    r = no("I'm sure yet", ["I'm not sure yet."])
    assert.equal(r.reason, 'negation')
    no("Great. I don't need a car park.".replace("don't ", ''), ["Great. I don't need a car park."])
    // A person word swapped (the line's own 'wrong' choice is "It's up to me.").
    const upTo = ["It's up to you. Four works for me.", "It's up to you. Four o'clock works for me.", "It's up to you. Four is OK."]
    r = matchSpoken("It's up to me. Four works for me.", upTo, { avoid: ['You decide.', "It's up to me."] })
    assert.equal(r.ok, false)
    assert.equal(r.reason, 'person')
    ok("it's up to you four works for me", upTo)
    // The line's blunt / wrong appropriateness choice, said with the line's words around it.
    const promise = ["I won't. I promise.", "I won't tell her. I promise.", "I won't tell Mia. I promise."]
    const avoid = ['OK, OK.', "I don't tell."]
    r = matchSpoken("I don't tell. I promise.", promise, { avoid })
    assert.equal(r.ok, false)
    assert.ok(r.reason, 'rejected for its meaning')
    assert.equal(matchSpoken("I won't. I promise.", promise, { avoid }).ok, true)
    assert.equal(matchSpoken("I won't tell her I promise", promise, { avoid }).ok, true)
    // A good line that contains a shorter avoided one is still the good line.
    assert.equal(
      matchSpoken('Yes I am going to visit my parents', ["Yes. I'm going to visit my parents."], { avoid: ['Visit parents.', 'I visited my parents last weekend.'] }).ok,
      true,
    )
  })

  test('learnerLines: own side has alts and choices, the swapped side has neither', () => {
    const a = R.learnerLines(lesson)
    assert.deepEqual(a.map((t) => t.index), [1, 3, 5, 7])
    assert.equal(a[0].alts.length, 1)
    assert.equal(a[0].choices.length, 3)
    assert.equal(a[1].choices, null)
    const b = R.learnerLines(lesson, 'B')
    assert.deepEqual(b.map((t) => t.index), [0, 2, 4, 6])
    assert.ok(b.every((t) => t.alts.length === 0 && t.choices === null))
    assert.equal(R.defaultSide(lesson), 'A')
    assert.equal(R.otherSide(lesson, 'A'), 'B')
    assert.deepEqual(R.roleplaySpeakers(lesson), [
      { speaker: 'B', name: 'Clerk' },
      { speaker: 'A', name: 'Lee' },
    ])
    assert.equal(R.hasRoleplay(lesson), true)
    assert.equal(R.hasRoleplay({ ...lesson, roleplay: undefined }), false)
  })

  test('lineOptions: 3 distinct options, one right, stable per seed', () => {
    for (const [side, idx] of [['A', 3], ['A', 5], ['A', 1], ['B', 4], ['B', 0]]) {
      const opts = R.lineOptions(lesson, side, idx, 0)
      assert.equal(opts.length, 3, `${side}${idx}`)
      assert.equal(opts.filter((o) => o.right).length, 1)
      assert.equal(opts.find((o) => o.right).en, lesson.dialogue.lines[idx].en)
      assert.equal(new Set(opts.map((o) => matchKeys(o.en).join(' '))).size, 3)
      assert.deepEqual(R.lineOptions(lesson, side, idx, 0), opts, 'same seed, same order')
    }
    // The alt of line 1 is never offered as a "wrong" option.
    const o1 = R.lineOptions(lesson, 'A', 1, 0)
    assert.ok(!o1.some((o) => !o.right && o.en.startsWith('Hello. Can I book')))
    // Line 3's distractors: Lee's other lines first, nearest first.
    const o3 = R.lineOptions(lesson, 'A', 3, 0).filter((o) => !o.right).map((o) => o.en)
    assert.deepEqual(o3.sort(), [lesson.dialogue.lines[1].en, lesson.dialogue.lines[5].en].sort())
  })

  test('recordRoleplay / roleplayStatus', () => {
    const id = 's3-test-l1'
    assert.deepEqual(R.roleplayStatus(id), { done: false, doneAt: null, best: null, last: null, mode: null })
    const before = Object.values(S.getState().log).reduce((n, d) => n + d.minutes, 0)
    R.recordRoleplay(id, { score: 0.75, mode: 'speech', minutes: 6 })
    let st = R.roleplayStatus(id)
    assert.equal(st.done, true)
    assert.equal(st.best, 0.75)
    assert.equal(st.last, 0.75)
    assert.equal(st.mode, 'speech')
    const doneAt = st.doneAt
    R.recordRoleplay(id, { score: 0.5, mode: 'choose', minutes: 999 })
    st = R.roleplayStatus(id)
    assert.equal(st.best, 0.75)
    assert.equal(st.last, 0.5)
    assert.equal(st.mode, 'choose')
    assert.equal(st.doneAt, doneAt, 'doneAt is the first finish')
    const after = Object.values(S.getState().log).reduce((n, d) => n + d.minutes, 0)
    assert.equal(after - before, 6 + R.MAX_RUN_MINUTES, 'minutes logged, one run capped')
    const saved = JSON.parse(localStorage.getItem(S.STORAGE_KEY))
    assert.deepEqual(Object.keys(saved.progress.roleplay[id]).sort(), ['best', 'doneAt', 'last', 'mode'])
    // A swapped-role run logs its minutes but leaves the record of the learner's own role alone.
    R.recordRoleplay(id, { score: 1, mode: 'speech', minutes: 2, swapped: true })
    st = R.roleplayStatus(id)
    assert.equal(st.best, 0.75)
    assert.equal(st.last, 0.5)
    assert.equal(st.mode, 'choose')
    const afterSwap = Object.values(S.getState().log).reduce((n, d) => n + d.minutes, 0)
    assert.equal(afterSwap - after, 2)
  })

  test('isRoleplayUnlocked: S3 lessons need S3 open', () => {
    const p = { lessons: {}, tests: {}, roleplay: {} }
    assert.equal(R.isRoleplayUnlocked('s3-u1-l1', p), false)
    assert.equal(R.isRoleplayUnlocked('s3-u1-l1', { ...p, lessons: { 's3-u1-l1': { status: 'started' } } }), true)
  })
} finally {
  await server.close()
}

console.log(`${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
