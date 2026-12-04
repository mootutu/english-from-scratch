// Text-to-speech wrapper around window.speechSynthesis.
// - voices load asynchronously on many mobile browsers (voiceschanged)
// - picks an en-US voice by default (or the learner's saved voiceURI)
// - speaks item.say when present (numbers, heteronyms, abbreviations)
import { getState } from './storage'

const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined
let voicesCache = []
let voicesReady = null

export function hasSpeech() {
  return Boolean(synth && typeof window.SpeechSynthesisUtterance === 'function')
}

export function loadVoices() {
  if (!hasSpeech()) return Promise.resolve([])
  if (voicesReady) return voicesReady
  voicesReady = new Promise((resolve) => {
    const done = () => {
      voicesCache = synth.getVoices()
      if (voicesCache.length) resolve(voicesCache)
    }
    done()
    if (voicesCache.length) return
    synth.addEventListener?.('voiceschanged', done)
    // Some browsers never fire voiceschanged; give up after 2s.
    setTimeout(() => {
      voicesCache = synth.getVoices()
      resolve(voicesCache)
    }, 2000)
  })
  return voicesReady
}

export function englishVoices(voices = voicesCache) {
  return voices.filter((v) => /^en(-|_|$)/i.test(v.lang))
}

export function pickVoice(voices = voicesCache) {
  const { voiceURI, accent } = getState().settings
  const en = englishVoices(voices)
  if (!en.length) return null
  const saved = voiceURI && en.find((v) => v.voiceURI === voiceURI)
  if (saved) return saved
  const wanted = accent === 'uk' ? /en[-_]GB/i : /en[-_]US/i
  const regional = en.filter((v) => wanted.test(v.lang))
  const pool = regional.length ? regional : en
  // Prefer local, non-novelty voices.
  return (
    pool.find((v) => v.localService && /samantha|alex|google|microsoft|natural/i.test(v.name)) ||
    pool.find((v) => v.localService) ||
    pool[0]
  )
}

export async function hasEnglishVoice() {
  const voices = await loadVoices()
  return englishVoices(voices).length > 0
}

export function stopSpeaking() {
  if (hasSpeech()) synth.cancel()
}

/**
 * Speak text. Resolves when finished (or immediately on failure).
 * @param {string} text
 * @param {{rate?: number}} opts
 */
export async function speak(text, { rate } = {}) {
  if (!hasSpeech() || !text) return false
  await loadVoices()
  const voice = pickVoice()
  if (!voice) return false
  synth.cancel()
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text)
    u.voice = voice
    u.lang = voice.lang
    u.rate = rate ?? getState().settings.rate ?? 0.8
    u.onend = () => resolve(true)
    u.onerror = () => resolve(false)
    synth.speak(u)
  })
}

/** Speak a content item, honouring its `say` override. */
export function speakItem(item, opts) {
  return speak(item?.say || item?.en || item?.word || item?.text, opts)
}
