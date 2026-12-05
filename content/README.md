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
