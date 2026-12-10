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
- `lessonId`: the S2 lesson that introduces it in newItems (content/s2/SYLLABUS.md table, s2-u4-l4 … s2-u7-l3; all 50 are set
  since M3b), or null (then it is only learnt from #/irregular). check-content errors when the two disagree.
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

---

# M4a additions (Stage S3 framework + Unit 1 pilot)

Syllabus, unit vocabulary split, reader slots, email tasks, unit quizzes and story continuation: **content/s3/SYLLABUS.md**.
S3 = 30 lessons = 6 units × 5 lessons (`order` 1..30), 25 readers, about 5 email tasks, a 10-minute unit quiz after each of
U1–U5, and the S3 gate after U6 (M4b). S3 opens when `progress.tests.test_s2` has `passedAt` or `softUnlocked`
(`learning.s3Unlocked`). M4a ships the S3 features plus Unit 1 (lessons s3-u1-l1..l5, their readers, email task(s) and quiz).

## s3/lexicon/uN.json — S3 words and phrases (`lx_` ids)

Same shape as the S2 lexicon (`forms` included) plus **`type`: `"word"` | `"phrase"`**. Phrases are phrasal verbs and
collocations taught as one item (`find out`, `make a decision`, `take a photo`, `by the way`):
- id: `lx_` + the words joined by `_` (`lx_find_out`, `lx_make_a_decision`); `audio: null` (TTS); `pos` of the whole phrase
  (`v` for verb phrases, `phrase` for discourse markers and other fixed phrases).
- `forms`: inflected forms of the whole phrase that are not regular (`"forms": ["found out"]`, `["took a photo", "taken a photo"]`);
  regular -s/-ed/-ing forms of the phrase's verb are derived automatically.
- Budget per lesson: about 13 entries (words + phrases) + 3 chunks, ≤16 new items (≤8 per day). Stage: about 390 lesson
  entries + 90 chunks (ROADMAP: 30 × 13, 25 readers × ~6.5 glossary words).
- Themes add: `travel booking health work study personality appearance nature technology collocation discourse`.
- Function words a grammar card teaches without a lexicon item: bare `be` (g_going_to, s3-u1-l1) and `will` / `'ll`
  (g_will_offers, s3-u1-l3). They get no SRS card; check-content (`S3_GRAMMAR_WORDS`) counts them as known from that lesson on.

## s3/chunks/uN.json — same as S2 chunks.

## s3/lessons/uU-lL.json — S3 lessons (id `s3-uU-lL`, `stage: 3`)

Same schema and A/B/C flow as S2 lessons, with these additions:
- Dialogue: **exactly two named speakers** (`speaker` "A"/"B"), 8–10 lines, played at the stage rate (S3 0.9–1.0) with a
  different voice per speaker when the device has two English voices.
- **`roleplay`** (required): `{ "learner": "A", "sceneZh": "你是 Lee，打电话到酒店订房间。", "goalsZh": ["说清楚哪天住、住几晚", "问价格"] }`.
  The learner plays every line of speaker `learner`; TTS plays the other speaker. Learner lines may carry:
  - `alts`: other natural sentences that do the same job, accepted as answers (`["I'd like to book a room, please."]`).
  - `choices`: an **appropriateness choice** at a key point: exactly 3 options
    `{ "en": "…", "level": "good" | "blunt" | "wrong", "noteZh": "为什么这样说得体 / 生硬 / 不合适" }`, exactly one `good`,
    and the good option's `en` equals the line's `en`. At least 2 learner lines per S3 dialogue have `choices`.
- Exercises: at least 2 `transform` or `combine` exercises on day B or C, and at least 1 `appropriate` exercise.
- `output` may name an email task instead of templates: `"output": { "writeTaskId": "wt_s3_…" }` (day C links to it).

### Exercise type `combine` (sentence combining)

```json
{ "id": "s3-u3-l2-e10", "day": "B", "type": "combine",
  "parts": ["I have a friend.", "She lives in Paris."], "instructionZh": "用 who 把两句合成一句。",
  "answers": ["I have a friend who lives in Paris.", "I have a friend that lives in Paris."],
  "hintZh": "who 代替第二句的 She", "explainZh": "who 引导的从句放在它修饰的名词后面：a friend who lives in Paris。", "tag": "relative" }
```
Compared exactly like `transform` (lib/compare.js `transformMatch`); a wrong answer shows the word diff against the
closest accepted answer and `explainZh`. Used for relative clauses (who/which/that) and connectors (because, so, when,
while, but, if).

### Exercise type `appropriate` (which reply is appropriate)

```json
{ "id": "s3-u1-l3-e7", "day": "B", "type": "appropriate",
  "situationZh": "你在餐厅，想让服务员再拿一点水。", "prompt": null,
  "options": [
    { "en": "Could I have some more water, please?", "level": "good", "noteZh": "Could I … please? 是礼貌请求。" },
    { "en": "Give me water.", "level": "blunt", "noteZh": "意思对，但像命令，听起来不客气。" },
    { "en": "I want to drink water now.", "level": "wrong", "noteZh": "只是在说自己的愿望，对方不知道你在请他做事。" } ],
  "tag": "register" }
```
`prompt`: the other person's line, shown and spoken first (or null). Exactly 3 options, exactly one `good`, shown in a
shuffled order; after the choice all three notes are shown. Correct = the good option.

### Mistake / grammar tags added for S3

`future` (be going to, will, present continuous for plans), `comparison` (comparatives, superlatives, as…as),
`modal` (should, must, have to, don't have to, could), `past-continuous` (was/were -ing, when/while), `adverb` (-ly),
`question` (full question rules, subject questions: Who called you?), `conditional` (first conditional), `relative`
(who/which/that), `register` (appropriate vs blunt), `collocation` (make/do/take/have …), `negative-question`
(Don't you…? — No, I don't.). The S2 and earlier tags stay valid (`article`, `phrasal-verb`, `verb-pattern`, `connector`, …).

## s3/readers/rNN.json — S3 readers (id `s3-rNN`)

Same shape as S2 stories (`stage: 3`, `unit`, `order`, `afterLessonId`, `titleEn`, `titleZh`, `sentences`, `glossary`,
`questions`) plus:
- `kind`: `"email"` | `"notice"` | `"profile"` | `"story"` | `"article"`. `story` readers continue the S2 series (Mei, Sam).
- `header` (email): `{ "from": "Anna Li", "to": "Lee", "subject": "Dinner on Friday?" }`; (notice): `{ "titleEn": "Pool closed" }`; else null.
  The reader page shows the header above the text (an email looks like an email).
- 200–250 words, new words ≤5% (same counting as S2 stories), glossary 4–8 words, exactly 5 choice questions with explainZh.

## Role-play page `#/dialogue/:id`

`id` is a lesson id whose lesson has `roleplay`. The learner reads the scene and goals, then the dialogue runs line by
line: partner lines are spoken (TTS, the partner's voice) and shown; at a learner line the learner sees its Chinese (the
task prompt) and answers:
- **Speech** when speech recognition is available and its probe passed (lib/capability `probeRecognition` /
  `lastRecognitionProbe`): the transcript is compared with `en` and every `alts` entry, word by word (lib/compare.js);
  ≥ 80% of the expected words in order → accepted (lib/roleplay.js `matchSpoken(transcript, expected, { avoid })`), unless
  the meaning changed: a `not` / `never` missing or added (`reason: 'negation'`), a person word swapped such as you → me
  (`'person'`), or the transcript is at least as close to one of the line's non-good `choices` (`avoid`) as to the line
  (`'avoid'`). Otherwise the learner sees what was heard against the closest line (and, for a rejection, why in Chinese)
  and can try again, or show the line and say it.
- **Choose** otherwise: the learner picks the line from 3 sentences (the right one plus two other plausible lines),
  can record themself (RecordCompare / MediaRecorder; skipped without a microphone) and continue.
- At a line with `choices`, the appropriateness choice comes first (3 options, notes shown after choosing), then the
  learner says (or chooses) the good line.
- End: a summary (lines done, appropriateness choices right, what to practise) and
  `progress.roleplay[lessonId] = { doneAt, best, last, mode: 'speech' | 'choose' }` (best/last = share of learner lines
  accepted on the first try, 0..1). The learner may run it again and may swap roles (no alts/choices for the other side);
  a swapped-role run only logs its minutes and leaves `progress.roleplay` unchanged.
S3 lessons show a 角色扮演 step on day C (after the dialogue review) that opens or embeds the role-play.

## 中文支架 (scaffold) — `settings.scaffold`

`'auto'` (default) | `'zh'` (Chinese always shown) | `'zh-hidden'` (Chinese collapsed, one tap shows it).
`auto` = S0–S1 `zh`; S2–S3 `zh-hidden`; S4+ (later: simple English) `zh-hidden` for now.
`lib/scaffold.js` `scaffoldMode(stage, settings = getState().settings)` → `'zh' | 'zh-hidden'`, and
`components/ScaffoldText.jsx` renders a Chinese text shown or behind a toggle. It decides the default Chinese visibility of
lesson dialogues, lesson readers and the reader pages (S1 readers, S2 stories, S3 readers). Settings has the three options
with a short explanation. Task prompts, grammar-card explanations and feedback stay in Chinese in every mode.

## Email writing tasks (`write/tasks.json`, `kind: "email"`)

```json
{ "id": "wt_s3_invite_reply", "stage": 3, "afterLessonId": "s3-u1-l5", "kind": "email", "level": 1,
  "titleZh": "回复一封邀请", "titleEn": "Reply to an invitation",
  "promptZh": "Anna 请你周六去她家吃晚饭。写 40–70 词回复她：接受邀请，问时间和要带什么。",
  "email": { "to": "Anna", "subject": "Re: Dinner on Saturday", "requireSubject": true },
  "frame": "Hi Anna,\n\nThanks for your email. I'd love to ___ on Saturday. What time ___?\n…\n\nBest,\n___",
  "blanksZh": ["写你想做的事：come / join you", "…"],
  "parts": [ { "labelZh": "开头", "hintZh": "感谢对方来信", "bank": ["Thanks for your email.", "It was great to hear from you."] } ],
  "minWords": 50, "maxWords": 70,
  "checklistZh": ["有称呼：Hi Anna,", "…（最多 8 条）"],
  "anchors": { "fail": { "en": "…", "noteZh": "…" }, "pass": { "en": "…", "noteZh": "…" }, "good": { "en": "…", "noteZh": "…" } },
  "feedbackFocusZh": ["邮件格式：称呼、正文、结尾", "be going to / will 有没有用对"] }
```
Three levels (ROADMAP 从填空到半开放再到自由写; 60–80 words; level 1 is fill-in and may use 40–70):
- **level 1 (fill in)**: `frame` with `___` blanks; the learner fills each blank (inline inputs, `blanksZh[i]` as the hint);
  the filled frame is the email. `parts` optional.
- **level 2 (semi-open)**: `parts` (greeting, purpose, details, closing…), each with `labelZh`, `hintZh` and a phrase
  `bank`; the learner writes each part in its own box (bank phrases tap-to-insert); the parts are joined into the email.
- **level 3 (free)**: one box; `parts` shown as a reminder list with their banks collapsed.
Mechanical checks for emails (`lib/writingCheck.js` `checkEmail(text, task)`): the diary checks (word range, capitals,
`I`, half-width punctuation, final marks) plus a greeting line (`Hi/Hello/Dear <name>,`), a closing line (`Best,` /
`Thanks,` / `Best wishes,` / `See you,` / `Love,` …) followed by a name, and a subject when `email.requireSubject` (a
separate subject field, prefilled with `email.subject` at level 1). Emails go to the portfolio like diaries, and
导出求反馈 builds an email-specific prompt (`feedbackFocusZh`). Diary tasks (`kind: "diary"`) are unchanged.

## Unit quizzes — `tests/quiz-s3-uN.json` (id `quiz_s3_uN`)

```json
{ "id": "quiz_s3_u1", "kind": "quiz", "stage": 3, "unit": 1, "afterLessonId": "s3-u1-l5",
  "titleZh": "S3 第 1 单元小测", "minutes": 10, "passTotal": 0.7, "retestDays": 1,
  "sections": [
    { "id": "vocab", "titleZh": "词汇和短语", "skill": "vocab", "count": 8, "draw": { "s3Unit": 1 } },
    { "id": "grammar", "titleZh": "语法", "skill": "grammar", "bank": "quiz-s3", "unit": 1, "count": 8 },
    { "id": "listening", "titleZh": "听一段对话", "skill": "dialogue", "bank": "quiz-s3", "unit": 1, "count": 1 },
    { "id": "appropriate", "titleZh": "怎么说更得体", "skill": "appropriate", "bank": "quiz-s3", "unit": 1, "count": 3 } ],
  "tagCards": { "future": ["g_…"] } }
```
- Bank: `tests/quiz-s3-bank.json` `{ "grammar": [...], "listening": [...], "appropriate": [...] }`; every item has `unit`.
  Grammar items = S2 bank shapes (`choice`/`cloze`, ids `q3g-uN-NN`); listening = S2 dialogue shape (ids `q3l-uN-NN`,
  2–3 questions, at least one cloze); appropriate = the `appropriate` exercise shape without `day` (ids `q3a-uN-NN`).
  Pool per unit ≥ 3× the draw: grammar ≥ 24, listening ≥ 3 dialogues, appropriate ≥ 9. Only what the unit and earlier
  lessons teach.
- `draw: { s3Unit: N }`: vocab questions from the unit's lexicon and chunks (listen-pick meaning, typed spelling for
  single words, and choose-the-phrase for `type: "phrase"` entries).
- Quizzes **block nothing**. Today offers the quiz (optional, ~10 min) after `afterLessonId` is done until it is passed;
  a failed quiz can be retaken after `retestDays`. Results use `progress.tests[quizId]` like gates (no soft unlock). The Map
  lights the unit (best score) when passed. Missed vocab goes to review and missed items go to the mistakes book, as in gates.

## Progress page `#/progress`

Everything is computed from local state (no network):
1. **Words learnt**: distinct items with at least one SRS card (retired included), words (`w_ sw_ lx_ iv_ rw_`) and chunks
   (`ch_`) shown separately, against the stage reference line (ROADMAP cumulative targets: S0 ≈ 120, S1 ≈ 450,
   S2 ≈ 900 = A1, S3 ≈ 1450 = A2.1, S4 ≈ 2150 = A2, S5 ≈ 3000 = B1). Honest copy: this counts words practised here, not a
   CEFR certificate.
2. **Skill radar** (static SVG): 词汇 语法 听力 阅读 写作 口语, each 0..1 from the latest gate/quiz section scores of that
   skill (and, for 词汇, recent review accuracy); an axis without data is drawn empty and labelled 还没有数据.
3. **Weekly minutes** for the last 12 weeks: on-site minutes and external minutes (`log[day].external`) as stacked bars.
4. **Estimated finish date**: remaining planned study time (ROADMAP stage lengths at 45 min × 6 days a week, the current
   stage prorated by lessons done) divided by the learner's average minutes per day over the last 28 days (needs ≥ 7
   study days, otherwise say so), shown as a month with a short explanation. No promise, no guilt.
