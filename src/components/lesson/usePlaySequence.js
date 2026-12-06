import { useCallback, useEffect, useRef, useState } from 'react'
import { stopAll } from '../../lib/audio'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Play a list of sounds one after another with a "current index" for highlighting.
 * playOne(i) must resolve to 'file' | 'tts' | 'none'; 'none' (cut off by another sound,
 * or nothing could be played) ends the sequence so we never talk over the new sound.
 */
export default function usePlaySequence() {
  const [current, setCurrent] = useState(null)
  const [running, setRunning] = useState(false)
  const tokenRef = useRef(0)

  useEffect(
    () => () => {
      tokenRef.current += 1
      stopAll()
    },
    [],
  )

  const stop = useCallback(() => {
    tokenRef.current += 1
    stopAll()
    setCurrent(null)
    setRunning(false)
  }, [])

  /** @returns {Promise<boolean>} true when the whole list was played */
  const run = useCallback(async (count, playOne, { gap = 450 } = {}) => {
    tokenRef.current += 1
    const token = tokenRef.current
    const alive = () => tokenRef.current === token
    setRunning(true)
    for (let i = 0; i < count; i += 1) {
      if (!alive()) return false
      setCurrent(i)
      const used = await playOne(i)
      if (!alive()) return false
      if (used === 'none') {
        setCurrent(null)
        setRunning(false)
        return false
      }
      if (i < count - 1) await wait(gap)
    }
    if (!alive()) return false
    setCurrent(null)
    setRunning(false)
    return true
  }, [])

  /** Play one item (e.g. a tapped line), cancelling any running sequence. */
  const playSingle = useCallback(async (i, playOne) => {
    tokenRef.current += 1
    const token = tokenRef.current
    setRunning(false)
    setCurrent(i)
    await playOne(i)
    if (tokenRef.current === token) setCurrent(null)
  }, [])

  return { current, running, run, stop, playSingle }
}
