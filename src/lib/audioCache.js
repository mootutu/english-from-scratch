// Offline audio. <audio> always asks for byte ranges, and the server answers 206, which the
// service worker can't cache, so playing a file never fills the cache. Instead, once the service
// worker is running, fetch each recording in full (200) into the efs-audio cache; the SW route
// (vite.config.js, rangeRequests) then answers <audio>'s range requests from those full files.
import manifest from '../../content/audio-manifest.json'
import { audioUrl } from './audio'

/** Must match runtimeCaching cacheName in vite.config.js. */
export const AUDIO_CACHE = 'efs-audio'

let started = false

export async function warmAudioCache() {
  if (started) return
  started = true
  try {
    if (typeof caches === 'undefined' || !('serviceWorker' in navigator)) return
    await navigator.serviceWorker.ready
    if (navigator.connection?.saveData) return
    const cache = await caches.open(AUDIO_CACHE)
    for (const path of manifest.files) {
      const url = new URL(audioUrl(path), window.location.href).href
      if (await cache.match(url)) continue
      try {
        const res = await fetch(url)
        if (res.status === 200) await cache.put(url, res)
      } catch {
        // Offline or blocked: try again on the next visit.
        started = false
        return
      }
    }
  } catch {
    /* Cache Storage unavailable (private mode, some WebViews): audio plays from the network */
  }
}
