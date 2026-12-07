import { useCallback, useEffect, useRef, useState } from 'react'
import { stopAll } from '../../lib/audio'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Play a list of sounds one after another with a "current index" for highlighting.
 * playOne(i) must resolve to 'file' | 'tts' | 'none'; 'none' (cut off by another sound,
 * or nothing could be played) ends the sequence so we never talk over the new sound.
 *
 * Shadowing (runShadow): each line is played ('listen'), then a silent pause for the learner to
 * repeat it ('repeat'), or, for the learner's role, only the pause ('say'). It can be paused and
 * resumed: a pause during 'listen' replays that line; a pause during 'repeat' / 'say' gives the
 * full pause again.
 */
export default function usePlaySequence() {
  const [current, setCurrent] = useState(null)
  const [running, setRunning] = useState(false)
  const [phase, setPhaseState] = useState(null) // 'listen' | 'repeat' | 'say' | null (shadowing only)
  const [pauseMs, setPauseMs] = useState(0) // length of the current repeat / say pause
  const [paused, setPaused] = useState(null) // { index, phase, pauseMs } while a shadowing run is paused
  const [stepKey, setStepKey] = useState(0) // changes on every shadowing step (restarts CSS timers)
  const tokenRef = useRef(0)
  const curRef = useRef(null)
  const phaseRef = useRef(null)
  const pauseRef = useRef(0)
  const shadowRef = useRef(null) // { count, step } of the last shadowing run

  useEffect(
    () => () => {
      tokenRef.current += 1
      stopAll()
    },
    [],
  )

  const setCur = useCallback((i) => {
    curRef.current = i
    setCurrent(i)
  }, [])

  const setPhase = useCallback((p, ms = 0) => {
    phaseRef.current = p
    pauseRef.current = ms
    setPhaseState(p)
    setPauseMs(ms)
    setStepKey((k) => k + 1)
  }, [])

  const stop = useCallback(() => {
    tokenRef.current += 1
    stopAll()
    setCur(null)
    setPhase(null)
    setPaused(null)
    setRunning(false)
  }, [setCur, setPhase])

  /** @returns {Promise<boolean>} true when the whole list was played */
  const run = useCallback(
    async (count, playOne, { gap = 450 } = {}) => {
      tokenRef.current += 1
      const token = tokenRef.current
      const alive = () => tokenRef.current === token
      setPaused(null)
      setPhase(null)
      setRunning(true)
      for (let i = 0; i < count; i += 1) {
        if (!alive()) return false
        setCur(i)
        const used = await playOne(i)
        if (!alive()) return false
        if (used === 'none') {
          setCur(null)
          setRunning(false)
          return false
        }
        if (i < count - 1) await wait(gap)
      }
      if (!alive()) return false
      setCur(null)
      setRunning(false)
      return true
    },
    [setCur, setPhase],
  )

  /**
   * Shadowing run.
   * @param {number} count number of lines
   * @param {(i: number) => Promise<{ used: 'file'|'tts'|'none'|'role', pauseMs: number }>} step
   *   plays line i (or not, for the learner's role: used 'role') and says how long to pause after it
   * @param {{ from?: number, resume?: { phase: string, pauseMs: number } }} opts
   * @returns {Promise<boolean>} true when every line was done
   */
  const runShadow = useCallback(
    async (count, step, { from = 0, resume = null } = {}) => {
      tokenRef.current += 1
      const token = tokenRef.current
      const alive = () => tokenRef.current === token
      shadowRef.current = { count, step }
      setPaused(null)
      setRunning(true)
      for (let i = from; i < count; i += 1) {
        if (!alive()) return false
        setCur(i)
        let after
        if (resume && i === from && resume.phase !== 'listen') {
          after = { used: resume.phase === 'say' ? 'role' : 'tts', pauseMs: resume.pauseMs }
        } else {
          setPhase('listen')
          after = await step(i)
          if (!alive()) return false
          if (after.used === 'none') {
            setCur(null)
            setPhase(null)
            setRunning(false)
            return false
          }
        }
        setPhase(after.used === 'role' ? 'say' : 'repeat', after.pauseMs)
        await wait(after.pauseMs)
        if (!alive()) return false
      }
      setCur(null)
      setPhase(null)
      setRunning(false)
      return true
    },
    [setCur, setPhase],
  )

  /** Pause a shadowing run where it is. */
  const pause = useCallback(() => {
    if (curRef.current == null || !phaseRef.current) return
    tokenRef.current += 1
    stopAll()
    setPaused({ index: curRef.current, phase: phaseRef.current, pauseMs: pauseRef.current })
    setRunning(false)
  }, [])

  /** Resume a paused shadowing run. @returns {Promise<boolean>} like runShadow */
  const resume = useCallback(async () => {
    const p = paused
    const s = shadowRef.current
    if (!p || !s) return false
    return runShadow(s.count, s.step, { from: p.index, resume: p })
  }, [paused, runShadow])

  /** Play one item (e.g. a tapped line), cancelling any running sequence. */
  const playSingle = useCallback(
    async (i, playOne) => {
      tokenRef.current += 1
      const token = tokenRef.current
      setRunning(false)
      setPaused(null)
      setPhase(null)
      setCur(i)
      await playOne(i)
      if (tokenRef.current === token) setCur(null)
    },
    [setCur, setPhase],
  )

  return { current, running, phase, pauseMs, paused, stepKey, run, runShadow, pause, resume, stop, playSingle }
}
