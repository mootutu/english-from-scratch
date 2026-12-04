import { useSyncExternalStore } from 'react'
import { englishVoices, hasEnglishVoice, hasSpeech, loadVoices, subscribeVoices } from './speech'

export function isWeChat() {
  return /MicroMessenger/i.test(navigator.userAgent)
}

/** @returns {Promise<{speech: boolean, englishVoice: boolean, wechat: boolean}>} */
export async function detectCapabilities() {
  const speech = hasSpeech()
  const englishVoice = speech ? await hasEnglishVoice() : false
  return { speech, englishVoice, wechat: isWeChat() }
}

/* ---------- can this device speak English? (cached, live) ---------- */

// null while still checking, then true / false. Updated when the browser reports new voices.
let canSpeak = null
let started = false
const subscribers = new Set()

function set(value) {
  if (value === canSpeak) return
  canSpeak = value
  subscribers.forEach((fn) => fn())
}

function start() {
  if (started) return
  started = true
  if (!hasSpeech()) {
    set(false)
    return
  }
  subscribeVoices((voices) => set(englishVoices(voices).length > 0))
  const check = () =>
    loadVoices().then((voices) => {
      if (englishVoices(voices).length) set(true)
      else if (canSpeak !== true) set(false)
    })
  check()
  // Voices can arrive late (slow Android start) or after installing a voice pack.
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && canSpeak === false) check()
    })
  }
}

function subscribe(fn) {
  start()
  subscribers.add(fn)
  return () => subscribers.delete(fn)
}

function getCanSpeak() {
  return canSpeak
}

/** Current answer without subscribing: null (unknown yet), true or false. */
export function canSpeakEnglish() {
  start()
  return canSpeak
}

/** React hook: null while checking, then whether TTS has an English voice. */
export function useCanSpeak() {
  return useSyncExternalStore(subscribe, getCanSpeak, getCanSpeak)
}