Linked from Today (我的进度) and the Map.

## Storage additions

- `settings.scaffold`: `'auto'`.
- `progress.roleplay[lessonId]`: see the role-play page.
- `settings.writingDays`: `[3, 6]` (weekday numbers, 0 = Sunday): the two weekly writing-block days from S3 on.

## Today and Map in S3

- S3 lessons run like S2 (A/B/C), with the role-play step on day C. One S3 reader a day when one is open, otherwise the
  external-reading suggestion.
- **Writing block** (ROADMAP): on `settings.writingDays`, when an email task is open, Today shows it as a main step
  (写作块，约 20 分钟) in place of the listening/reading steps; on other days it stays optional.
- **Unit quiz** step after the unit's last lesson until passed (optional; once retestDays have passed after a fail).
- **真人口语** (ROADMAP: S3 起每周 1 次): once a week an optional step reminding the learner to talk with a person or a voice
  tool for 15 minutes and log it with ExternalLog (kind `speak`).
- When the learner finishes the last existing S3 lesson while later ones are missing, Today and the Map say the next units
  are being made (as M3a did for S2).
- Map: an S3 section with units, lessons (a role-play link per lesson), readers, email tasks and quiz nodes (lit when passed).

---

# M4b additions (rest of Stage S3 + S3 gate)

