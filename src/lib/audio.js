// Static audio with graceful fallback.
// Recorded files live in public/audio/** and are listed in content/audio-manifest.json.
// When a file is not (yet) available we fall back to TTS of `fallbackText`, and the UI
// shows a small "例词代读" / "TTS" badge so the learner knows it is not a recording.
import manifest from '../../content/audio-manifest.json'
import { speak, stopSpeaking } from './speech'

const available = new Set(manifest.files)
let current = null
let settleCurrent = null // resolves the pending playFile() promise when playback is cut off
let externalStop = null // stops a sound played outside this module (claimPlayback)

/** Pre-generated word / chunk audio exists (the fallback for devices without an English voice). */
/** Recorded (or pre-generated) audio for the phonics words. */
export const hasRecordedWords = manifest.files.some((f) => f.startsWith('words/'))
/** Chunks have audio too, so a device without TTS can play both words and chunks. */
export const hasPregeneratedSpeech = hasRecordedWords && manifest.files.some((f) => f.startsWith('chunks/'))

export function audioUrl(path) {
  return `${import.meta.env.BASE_URL}audio/${path}`
}

export function hasRecording(path) {
  return Boolean(path) && available.has(path)
}

export function stopAll() {
  if (externalStop) {
    const stop = externalStop
    externalStop = null
    stop()
  }
  if (current) {
    current.pause()
    current = null
  }
  if (settleCurrent) {
    settleCurrent('stopped')
    settleCurrent = null
  }
  stopSpeaking()
}

/**
 * A sound played outside this module (the learner's own recording in an <audio> of its own): stop
 * everything else now, and let the next stopAll() — another sound starting, a page leaving — call
 * `stop` too. Returns a release function to call when that sound ends by itself.
 */
export function claimPlayback(stop) {
  stopAll()
  externalStop = stop
  return () => {
    if (externalStop === stop) externalStop = null
  }
}

function playFile(path, rate = 1) {
  return new Promise((resolve) => {
    stopAll()
    const a = new Audio(audioUrl(path))
    a.playbackRate = rate
    current = a
    const settle = (ok) => {
      if (settleCurrent === settle) settleCurrent = null
      resolve(ok)
    }
    settleCurrent = settle
    a.onended = () => settle(true)
    a.onerror = () => settle(false)
    a.play().catch(() => settle(false))
  })
}

/**
 * Play a recording if we have it, otherwise speak the fallback text.
 * @returns {Promise<'file'|'tts'|'none'>}
 */
export async function playAudio({ audio, fallbackText, rate }) {
  if (hasRecording(audio)) {
    const result = await playFile(audio, rate && rate < 1 ? Math.max(rate, 0.6) : 1)
    if (result === true) return 'file'
    // Cut off by another sound: don't fall back to TTS (its stopAll() would kill the new sound).
    if (result === 'stopped') return 'none'
  }
  if (fallbackText) {
    stopAll()
    const ok = await speak(fallbackText, { rate })
    return ok ? 'tts' : 'none'
  }
  return 'none'
}

/**
 * Which source would be used, for labelling and disabling.
 * @param {boolean|null} canSpeak from useCanSpeak(): false means TTS has no English voice
 */
export function audioSource({ audio, fallbackText }, canSpeak = null) {
  if (hasRecording(audio)) return 'file'
  if (fallbackText && canSpeak !== false) return 'tts'
  return 'none'
}

/** True when nothing can be heard for this item on this device (no recording, no English voice). */
export function isSilent({ audio, fallbackText }, canSpeak) {
  return audioSource({ audio, fallbackText }, canSpeak) === 'none'
}
