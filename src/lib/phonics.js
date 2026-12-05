// Isolated phonics sounds (one sound per file), shared by blending, spelling tiles and the
// sound preview page.
import { lessons, phonemesById } from '../content'
import { hasRecording, playAudio } from './audio'

/**
 * True when the phoneme has a recording of the sound on its own. Files under sounds/ are
 * isolated phonics sounds; the remaining Commons IPA samples are fine for vowels but present
 * consonants inside syllables, so those are not used for blending or tiles.
 */
export function hasIsolatedSound(ph) {
  if (!ph?.audio || !hasRecording(ph.audio)) return false
  return ph.audio.startsWith('sounds/') || ph.type === 'vowel'
}

/** What kind of audio a phoneme button plays: 'isolated' | 'ipa-sample' | 'example' */
export function phonemeAudioKind(ph) {
  if (hasIsolatedSound(ph) && ph.audio.startsWith('sounds/')) return 'isolated'
  if (ph?.audio && hasRecording(ph.audio)) return 'ipa-sample'
  return 'example'
}

/** Most common phoneme for each grapheme across the phonics lessons (for distractor tiles). */
export const graphemePhoneme = (() => {
  const counts = {}
  for (const lesson of lessons) {
    for (const w of lesson.words) {
      for (const s of w.segments || []) {
        const g = s.g.toLowerCase()
        counts[g] ??= {}
        counts[g][s.phonemeId] = (counts[g][s.phonemeId] || 0) + 1
      }
    }
  }
  return Object.fromEntries(
    Object.entries(counts).map(([g, byPh]) => [g, Object.entries(byPh).sort((a, b) => b[1] - a[1])[0][0]]),
  )
})()

/**
 * Sound for a spelling tile. Every tile should make a sound, otherwise the silent tile gives the
 * answer away (th in p08, ng in p10): use the isolated sound, else the IPA sample.
 */
export function playTileSound(phonemeId) {
  const ph = phonemesById[phonemeId]
  if (hasIsolatedSound(ph)) return playAudio({ audio: ph.audio })
  if (ph?.audio && hasRecording(ph.audio)) return playAudio({ audio: ph.audio })
  return Promise.resolve('none')
}

/** Play a phoneme's isolated sound; resolves 'none' when there isn't one. */
export function playPhoneme(phonemeId) {
  const ph = phonemesById[phonemeId]
  if (!hasIsolatedSound(ph)) return Promise.resolve('none')
  return playAudio({ audio: ph.audio })
}