Plan: **content/s3/SYLLABUS.md** (lessons s3-u2-l1 … s3-u6-l5, readers s3-r05 … s3-r25, email tasks, quizzes quiz_s3_u2 …
quiz_s3_u5, the S3 gate note). Schemas for lessons, lexicon, chunks, readers, email tasks and quizzes are those of "M4a
additions"; Unit 1 (content/s3/lessons/u1-*.json, readers r01–r04, wt_s3_invite_reply, quiz_s3_u1) is the model.

## Unit-quiz bank: one file per unit

`tests/quiz-s3-bank-uN.json` (`{ "grammar": [], "listening": [], "appropriate": [] }`, every item with `unit: N`; ids
`q3g-uN-NN`, `q3l-uN-NN`, `q3a-uN-NN`). src/content/index.js and check-content merge every `tests/quiz-s3-bank*.json`
(arrays concatenate). The U1 bank moved to `quiz-s3-bank-u1.json` (ids unchanged).

## tests/s3.json — S3 gate config

Same mechanics as the S2 gate (README "M3b additions": one question at a time, retest after `retestDays`, new draws avoid
`seenItemIds`, soft unlock, missed items to review and the mistakes book, weak tags → `tagCards`). Sections:

| section | skill | draws from | scoring |
|---|---|---|---|
| `vocab` (50) | `vocab` | `draw: { s1: 5, s2: 15, s3: 30 }`: listen-pick meaning, typed spelling (single words), choose-the-phrase (`type: "phrase"` entries) | 1 per question |
| `grammar-core` (24, passSub 0.65) | `grammar` | `bank: "s3"` → `s3-grammar-bank.json` `grammar` items tagged future / comparison / modal / past-continuous / conditional / relative | 1 per question |
| `grammar` (16, passSub 0.65) | `grammar` | the other S3 tags (article, question, adverb, verb-pattern, collocation, negative-question, phrasal-verb, connector) | 1 per question |
| `appropriate` (5) | `appropriate` | `s3-grammar-bank.json` `appropriate` (same shape as the quiz appropriate items) | 1 per question |
| `listening` (6) | `dialogue` | 6 dialogues of `s3-listening-bank.json` at `rate` 0.95, a voice per speaker, up to 3 plays, text after answering | 1 per question (2–3 per dialogue) |
| `reading` (15) | `reading` | `passages: 3` random passages of `s3-reading-bank.json`, 5 questions each | 1 per question |
| `writing` (8, passSub 0.75) | `email` | one random prompt of `s3-production-bank.json` `writing.prompts` (an invitation to write, or an incoming email to reply to) | 0–8: the 8 checklist items met (below) |
| `speaking` (7) | `speaking` | `s3-production-bank.json` `speaking`: read 5 sentences aloud (drawn from `readAloud`) + answer 2 situations (drawn from `situations`). Saved, **not scored** | 0 |

