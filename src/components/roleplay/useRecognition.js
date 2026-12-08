import { useCallback, useEffect, useRef, useState } from 'react'
import { stopAll } from '../../lib/audio'

const MAX_LISTEN_MS = 12000

function recognitionClass() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

/**
 * One English speech-recognition session at a time (role-play answers).
 * Only start it from a button the learner pressed, after lib/capability probeRecognition() said 'ok'.
 * The microphone is released when a phrase ends, on stop(), after 12 s, when the page is hidden
 * and when the component unmounts.
 *
 * start({ onResult(transcripts: string[]), onError(code) }):
 *   onResult gets the recognition alternatives, best first (never empty);
 *   onError gets 'no-speech' | 'network' | 'denied' | 'unsupported' | 'failed'
 *   (an abort by stop() / unmount reports nothing).
 * @returns {{ state: 'idle'|'starting'|'listening', interim: string, start: Function, stop: Function, abort: Function }}
 */
export default function useRecognition({ lang = 'en-US' } = {}) {
  const [state, setState] = useState('idle')
  const [interim, setInterim] = useState('')
  const recRef = useRef(null)
  const timerRef = useRef(null)

  const release = useCallback((rec) => {
    clearTimeout(timerRef.current)
    timerRef.current = null
    if (!rec) return
    rec.onresult = rec.onerror = rec.onend = rec.onaudiostart = rec.onstart = null
    try {
      rec.abort()
    } catch {
      /* already ended */
    }
    if (recRef.current === rec) recRef.current = null
  }, [])

  /** Drop the session without reporting anything (leaving, hiding the page, the line moved on). */
  const abort = useCallback(() => {
    const rec = recRef.current
    if (!rec) return
    release(rec)
    setState('idle')
    setInterim('')
  }, [release])

  /** Stop listening now and use what was heard so far. */
  const stop = useCallback(() => {
    const rec = recRef.current
    if (!rec) return
    try {
      rec.stop()
    } catch {
      abort()
    }
  }, [abort])

  const start = useCallback(
    ({ onResult, onError } = {}) => {
      const SR = recognitionClass()
      if (!SR) {
        onError?.('unsupported')
        return
      }
      abort()
      stopAll() // the partner's voice must not be heard as the learner's answer
      let rec
      try {
        rec = new SR()
        rec.lang = lang
        rec.continuous = false
        rec.interimResults = true
        rec.maxAlternatives = 3
      } catch {
        onError?.('unsupported')
        return
      }
      recRef.current = rec
      let finals = null
      let lastInterim = ''
      let failed = null
      rec.onstart = () => {
        if (recRef.current === rec) setState('listening')
      }
      rec.onaudiostart = () => {
        if (recRef.current === rec) setState('listening')
      }
      rec.onresult = (e) => {
        let text = ''
        for (let i = 0; i < e.results.length; i += 1) {
          const r = e.results[i]
          if (r.isFinal) {
            const alts = []
            for (let k = 0; k < r.length; k += 1) if (r[k]?.transcript) alts.push(r[k].transcript.trim())
            if (alts.length) finals = alts
          } else {
            text += r[0]?.transcript || ''
          }
        }
        lastInterim = text.trim() || lastInterim
        if (recRef.current === rec) setInterim(finals?.[0] || lastInterim)
      }
      rec.onerror = (e) => {
        const code = e?.error
        if (code === 'aborted') return
        if (code === 'no-speech') failed = 'no-speech'
        else if (code === 'network' || code === 'service-not-allowed') failed = 'network'
        else if (code === 'not-allowed' || code === 'audio-capture') failed = 'denied'
        else if (code === 'language-not-supported') failed = 'unsupported'
        else failed = 'failed'
      }
      rec.onend = () => {
        if (recRef.current !== rec) return
        release(rec)
        setState('idle')
        setInterim('')
        // Some engines (Safari) end without a final result: use the last interim text then.
        const heard = finals || (lastInterim ? [lastInterim] : null)
        if (heard) onResult?.(heard)
        else onError?.(failed || 'no-speech')
      }
      setState('starting')
      setInterim('')
      try {
        rec.start()
      } catch {
        release(rec)
        setState('idle')
        onError?.('failed')
        return
      }
      timerRef.current = setTimeout(() => {
        try {
          rec.stop()
        } catch {
          /* ignore */
        }
      }, MAX_LISTEN_MS)
    },
    [abort, lang, release],
  )

  // Never keep the microphone: hidden page or leaving.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') abort()
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      abort()
    }
  }, [abort])

  return { state, interim, start, stop, abort }
}
