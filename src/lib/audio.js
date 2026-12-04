// Static audio with graceful fallback.
// Recorded files live in public/audio/** and are listed in content/audio-manifest.json.
// When a file is not (yet) available we fall back to TTS of `fallbackText`, and the UI
// shows a small "例词代读" / "TTS" badge so the learner knows it is not a recording.
import manifest from '../../content/audio-manifest.json'
import { speak, stopSpeaking } from './speech'

const available = new Set(manifest.files)
let current = null

export function audioUrl(path) {
  return `${import.meta.env.BASE_URL}audio/${path}`
}

export function hasRecording(path) {
  return Boolean(path) && available.has(path)
}

export function stopAll() {
  if (current) {
    current.pause()
    current = null
  }
  stopSpeaking()
}

function playFile(path, rate = 1) {
  return new Promise((resolve) => {
    stopAll()
    const a = new Audio(audioUrl(path))
    a.playbackRate = rate
    current = a
    a.onended = () => resolve(true)
    a.onerror = () => resolve(false)
    a.play().catch(() => resolve(false))
  })
}

/**
 * Play a recording if we have it, otherwise speak the fallback text.
 * @returns {Promise<'file'|'tts'|'none'>}
 */
export async function playAudio({ audio, fallbackText, rate }) {
  if (hasRecording(audio)) {
    const ok = await playFile(audio, rate && rate < 1 ? Math.max(rate, 0.6) : 1)
    if (ok) return 'file'
  }
  if (fallbackText) {
    stopAll()
    const ok = await speak(fallbackText, { rate })
    return ok ? 'tts' : 'none'
  }
  return 'none'
}

/** Which source would be used, for labelling. */
export function audioSource({ audio, fallbackText }) {
  if (hasRecording(audio)) return 'file'
  if (fallbackText) return 'tts'
  return 'none'
}