Pass: total ≥ 0.70, both grammar sections ≥ 0.65 and writing ≥ 0.75 (6 of 8). After passing (or soft unlock) Today and
the Map say S4 is being made, like S2 → S3 before M4a.

**Email writing in the gate** (`skill: "email"`): the learner writes ~70 words in the email editor of #/write level 3
(To, Subject, body; draft kept in the run). `checklist` has exactly 8 items; an item with `auto` is decided by
`lib/writingCheck.js` `checkEmail` (`greeting` greeting line; `closing` closing word + name; `subject` subject present;
`words` within minWords–maxWords; `mechanics` capitals, `I`, half-width punctuation, final marks) and cannot be ticked by
hand; the other items are ticked by the learner after comparing with the prompt's three anchors. Points = items met,
except that hand-ticked items count only when the email has at least `minWords` words (`lib/gates.js` `scoreEmail`
returns `short` and marks such items `ticked` but not met; the auto items still count). Each hand-ticked item checks one
thing (the current bank: `purpose`, `details`, `polite` = polite invite / accept / decline wording, `future` = future
forms); asking a question back and a friendly last line stay in the prompts and anchors but are not checklist items.
check-content reports an error when a pass or good anchor is under `minWords` and a warning when it is over `maxWords`.

**Speaking in the gate**: read-aloud sentences use speech recognition when the probe passed (lib/roleplay `matchSpoken`
score shown per sentence), otherwise record (RecordCompare / MediaRecorder; no microphone: read aloud) and self-check;
situations show `situationZh` and the partner line (spoken), the learner records an answer, then sees the sample and ticks
the checklist. Everything is saved with the attempt, nothing is scored.

