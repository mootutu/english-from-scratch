import { useEffect } from 'react'
import { playAudio, stopAll } from '../../lib/audio'

/** Play a sound once shortly after mount (blocked autoplay is ignored; the play button still works). */
export function useAutoPlay({ audio, text, enabled = true }) {
  useEffect(() => {
    if (!enabled || (!audio && !text)) return undefined
    let cancelled = false
    const t = setTimeout(() => {
      if (!cancelled) playAudio({ audio, fallbackText: text }).catch(() => {})
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(t)
      stopAll()
    }
  }, [audio, text, enabled])
}
