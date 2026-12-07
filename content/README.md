# Content format (M1 / Stage S0)

All learner content is authored by this project (no copied textbook text). UI notes are in
Simplified Chinese; English stays English. IPA is **General American**, written with
Cambridge-style length marks (`/ʃiːp/`, `/hɑːt/`); British variants go in `ipaAlt`.

**IDs are permanent.** Once published an `id` is never renamed or reused. Every id must be
listed in `id-manifest.json`. A retired id stays in `ids` and gets an entry in `redirects`
(`"old_id": "new_id"`). Run `npm run check:content` after editing content; it checks
cross-references, segments, ids and the manifest. `node scripts/check-content.mjs --write-manifest`
appends newly added ids to the manifest.

Audio paths are relative to `public/audio/`. A path only plays if it is listed in
`audio-manifest.json`; otherwise the app speaks the item's TTS fallback and shows a badge.
Recordings are tracked in `docs/audio-credits.md`; sources are configured in `audio-sources.json`
and fetched with `npm run fetch:audio` (Wikimedia Commons + Feed the Monster isolated sounds).

## letters.json — 26 entries, A–Z order

```json
{
  "id": "letter_a",
  "upper": "A", "lower": "a",
  "name": "A",                     // what TTS says to read the letter name
  "nameIpa": "/eɪ/",
  "sound": "/æ/",                  // main letter sound (short vowel / consonant sound)
  "soundPhonemeId": "ph_ae",       // → phonemes.json
  "example": { "en": "apple", "zh": "苹果", "ipa": "/ˈæpəl/" },
  "pinyinNote": "拼音 a 张嘴读「啊」，英语字母音 /æ/ 嘴角向两边拉开，介于「啊」和「诶」之间。",
  "mouthTip": "下巴放低，嘴角往两边拉。",
  "confusable": ["e"],            // optional, lowercase letters often mixed up
  "audioName": "letters/name/a.mp3",
  "audioSound": "sounds/ae.wav"        // isolated sound of soundPhonemeId (Feed the Monster)
}
```

## phonemes.json — the phonemes S0 uses (vowels, consonants, digraph sounds)

```json
{
  "id": "ph_ae", "ipa": "/æ/", "ipaAlt": null,
  "type": "vowel" | "consonant",
  "key": true,                    // one of the 8 S0 key symbols: æ ɪ iː ʌ θ ð v ʃ
  "example": "cat",
  "mouthTip": "…",
  "chineseTrap": "…",             // optional: typical Chinese-speaker substitution
  "audio": "sounds/ae.wav"           // sounds/<key>.wav = isolated sound; phonemes/<key>.mp3 = Commons IPA sample
}
```

## phonics/pNN.json — 12 lessons, p01 … p12

```json
{
  "id": "p01", "order": 1, "layer": 1,
  "titleZh": "短元音 a /æ/：-at 和 -an",
  "titleEn": "Short a",
  "ruleZh": "一两句中文说明本课规则",
  "focusPhonemes": ["ph_ae"],
  "graphemes": [{ "g": "a", "phonemeId": "ph_ae" }],
  "words": [
    {
      "id": "w_cat", "en": "cat", "zh": "猫", "ipa": "/kæt/",
      "segments": [
        { "g": "c", "phonemeId": "ph_k" },
        { "g": "a", "phonemeId": "ph_ae" },
        { "g": "t", "phonemeId": "ph_t" }
      ],
      "audio": "words/cat.mp3",
      "blendAudio": "phonics/blend/cat.mp3"
    }
  ],
  "families": [{ "rime": "-at", "wordIds": ["w_cat", "w_hat"] }],
  "exercises": [
    { "type": "spellTiles", "wordId": "w_cat", "distractors": ["e", "o"] },
    { "type": "listenPick", "wordId": "w_cat", "optionIds": ["w_cat", "w_cut", "w_cot"] }
  ],
  "tipZh": "optional pronunciation tip for Chinese speakers"
}
```

Word ids are global (`w_<word>`); a word appears in exactly one lesson's `words`, but other
lessons may reference it in `optionIds`. ~8 new words per lesson.