## tests/s3-*-bank.json — S3 gate bank (merged in src/content/index.js `s3TestBank`)

Only S0–S3 material (all 30 S3 lessons); natural US English; explainZh on every item; exactly one defensible answer.

**s3-grammar-bank.json** `{ "grammar": [...], "appropriate": [...] }` — grammar: S2 bank shapes (`choice`, `cloze`), ids
`s3g-NNN`, S3 tags; pool: the 6 core tags ≥ 72 items (≥ 8 each), the 8 other tags ≥ 48 (≥ 4 each). appropriate: ids
`s3a-NN`, quiz shape (`situationZh`, optional `prompt`, 3 options good/blunt/wrong with `noteZh`, `tag: "register"`), ≥ 15.

**s3-listening-bank.json** `{ "listening": [...] }` — ≥ 18 dialogues (ids `s3l-NN`), S2 dialogue shape, 6–10 lines,
70–120 words, 2 speakers (course cast or roles: receptionist, doctor, shop assistant), 2–3 questions with ≥ 1 cloze,
`say` for digits/times/prices/dates; scenes across the S3 units (plans, shopping and comparing, phone and booking,
health, work, people and places).

**s3-reading-bank.json** `{ "reading": [...] }` — ≥ 9 passages (ids `s3rd-N`), 190–220 words, `kind` email / notice /
article / profile (`header` like the S3 readers), new words ≤ 3%, exactly 5 choice questions with explainZh, not one of the
s3/readers.

