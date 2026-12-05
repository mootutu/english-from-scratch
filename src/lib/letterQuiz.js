// Shared rules for "hear a letter sound → pick the letter" (Alphabet practice and Review).
// Without recordings the learner hears the example word, so a wrong option must not be
// a letter that also fits what they hear.
import { letters } from '../content'
import { hasRecording } from './audio'

const byLower = Object.fromEntries(letters.map((l) => [l.lower, l]))

const bare = (ipa) => String(ipa || '').replace(/[/ˈˌ]/g, '')

export function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Letters with the same sound share a key (c and k are both /k/). */
export function soundKey(letter) {
  return letter.soundPhonemeId || letter.sound
}

/** Does the example word start with the letter's own sound? (x → box does not.) */
export function exampleStartsWithSound(letter) {
  const s = bare(letter.sound)
  return Boolean(s) && bare(letter.example?.ipa).startsWith(s)
}

/**
 * Can `other` be a wrong option for `target`? Not when it makes the same sound or one that
 * begins with it (c /k/ vs q /kw/ and x /ks/), and not when its sound occurs in the target's
 * example word (box has /b/, /ɑː/, /k/ and /s/).
 */
export function isFairDistractor(target, other) {
  if (other.id === target.id || soundKey(other) === soundKey(target)) return false
  const s = bare(other.sound)
  const t = bare(target.sound)
  if (s && t && (s.startsWith(t) || t.startsWith(s))) return false
  return !s || !bare(target.example?.ipa).includes(s)
}

/** The target plus up to two confusable letters and random fill, all fair, shuffled. */
export function letterOptions(target, count = 4) {
  // With a recorded target, a distractor without a recording would compare a recording against
  // a TTS example word, so leave those out. Every letter has an isolated sound today; this
  // guard only matters if one is removed.
  const recorded = hasRecording(target.audioSound)
  const fair = (l) => isFairDistractor(target, l) && (!recorded || hasRecording(l.audioSound))
  const confusables = shuffle(
    (target.confusable || []).map((c) => byLower[String(c).toLowerCase()]).filter((l) => l && fair(l)),
  ).slice(0, 2)
  const taken = new Set(confusables.map((l) => l.id))
  const fill = shuffle(letters.filter((l) => fair(l) && !taken.has(l.id))).slice(0, count - 1 - confusables.length)
  return shuffle([target, ...confusables, ...fill])
}

/** Instruction for a letter-sound question. */
export function letterSoundPrompt(letter, recorded) {
  if (recorded) return '听字母音，选出是哪个字母。'
  return exampleStartsWithSound(letter)
    ? '听例词，它的第一个音是哪个字母？'
    : '听例词里这个字母发的音，选出是哪个字母。'
}
