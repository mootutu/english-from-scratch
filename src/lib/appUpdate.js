// A new version of the app (service worker) is active. We never reload on our own in the middle of
// a lesson or test: Layout shows a notice to update, and reloads when the learner goes to 今日 / 地图.
import { useSyncExternalStore } from 'react'

let ready = false
const subs = new Set()

/** Called by registerSW's onNeedReload (src/main.jsx). */
export function markUpdateReady() {
  if (ready) return
  ready = true
  subs.forEach((fn) => fn())
}

function subscribe(fn) {
  subs.add(fn)
  return () => subs.delete(fn)
}

const get = () => ready

/** React hook: true once a new version is waiting for a reload. */
export function useUpdateReady() {
  return useSyncExternalStore(subscribe, get, get)
}