## pairs.json — core minimal pairs (10 + they/day for /ð/)

```json
{
  "id": "pair_ship_sheep",
  "focusZh": "短 /ɪ/ 和长 /iː/",
  "contrastZh": "sheep 的元音更长、嘴角更扁；ship 短而放松。",
  "a": { "en": "ship", "zh": "船", "ipa": "/ʃɪp/", "audio": "pairs/ship.mp3" },
  "b": { "en": "sheep", "zh": "绵羊", "ipa": "/ʃiːp/", "audio": "pairs/sheep.mp3" }
}
```

## chunks.json — ~40 survival chunks in 6 scenes

```json
{
  "id": "ch_thank_you", "scene": "polite", "en": "Thank you.", "zh": "谢谢。",
  "say": null, "noteZh": "optional usage note", "audio": "chunks/thank_you.mp3"
}
```

Scenes: `greet` 问候告别 · `intro` 自我介绍 · `polite` 礼貌用语 · `numbers` 数字 0–20 ·
`rescue` 救命句 · `yesno` 是/否/好的.

---

# M2a additions (Stage S1 pilot)

## sight-words.json — 30 S0 sight words (`sw_` ids)

```json
{
  "id": "sw_the", "en": "the", "ipa": "/ðə/", "ipaAlt": null,
  "zh": "这个；那个（特指）", "noteZh": "元音前读 /ði/。",
  "example": { "en": "The cat is big.", "zh": "这只猫很大。" },
  "audio": "words/the.mp3"
}
```

## s1/lexicon/uN.json — S1 words, one array per unit (`lx_` ids, one entry per sense)

```json
{
  "id": "lx_name", "en": "name", "pos": "n", "zh": "名字", "ipa": "/neɪm/", "ipaAlt": null,
  "say": null, "audio": "words/name.mp3", "lessonId": "s1-u1-l1", "theme": "personal"
}
```

## s1/chunks/uN.json — S1 chunks, one array per unit (`ch_` ids, same shape as chunks.json plus `lessonId`)

```json
{ "id": "ch_whats_your_name", "en": "What's your name?", "zh": "你叫什么名字？", "say": null,
  "noteZh": null, "audio": "chunks/whats_your_name.mp3", "lessonId": "s1-u1-l1" }
```

## s1/lessons/uU-lL.json — standard lessons (id `s1-uU-lL`)

```json
{
  "id": "s1-u1-l1", "stage": 1, "unit": 1, "order": 1,
  "titleZh": "认识新朋友", "titleEn": "Nice to meet you",
  "canDo": ["我能说出自己的名字，并问别人叫什么。"],
  "dialogue": {
    "titleZh": "在语言交换活动上",
    "lines": [ { "speaker": "A", "name": "Lee", "en": "Hi, I'm Lee.", "zh": "你好，我是 Lee。", "say": null } ]
  },
  "newItems": { "A": ["lx_name", "ch_whats_your_name"], "B": ["lx_teacher"] },
  "grammarCardId": "g_be_present",
  "pron": { "titleZh": "陈述句降调", "pointsZh": ["…"], "examples": [ { "en": "I'm Lee.", "ipa": null } ] },
  "exercises": [ { "id": "s1-u1-l1-e1", "day": "A", "type": "choice", "...": "see below" } ],
  "reader": { "titleEn": "My name is Lee", "titleZh": "我叫 Lee", "sentences": [ { "en": "…", "zh": "…" } ] },
  "output": {
    "promptZh": "写 3 句话介绍你自己。", "templates": ["Hi, I'm ___.", "I'm from ___."],
    "checklistZh": ["句首大写", "用了 I'm"],
    "anchors": {
      "fail": { "en": "…", "noteZh": "…" },
      "pass": { "en": "…", "noteZh": "…" },
      "good": { "en": "…", "noteZh": "…" }
    }
  }
}
```

Lesson flow (LessonPlayer): **A 日** 对话（只听 → 中文提示 → 原文）→ newItems.A → day A 练习；
**B 日** newItems.B → 语法卡 → 发音点 → day B 练习；**C 日** 读物 → day C 练习（含听写）→ 输出 → 小结。
≤16 new items per lesson, ≤8 per day.

