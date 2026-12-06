// Dialogue playback: one TTS voice per speaker when the device has 2+ usable English voices
// (docs/ROADMAP.md, 听力与 TTS 的局限), otherwise the learner's normal voice for everyone.
// Recordings (line.audio in the audio manifest) always win over TTS.
import { hasRecording, playAudio, stopAll } from '../../lib/audio'
import { englishVoices, hasSpeech, loadVoices, pickVoice } from '../../lib/speech'
import { getState } from '../../lib/storage'

// macOS / iOS novelty voices: fun, but not a model for learners.
const NOVELTY =
  /albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|fred|kathy|princess|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley/i
const PREFERRED = /google|microsoft|natural|samantha|alex|daniel|karen|moira|tessa|aaron|nicky|enhanced|premium|siri/i

/** [voice for speaker 0, voice for speaker 1] — or one voice, or [] when TTS has no English voice. */
export async function dialogueVoices() {
  if (!hasSpeech()) return []
  const voices = await loadVoices()
  const primary = pickVoice(voices)
  if (!primary) return []
  const others = englishVoices(voices).filter((v) => v.voiceURI !== primary.voiceURI && !NOVELTY.test(v.name))
  const sameLang = others.filter((v) => v.lang === primary.lang)
  const sameRegion = others.filter((v) => v.lang.slice(0, 2) === primary.lang.slice(0, 2))
  const pool = sameLang.length ? sameLang : sameRegion
  const second =
    pool.find((v) => v.localService && PREFERRED.test(v.name)) ||
    pool.find((v) => v.localService) ||
    pool.find((v) => PREFERRED.test(v.name)) ||
    pool[0]
  return second ? [primary, second] : [primary]
}

function speakWith(text, voice, rate) {
  const synth = window.speechSynthesis
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text)
    try {
      u.voice = voice
    } catch {
      /* not a real SpeechSynthesisVoice (some WebViews): lang only */
    }
    u.lang = voice.lang
    u.rate = rate ?? getState().settings.rate ?? 0.8
    u.onend = () => resolve(true)
    u.onerror = () => resolve(false)
    synth.speak(u)
  })
}

/**
 * Play one dialogue line.
 * @param {{en: string, say?: string|null, audio?: string}} line
 * @param {SpeechSynthesisVoice[]} voices from dialogueVoices()
 * @param {number} speakerIndex 0, 1, … (order of first appearance)
 * @returns {Promise<'file'|'tts'|'none'>}
 */
export async function playLine(line, voices, speakerIndex = 0, rate) {
  const text = line.say || line.en
  if (hasRecording(line.audio) || !voices.length) {
    return playAudio({ audio: line.audio, fallbackText: text, rate })
  }
  stopAll()
  const ok = await speakWith(text, voices[speakerIndex % voices.length], rate)
  return ok ? 'tts' : 'none'
}

/** Speaker label → 0, 1, … in order of first appearance. */
export function speakerIndexMap(lines) {
  const map = {}
  for (const l of lines) {
    if (map[l.speaker] === undefined) map[l.speaker] = Object.keys(map).length
  }
  return map
}