**s3-production-bank.json**
```json
{ "writing": {
    "minWords": 60, "targetWords": 70, "maxWords": 90,
    "checklist": [ { "id": "greeting", "zh": "有称呼：Hi Nina,", "auto": "greeting" }, { "id": "purpose", "zh": "第一段说清楚写信的目的", "auto": null } ],
    "prompts": [
      { "id": "s3w-invite-1", "kind": "invite", "titleEn": "Invite a friend", "titleZh": "…", "promptZh": "…",
        "email": { "to": "Nina", "subject": null, "requireSubject": true }, "incoming": null,
        "anchors": { "fail": { "en": "…", "noteZh": "…" }, "pass": { "en": "…", "noteZh": "…" }, "good": { "en": "…", "noteZh": "…" } } },
      { "id": "s3w-reply-1", "kind": "reply", "…": "…",
        "incoming": { "from": "Anna", "subject": "Dinner on Friday?", "body": ["Hi Lee,", "…", "Anna"] } } ] },
  "speaking": {
    "readAloud": [ { "id": "s3s-r01", "en": "…", "zh": "…", "say": null, "focusZh": "重音和停顿提示" } ],
    "situations": [ { "id": "s3s-s01", "situationZh": "…", "prompt": "…", "hintsZh": ["…"], "checklistZh": ["…"],
                      "sample": { "en": "…", "zh": "…" } } ] } }
```
`checklist`: exactly 8 items, ≥ 3 with `auto`. `prompts`: ≥ 4 (≥ 2 invite, ≥ 2 reply); every pass anchor meets all `auto`
items and every good anchor meets all 8. `readAloud` ≥ 15 sentences (S3 sentence stress, 8–14 words), `situations` ≥ 6.

## Units 2–6

Same rules as Unit 1 (README "M4a additions", SYLLABUS 写作者规则 and the earliest-use table). Each unit writer owns its
own `s3/lexicon/uN.json`, `s3/chunks/uN.json`, lessons and grammar cards; readers, quiz files and email tasks follow
the SYLLABUS tables. When the last S3 lesson exists, the "后面的单元正在制作" messages disappear and the S3 gate step
appears after s3-u6-l5 (like the S2 gate after s2-u7-l4).