### Exercise types (`exercises[]`, every one has `id`, `day`, `type`, optional `explainZh`, `tag`)

| type | fields |
|---|---|
| `choice` | `prompt`, `promptAudio?` (`{ text, say? }`), `options: string[]`, `answer` (index) |
| `cloze` | `sentence` with one `___`, `answers: string[]` (accepted), `options?: string[]` (tap mode; otherwise typed), `hintZh?` |
| `builder` | `zh`, `words: string[]` in correct order, `extra?: string[]` (distractors), `alternatives?: string[]` (other accepted full sentences) |
| `matching` | `promptZh`, `pairs: [{ left, right }]` (3–5) |
| `dictation` | `text`, `say?`, `hintZh?` — listen and type; compared word by word |
| `listenPick` | `itemId` (lx_/ch_), `optionIds: string[]` — hear the item, pick its meaning |

## grammar/g_*.json — grammar cards

```json
{
  "id": "g_be_present", "stage": 1, "titleZh": "be 动词：am / is / are", "titleEn": "be: am, is, are",
  "explainZh": ["…", "…", "…"],
  "table": { "head": ["主语", "be"], "rows": [["I", "am"], ["he / she / it", "is"]] },
  "examples": [ { "en": "I am a teacher.", "zh": "我是老师。" } ],
  "pitfallZh": "中文「我是」后面直接接形容词时，英语也要 be：She is busy.",
  "quick": [ { "type": "choice", "prompt": "She ___ my sister.", "options": ["am", "is", "are"], "answer": 1 } ]
}
```

## tests/s0.json — S0 gate

Sections draw questions from content at run time (no fixed items): `letter-sound`, `phonics`,
`pairs`, `chunk-meaning`. `passTotal` overall and `passSub` per section; failed → targeted review,
retest after `retestDays`; after `softUnlock.fails` fails and `softUnlock.days` days the learner may
continue anyway (with a reminder).

---

# M2b additions (rest of Stage S1)

Syllabus, unit vocabulary split and reader slots: **content/s1/SYLLABUS.md**.

Lexicon conventions (all units):
- `id`: `lx_` + lowercase English with `_` for spaces/punctuation (`lx_get_up`, `lx_twenty_one`); a second sense of the same word gets a suffix (`lx_watch_v`).
- `ipa`: US (Cambridge US style, keep length marks: /ʃiːp/, /hɑːt/); `ipaAlt`: UK when it differs, else `null`.
- `audio`: `words/<en as written>.mp3` for single words (case kept: `words/Monday.mp3`); `null` for multi-word entries. A missing file falls back to TTS.
- `say`: required for numbers written as digits, prices, times and abbreviations (`"$3.50"` → `"three fifty"`, `"7:45"` → `"seven forty-five"`).
- `theme`: one of `personal country job family number time object room place-prep pet adjective action hobby frequency food drink shopping clothes color body health ability town direction`.

## s1/readers/rNN.json — graded readers (id `s1-rNN`)

```json
{
  "id": "s1-r01", "stage": 1, "unit": 1, "order": 1, "afterLessonId": "s1-u1-l2",
  "titleEn": "Friends from three countries", "titleZh": "来自三个国家的朋友",
  "sentences": [ { "en": "Lee is from China.", "zh": "Lee 来自中国。", "say": null } ],
  "glossary": [ { "en": "language", "zh": "语言", "ipa": "/ˈlæŋɡwɪdʒ/", "noteZh": null } ],
  "questions": [
    { "id": "s1-r01-q1", "prompt": "Where is Lee from?", "options": ["China", "Canada", "the US"], "answer": 0, "explainZh": "第一句：Lee is from China." }
  ]
}
```

- 50–80 words in `sentences` (counted as whitespace tokens of `en`). `glossary`: 4–8 new words; each must appear in the text (any inflected form is fine). Glossary words are for recognition only: they are **not** SRS items and **not** in the lexicon.
- `questions`: exactly 3 choice questions (2–4 options, `answer` = index), answerable from the text.
- A reader unlocks when `afterLessonId` is done (all three days). Progress: `progress.readers[id] = { doneAt, score }` (score 0..1 from the questions).

