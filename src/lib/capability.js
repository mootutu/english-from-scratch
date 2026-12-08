import { useSyncExternalStore } from 'react'
import { englishVoices, hasEnglishVoice, hasSpeech, loadVoices, subscribeVoices } from './speech'

const ua = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent || '')

export function isWeChat() {
  return /MicroMessenger/i.test(ua())
}

/** iPhone / iPad (iPadOS reports itself as a Mac with touch). */
export function isIOS() {
  if (typeof navigator === 'undefined') return false
  return /iP(hone|ad|od)/.test(ua()) || (/Macintosh/.test(ua()) && navigator.maxTouchPoints > 1)
}

/** Safari itself on iOS (not Chrome / Firefox / Edge / WeChat, which wrap the same engine). */
export function isIOSSafari() {
  return isIOS() && /Safari/.test(ua()) && !/CriOS|FxiOS|EdgiOS|OPiOS|MicroMessenger|QQ\/|UCBrowser|Baidu/i.test(ua())
}

/** Desktop or Android Chrome (Google's speech recognition, which usually fails in mainland China). */
export function isChrome() {
  return /Chrome\//.test(ua()) && !/Edg\/|OPR\/|MicroMessenger|SamsungBrowser/.test(ua())
}

/** Running as an installed app (added to the home screen). */
export function isStandalone() {
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) return true
  } catch {
    /* ignore */
  }
  return typeof navigator !== 'undefined' && navigator.standalone === true
}

/** The browser offers microphone recording (MediaRecorder + getUserMedia, secure context). */
export function canRecord() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  if (window.isSecureContext === false) return false
  return typeof window.MediaRecorder === 'function' && typeof navigator.mediaDevices?.getUserMedia === 'function'
}

function recognitionClass() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

/** The SpeechRecognition API exists. That says nothing about whether it works: see probeRecognition(). */
export function hasRecognition() {
  return Boolean(recognitionClass())
}

/**
 * @returns {Promise<{speech: boolean, englishVoice: boolean, wechat: boolean, record: boolean, recognition: boolean}>}
 */
export async function detectCapabilities() {
  const speech = hasSpeech()
  const englishVoice = speech ? await hasEnglishVoice() : false
  return { speech, englishVoice, wechat: isWeChat(), record: canRecord(), recognition: hasRecognition() }
}

/* ---------- real speech-recognition test (never runs by itself) ---------- */

let lastProbe = null

/** Result of the last probeRecognition() in this page session, or null. */
export function lastRecognitionProbe() {
  return lastProbe
}

/**
 * Start a real English recognition session for a few seconds to see whether it works here.
 * Chrome sends audio to Google's servers, which usually fails in mainland China ("network").
 * Asks for the microphone, so only call it from a button the learner pressed.
 * Only a result, or no-speech / a normal end after the microphone started, counts as 'ok'.
 * The listening timer starts when audio capture starts (not while the permission prompt is open):
 * no answer by then means the service hangs ('network'). Never getting that far is 'unknown'.
 * `signal` (an AbortSignal) cancels the test: the microphone is released at once and the promise
 * resolves 'unknown' without replacing the last verdict (lastRecognitionProbe).
 * @param {{timeoutMs?: number, startTimeoutMs?: number, lang?: string, signal?: AbortSignal}} opts
 * @returns {Promise<'ok'|'network'|'unsupported'|'denied'|'unknown'>}
 */
export function probeRecognition({ timeoutMs = 8000, startTimeoutMs = 20000, lang = 'en-US', signal } = {}) {
  if (signal?.aborted) return Promise.resolve('unknown')
  const SR = recognitionClass()
  if (!SR) {
    lastProbe = 'unsupported'
    return Promise.resolve(lastProbe)
  }
  return new Promise((resolve) => {
    let rec
    let done = false
    let timer = null
    const onAbort = () => finish('unknown', { cancelled: true })
    const finish = (result, { cancelled = false } = {}) => {
      if (done) return
      done = true
      clearTimeout(timer)
      signal?.removeEventListener?.('abort', onAbort)
      if (!cancelled) lastProbe = result
      try {
        rec.onresult = rec.onerror = rec.onend = rec.onaudiostart = null
        rec.abort()
      } catch {
        /* ignore */
      }
      resolve(result)
    }
    try {
      rec = new SR()
      rec.lang = lang
      rec.interimResults = false
      rec.continuous = false
      rec.maxAlternatives = 1
    } catch {
      lastProbe = 'unsupported'
      resolve(lastProbe)
      return
    }
    signal?.addEventListener?.('abort', onAbort)
    let listening = false
    rec.onaudiostart = () => {
      listening = true
      clearTimeout(timer)
      // Listening now: a working service answers (result or no-speech) well within this.
      timer = setTimeout(() => finish('network'), timeoutMs)
    }
    rec.onresult = () => finish('ok')
    rec.onerror = (e) => {
      const code = e?.error
      if (code === 'network') finish('network')
      else if (code === 'not-allowed' || code === 'audio-capture') finish('denied')
      // Chrome reports a blocked or unreachable service as service-not-allowed.
      else if (code === 'service-not-allowed') finish('network')
      // Silence after the microphone started means the service answered: recognition works.
      else if (code === 'no-speech') finish(listening ? 'ok' : 'unknown')
      else if (code === 'aborted') finish('unknown')
      else finish('unsupported')
    }
    // Ending on its own after listening, without an error, means the service answered.
    rec.onend = () => finish(listening ? 'ok' : 'unknown')
    // Permission prompt still open, or the session never started: no verdict.
    timer = setTimeout(() => finish('unknown'), startTimeoutMs)
    try {
      rec.start()
    } catch {
      finish('unsupported')
    }
  })
}

/* ---------- 添加到主屏幕 (beforeinstallprompt is fired once, early) ---------- */

let installEvent = null
let installed = false
let installListening = false
const installSubs = new Set()
const notifyInstall = () => installSubs.forEach((fn) => fn())

/** Start keeping the beforeinstallprompt event. Call once at startup (main.jsx). */
export function listenForInstallPrompt() {
  if (installListening || typeof window === 'undefined') return
  installListening = true
  window.addEventListener('beforeinstallprompt', (e) => {
    // Keep the browser's own mini-bar away; InstallPrompt shows a calmer card instead.
    e.preventDefault()
    installEvent = e
    notifyInstall()
  })
  window.addEventListener('appinstalled', () => {
    installEvent = null
    installed = true
    notifyInstall()
  })
}

const installSnapshot = { event: null, installed: false }
let installSnap = installSnapshot
function getInstallSnapshot() {
  if (installSnap.event !== installEvent || installSnap.installed !== installed) {
    installSnap = { event: installEvent, installed }
  }
  return installSnap
}

function subscribeInstall(fn) {
  listenForInstallPrompt()
  installSubs.add(fn)
  return () => installSubs.delete(fn)
}

/** React hook: { event: the saved beforeinstallprompt or null, installed: boolean }. */
export function useInstallPrompt() {
  return useSyncExternalStore(subscribeInstall, getInstallSnapshot, getInstallSnapshot)
}

/** Show the browser's install dialog. @returns {Promise<'accepted'|'dismissed'|'unavailable'>} */
export async function promptInstall() {
  const e = installEvent
  if (!e) return 'unavailable'
  installEvent = null // the event can only be used once
  notifyInstall()
  try {
    await e.prompt()
    const choice = await e.userChoice
    if (choice?.outcome === 'accepted') installed = true
    notifyInstall()
    return choice?.outcome === 'accepted' ? 'accepted' : 'dismissed'
  } catch {
    return 'unavailable'
  }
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
