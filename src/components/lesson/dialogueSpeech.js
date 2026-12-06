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

/** Speed choices for the dialogue player (docs/ROADMAP.md: 语速 0.7 / 0.85 / 1.0). */
export const DIALOGUE_RATES = [0.7, 0.85, 1]

/** Default dialogue speed by stage (ROADMAP 听力与 TTS 的局限: S1–S2 0.8–0.9, S3+ toward 1.0). */
export function defaultDialogueRate(stage) {
  if (stage == null || stage <= 0) return 0.7
  if (stage <= 2) return 0.85
  return 1
}

// The 默认语速 the app starts with (lib/storage.js settings.rate); left alone, the stage decides.
const SETTINGS_DEFAULT_RATE = 0.8

/**
 * The speed a dialogue starts at. The learner's 默认语速 (Settings: 0.6 / 0.8 / 1.0) wins once they
 * changed it: slow 0.6 stays 0.6, fast 1.0 stays 1.0. Otherwise the stage default.
 */
export function initialDialogueRate(stage, settingsRate) {
  const r = Number(settingsRate)
  if (!Number.isFinite(r) || r <= 0 || r === SETTINGS_DEFAULT_RATE) return defaultDialogueRate(stage)
  if (r < DIALOGUE_RATES[0]) return r
  return DIALOGUE_RATES.reduce((best, x) => (Math.abs(x - r) < Math.abs(best - r) ? x : best), DIALOGUE_RATES[0])
}

/** The speed buttons: 0.7 / 0.85 / 1.0, plus the learner's slower default (0.6) when they chose one. */
export function dialogueRates(settingsRate) {
  const r = Number(settingsRate)
  return Number.isFinite(r) && r > 0 && r < DIALOGUE_RATES[0] ? [r, ...DIALOGUE_RATES] : DIALOGUE_RATES
}

// TTS at rate 1 speaks roughly 2.6 words a second; recordings are about the same.
const WORDS_PER_SECOND = 2.6
const MIN_PAUSE_MS = 1500
const MAX_PAUSE_MS = 15000

/** Estimated time to say a line at `rate` (ms), from its word count. */
export function estimateLineMs(line, rate = 1) {
  const text = String(line?.say || line?.en || '')
  const words = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length || 1
  const r = Math.max(0.5, Number(rate) || 1)
  return Math.round(((words / WORDS_PER_SECOND) * 1000) / r + 300)
}

/**
 * Shadowing pause after a line: its duration × 1.5 (docs/ROADMAP.md, DialoguePlayer).
 * Uses the measured playback time when it is plausible, otherwise the word-count estimate.
 * @param {object} line dialogue line
 * @param {number|null} measuredMs how long the line actually played (null: not played, e.g. the learner's role)
 * @param {number} rate playback speed
 */
export function shadowPauseMs(line, measuredMs, rate = 1) {
  const estimate = estimateLineMs(line, rate)
  const plausible = Number.isFinite(measuredMs) && measuredMs >= estimate * 0.35 && measuredMs <= estimate * 4
  const base = plausible ? measuredMs : estimate
  return Math.min(MAX_PAUSE_MS, Math.max(MIN_PAUSE_MS, Math.round(base * 1.5)))
}

/** Speaker label → 0, 1, … in order of first appearance. */
export function speakerIndexMap(lines) {
  const map = {}
  for (const l of lines) {
    if (map[l.speaker] === undefined) map[l.speaker] = Object.keys(map).length
  }
  return map
}