## tests/s1.json — S1 gate config

Same shape as tests/s0.json. Sections and the skill each one draws from:

| section | skill | draws from | scoring |
|---|---|---|---|
| `vocab` (30) | `vocab` | ~20 listen-pick (hear an S1 lex/chunk item, pick its Chinese meaning) + ~10 typed spelling (see Chinese, type a single-word lex item) | 1 per question |
| `grammar-core` (15, passSub 0.7) | `grammar` | `bank.grammar` items whose `tag` is in the section's `tags` | 1 per question |
| `grammar` (15) | `grammar` | likewise | 1 per question |
| `listening` (10) | `listening` | `bank.listening` | 1 per question |
| `reading` (5) | `reading` | one random `bank.reading` passage with its 5 questions | 1 per question |
| `writing` (5) | `writing` | `bank.writing`: the learner writes 5 sentences | 1 per sentence that passes the mechanical check (lib/writingCheck.js); the self-assessment against the 3 anchors is recorded but not scored |

Total = points / max points over all scored questions; pass when total ≥ `passTotal` and every `passSub` is met.
`tagCards` maps a grammar tag to grammar card ids, so a failed attempt can link to the cards to review
(`{ "be": ["g_be_present", "g_be_questions"], ... }`).

## tests/s1-bank.json — S1 gate question bank (not a test config)

```json
{
  "grammar": [
    { "id": "s1g-001", "tag": "be", "type": "choice", "prompt": "My parents ___ teachers.", "options": ["is", "are", "am"], "answer": 1, "explainZh": "parents 是复数，用 are。" },
    { "id": "s1g-002", "tag": "third-person-s", "type": "cloze", "sentence": "She ___ (work) in a hospital.", "answers": ["works"], "explainZh": "she 后面动词加 -s。" }
  ],
  "listening": [
    { "id": "s1l-001", "tag": "price", "text": "It's $4.20.", "say": "It's four twenty.", "promptZh": "多少钱？", "options": ["$4.20", "$4.12", "$14.20"], "answer": 0 }
  ],
  "reading": [
    { "id": "s1rd-1", "titleEn": "…", "sentences": [ { "en": "…", "zh": "…" } ],
      "questions": [ { "id": "s1rd-1-q1", "prompt": "…", "options": ["…"], "answer": 0 } ] }
  ],
  "writing": {
    "promptZh": "写 5 句话介绍你自己：名字、国家和城市、工作、家人、爱好。",
    "checklistZh": ["每句句首大写", "I 永远大写", "用了 be 动词和至少一个三单 -s"],
    "anchors": { "fail": { "en": "…", "noteZh": "…" }, "pass": { "en": "…", "noteZh": "…" }, "good": { "en": "…", "noteZh": "…" } }
  }
}
```

- Grammar tags: `be`, `third-person-s`, `do-does`, `there-be`, `can`, `a-an`, `plural`, `this-that`, `have-has`, `wh`, `prep`, `imperative`.
- Pool sizes (≥ 3× what one attempt draws): grammar `be` + `third-person-s` ≥ 45, the other tags together ≥ 45; listening ≥ 30 (tags `number`, `price`, `time`, `personal`); reading ≥ 3 passages of 70–90 words with exactly 5 questions each.
- Listening `text` is shown after answering; `say` is what TTS reads (required for digits, prices, times).
- `cloze` answers are compared case-insensitively after trimming and normalizing full-width punctuation.

---

# M3a additions (Stage S2 framework + pilot)

Syllabus, unit vocabulary split, story arc and story slots: **content/s2/SYLLABUS.md**.
S2 opens when `progress.tests.test_s1` has `passedAt` or `softUnlocked`.

## s2/lessons/uU-lL.json — S2 standard lessons (id `s2-uU-lL`, `stage: 2`)

Same schema and A/B/C flow as S1 lessons (see "M2a additions"), with these differences:
- `order` runs 1..28 within S2. ≤16 new items per lesson (≤8 per day), about 12 words + 4 chunks.
- New items may also be irregular verbs (`iv_` ids) once the syllabus reaches the past tense.
- Chinese scaffolding: dialogue and reader `zh` stay (S2 hides them by default in the UI; the learner can open them).
- New exercise type `transform` (below). Each S2 lesson has at least 2 transform exercises on day B or C.

### Exercise type `transform`

```json
{ "id": "s2-u1-l2-e9", "day": "B", "type": "transform",
  "from": "She works here.", "instructionZh": "改成现在进行时：她现在正在这里工作。",
  "answers": ["She is working here.", "She's working here."],
  "hintZh": "be + 动词 -ing", "explainZh": "现在进行时：主语 + am/is/are + 动词-ing。", "tag": "tense" }
```
- `answers`: every accepted full sentence. Comparison: trim, collapse spaces, normalize full-width punctuation and curly quotes, case-insensitive on the first letter only, final `.`/`?`/`!` must match the first answer's type when present (missing final punctuation is accepted).
- Typed input (AnswerInput rules: no autocorrect/autocapitalize/spellcheck). Wrong answers show a word diff against the closest accepted answer and `explainZh`.

### Mistake tags (all exercises)

Use these `tag` values so the mistakes book (#/mistakes) can group them:
`third-person-s`, `tense` (any tense choice/form), `past` (past forms, did), `article`, `word-order`, `prep`, `plural`, `pron` (pronunciation, pairs), `vocab`, `chunk`, `listening`, `dictation`, `reading`, plus the S1 grammar tags (`be`, `do-does`, `there-be`, `can`, `a-an`, `this-that`, `have-has`, `wh`, `imperative`). `a-an` counts as article in the book.
S1 lessons also use older tags from before this list (`he-she`, `time`, `present-simple`, `frequency`, `some-any`, `adjective`, `and-but`); lib/mistakes.js maps them, and they are accepted for S1 only. New lessons use the list above.

## s2/lexicon/uN.json — S2 words (`lx_` ids, same shape as S1 plus `forms`)

```json
{ "id": "lx_usually", "en": "usually", "pos": "adv", "zh": "通常", "ipa": "/ˈjuːʒuəli/", "ipaAlt": null,
  "say": null, "audio": "words/usually.mp3", "lessonId": "s2-u1-l1", "theme": "frequency",
  "forms": [] }
```
- `forms`: inflected or contracted forms the reader should map to this word when they are irregular or not derivable by simple rules (`"forms": ["children"]` for child). Regular -s/-es/-ies/-ed/-ing/'s forms are derived automatically and need not be listed.
- Themes add: `routine meal restaurant transport city weather season emotion phrasal-verb connector`.

## s2/chunks/uN.json — S2 chunks (same as S1 chunks)

## s2/irregular-verbs.json — 50 irregular verbs (`iv_` ids, kind `irr`)

```json
{ "id": "iv_buy", "base": "buy", "past": "bought", "zh": "买", "group": "ought",
  "groupZh": "-ought / -aught：读 /ɔːt/（美式 /ɑːt/）",
  "ipaBase": "/baɪ/", "ipaPast": "/bɑːt/", "ipaPastAlt": "/bɔːt/",
  "say": null, "sayPast": null,
  "audio": "words/buy.mp3", "audioPast": "words/bought.mp3",
  "example": { "en": "I bought a coffee this morning.", "zh": "我今天早上买了一杯咖啡。" },
  "lessonId": null }
```
- Grouped by sound/spelling pattern (`group` id + `groupZh` explanation), 5–10 groups.
- `sayPast` when TTS would misread the past form (read → "red").
- `example.say` (optional): what TTS reads for the example sentence when it would misread it (`"I red a good book last week."`).
- `audioPast` may equal `audio` only when both forms sound the same (put, cut); otherwise use its own file or null (TTS then reads `sayPast || past`). check-content enforces this.
  A past form spelt like its base but said differently (read) uses its own file, `words/read_past.mp3`,
  mapped to its Commons recording in content/audio-sources.json `pathOverrides` (audio path → Commons file).
- `lessonId` stays null until the lesson that lists the verb in newItems exists (content/s2/SYLLABUS.md plans s2-u4-l4 … s2-u7-l3); check-content errors when the two disagree.
- `lessonId`: the S2 lesson that introduces it in newItems, or null (then it is only learnt from #/irregular).
- SRS faces (content/index.js FACES.irr): `spell` (see base + zh, type the past), `listen` (hear the past, pick the verb), `sentence` (see the example's Chinese, say/write the English with the past form, then reveal and self-grade). One face per session, rotating.

## s2/stories/stNN.json — series stories (id `s2-stNN`)

Same shape as S1 readers (`s1/readers`) plus:
```json
{ "id": "s2-st01", "stage": 2, "unit": 1, "order": 1, "afterLessonId": "s2-u1-l2",
  "titleEn": "…", "titleZh": "…", "episode": 1,
  "sentences": [ { "en": "…", "zh": "…", "say": null } ],
  "glossary": [ { "en": "…", "zh": "…", "ipa": "…", "noteZh": null } ],
  "questions": [ { "id": "s2-st01-q1", "prompt": "…", "options": ["…"], "answer": 0, "explainZh": "…" } ] }
```
- 100–150 words, the fixed protagonist and continuing plot from the SYLLABUS story bible, new words ≤5% (glossary 3–7 words), 4–5 questions.

## Reader words (`rw_` ids, kind `rw`)

Every glossary word of an S1 reader or S2 story is an SRS item the learner may add from the reader
("加入复习"). id = `rw_` + lowercase word with non-alphanumerics as `_` (content/index.js `readerWordsById`;
the first reader that glosses a word owns it). Faces as lex: `zh2en`, `listen`. Never enrolled automatically.

Twins: when a glossary word is also a course item with the same English (rw_busy and lx_busy;
content/index.js `readerWordTwins` / `readerWordOfCourseItem`), 加入复习 treats it as already in review once
either id is enrolled, and enrolling the lx_/ch_ item (srs.enroll) takes over the rw_ cards and exposure,
keeping their schedule.

## Exposure

When a reader/story is finished, every token in it that maps (via lib/lemma.js) to an SRS item the learner has
enrolled (lx_, iv_, rw_, sw_, w_) counts one exposure: `exposure[itemId] += 1` (once per item per reading).

## write/tasks.json — writing tasks (#/write/:taskId)

```json
{ "id": "wt_s2_my_day", "stage": 2, "afterLessonId": "s2-u1-l4", "kind": "diary",
  "titleZh": "我的一天", "titleEn": "My day",
  "promptZh": "写 40–60 词，说说你平常的一天和今天有什么不一样。",
  "steps": [ { "labelZh": "时间", "hintZh": "On weekdays I usually …" }, { "labelZh": "事件", "hintZh": "…" }, { "labelZh": "感受", "hintZh": "…" } ],
  "minWords": 40, "maxWords": 60,
  "checklistZh": ["…"],
  "anchors": { "fail": { "en": "…", "noteZh": "…" }, "pass": { "en": "…", "noteZh": "…" }, "good": { "en": "…", "noteZh": "…" } },
  "feedbackFocusZh": ["一般现在时和现在进行时有没有用对", "频率副词的位置"] }
```
- Task ids start with `wt_` (not `w_`, which is phonics words). They are not SRS items.
- `feedbackFocusZh` feeds the 导出求反馈 prompt.
- Optional `steps[].starters`: English sentence starters the page can insert at the cursor (`___` marks the blank it selects); `hintZh` stays a Chinese hint.
- Optional `minSentences` / `maxSentences`: a sentence range shown next to the word range.
- The learner's work: `drafts[taskId] = { text, updatedAt, entryId?, selfLevel? }` (entryId: the portfolio entry being edited) and `portfolio: [{ id, taskId, title, text, words, selfLevel, createdAt, updatedAt }]` (lib/portfolio.js).
- `stage` + `afterLessonId` decide when a task opens; check-content warns when an anchor's word count is outside minWords..maxWords.

## links.json — external resources (#/links)

```json
{ "id": "voa-le", "titleEn": "VOA Learning English", "titleZh": "美国之音慢速英语",
  "url": "https://learningenglish.voanews.com/", "kind": "listen", "levels": ["S2", "S3"],
  "cnAccess": "blocked", "free": true, "license": null,
  "noteZh": "慢速新闻和分级节目，配文字稿。" }
```
- `kind`: `read` | `listen` | `both`. `cnAccess`: `ok` | `slow` | `blocked` | `unknown` (whether it opens from mainland China; use `unknown` unless known for certain).
- Only links that were checked to open (HTTP 200 or a normal redirect) when written. Links only, nothing hosted.

## Grammar card timeline (optional field)

```json
"timeline": { "now": "现在", "marks": [
  { "label": "I work every day.", "kind": "habit", "zh": "习惯：每天都这样" },
  { "label": "I'm working now.", "kind": "now", "zh": "正在：说话这一刻" },
  { "label": "I worked yesterday.", "kind": "past", "zh": "过去：已经结束" } ] }
```
`kind`: `habit` (repeated dots across the line), `now` (a bracket around the now point), `past` (a point left of now),
`future` (right of now, for later stages). GrammarCard renders it as a static inline SVG.

---

# M3b additions (rest of Stage S2 + S2 gate)

Syllabus, unit vocabulary split, irregular-verb lessons, story bible and slots, writing tasks: **content/s2/SYLLABUS.md**.

## S2 lessons U2–U7, stories st04–st20

Same schemas and rules as M3a (lessons `s2/lessons/uU-lL.json`, words `s2/lexicon/uN.json`, chunks `s2/chunks/uN.json`,
stories `s2/stories/stNN.json`). Additions:
- Irregular verbs enter through lesson `newItems` as `iv_` ids, in the lesson SYLLABUS.md assigns. They count toward the
  ≤8 per day / ≤16 per lesson limits. `irregular-verbs.json` `lessonId` must then name that lesson (check-content enforces it).
- U1–U3 lessons and stories st01–st07 stay in the present; was/were from s2-u4-l1; regular -ed from s2-u4-l2; an
  irregular past form only once its verb was introduced (its `iv_` lessonId is done) or in a glossary.
- Stories: new-word ratio ≤5% (check-content counts it with lib/lemma.js rules: tokens that map to no item taught by the
  story's `afterLessonId`, excluding names in the story bible and glossary words, over all tokens).

### Mistake / grammar tags added for S2

Lesson exercises and the S2 gate bank may use these tags in addition to the M3a list:
`did` (did questions and negatives), `countable` (countable/uncountable, how much/many, containers), `some-any`
(some/any/a lot of), `object-pron` (me/him/her/us/them), `possessive` ('s, whose), `verb-pattern` (like/love/hate + -ing,
want to, would like to, feel/look + adjective), `connector` (and/but/because/so, first/then/after that/finally),
`phrasal-verb`, `polite` (I'd like, Would you like, Could you/Could I). `tense` = choosing between present simple,
present continuous and past; `past` = past forms (was/were, -ed spelling, irregular forms in context).

## tests/s2.json — S2 gate config

Same shape as tests/s1.json. Sections:

| section | skill | draws from | scoring |
|---|---|---|---|
| `vocab` (40) | `vocab` | `draw: { s1: 10, s2: 30 }`: listen-pick meaning and typed spelling (as S1), S2 items from s2/lexicon + s2/chunks | 1 per question |
| `grammar-tense` (15, passSub 0.7) | `grammar` | `bank: "s2"` → `s2-grammar-bank.json` items with tags tense/past/did | 1 per question |
| `irregular` (10, passSub 0.85) | `irregular` | generated from `s2/irregular-verbs.json`: typed past form from base + zh, or a cloze from the verb's example sentence (`I ___ (buy) a coffee …`) | 1 per question |
| `grammar` (20) | `grammar` | `bank: "s2"`, the other S2 tags | 1 per question |
| `listening` (5) | `dialogue` | 5 dialogues from `s2-listening-bank.json`, TTS at 0.85 (a voice per speaker when the device has several), each played up to 3 times; the text is shown after answering | 1 per question (2–3 per dialogue) |
| `reading` (10) | `reading` | `bank: "s2"`, `passages: 2` → 2 random passages of `s2-reading-bank.json`, 5 questions each | 1 per question |
| `speaking` (6) | `speaking` | `s2-production-bank.json` `speaking`: tell last weekend in 6 sentences, record (RecordCompare / MediaRecorder; without a microphone: say it aloud), play back, then tick the checklist and pick a level against the sample. Saved, **not scored** | 0 |
| `writing` (5) | `writing` | `bank: "s2"` → `s2-production-bank.json` `writing`: ~50 words "Last Weekend". Points = mechanical checks passed out of 5: ≥40 words; every sentence starts with a capital; `I` capitalised; half-width punctuation and final marks; ≥4 past-tense verb forms (was/were, -ed, or a past form from irregular-verbs.json). Self-assessment against the 3 anchors is saved, not scored | 0–5 |

Pass: total ≥ 0.75 and every passSub. Fail: weak tags link to `tagCards` grammar cards and their lessons, the missed
items go to review, retest after `retestDays`, new draws avoid the last attempt (`seenItemIds`), soft unlock after
`softUnlock.fails` fails and `softUnlock.days` days — all as the S1 gate. Passing S2 is the end of the shipped course
until S3 exists: Today and the Map say S3 is being made.

## tests/s2-*-bank.json — S2 gate question bank (merged in src/content/index.js `s2TestBank`)

One file per part so they can be written separately; arrays concatenate, objects replace.

**s2-grammar-bank.json** `{ "grammar": [...] }` — same item shapes as the S1 bank (`choice`, `cloze`), ids `s2g-NNN`,
`tag` from the S2 tag list, `explainZh` on every item. Pool: tags tense+past+did ≥ 45 items (≥10 each), the other 11 tags
≥ 60 items together (≥4 each). Only grammar and words taught in S1–S2. Every item has exactly one defensible answer
(cloze `answers` lists every accepted form, contractions included).

**s2-listening-bank.json** `{ "listening": [...] }` — ≥ 15 dialogues:
```json
{ "id": "s2l-01", "titleZh": "周一早上在公司", "tag": "past",
  "lines": [ { "speaker": "Anna", "en": "Hi Lee. How was your weekend?", "say": null }, { "speaker": "Lee", "en": "…", "say": null } ],
  "questions": [
    { "id": "s2l-01-q1", "type": "choice", "promptZh": "Lee 周六去了哪里？", "options": ["the park", "the zoo", "a museum"], "answer": 0, "explainZh": "Lee 说：I went to the park on Saturday." },
    { "id": "s2l-01-q2", "type": "cloze", "sentence": "Lee went home at ___ o'clock.", "answers": ["six", "6"], "explainZh": "…" } ] }
```
4–8 lines, 50–90 words, 2 speakers from the course cast, 2–3 questions with at least one `cloze` (one word or number;
`answers` lists digits and words). `say` for digits, times and prices. Tags: `tense past did polite connector prep personal`.

**s2-reading-bank.json** `{ "reading": [...] }` — ≥ 6 passages, same shape as S1 bank reading
(`id` `s2rd-N`, `titleEn`, `titleZh`, `sentences[{en, zh}]`, exactly 5 choice `questions` with `explainZh`), 130–160 words,
new words ≤3% (none in the questions), mixed tenses with the past dominant, not one of the s2/stories.

**s2-production-bank.json**
```json
{ "writing": { "titleEn": "Last Weekend", "promptZh": "…", "minWords": 40, "targetWords": 50, "maxWords": 80,
    "checklistZh": ["…"], "anchors": { "fail": { "en": "…", "noteZh": "…" }, "pass": { "en": "…", "noteZh": "…" }, "good": { "en": "…", "noteZh": "…" } } },
  "speaking": { "promptZh": "用 6 句话讲讲你的上周末：……", "count": 6, "hintsZh": ["…"],
    "checklistZh": ["每句都用了过去式", "…"],
    "sample": { "en": ["Last Saturday I got up at nine.", "…"], "zh": ["…"], "noteZh": "…" } } }
```
Anchors: fail / pass / good samples of about 50 words with notes in Chinese; the pass anchor meets every mechanical check.
