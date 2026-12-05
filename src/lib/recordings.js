// Learner recordings (Blob) in IndexedDB, only on this device (docs/ROADMAP.md, 数据模型).
// Every call fails softly: when IndexedDB is missing or blocked (private mode, some WebViews)
// reads resolve to null and writes resolve to false, so recording still works for the session.

const DB_NAME = 'efs-recordings'
const STORE = 'takes'
const VERSION = 1

let dbPromise = null

function openDb() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    let req
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null)
        return
      }
      req = indexedDB.open(DB_NAME, VERSION)
    } catch {
      resolve(null)
      return
    }
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    req.onsuccess = () => {
      const db = req.result
      // Another tab upgraded the database: let it, and reopen next time.
      db.onversionchange = () => {
        db.close()
        dbPromise = null
      }
      resolve(db)
    }
    req.onerror = () => resolve(null)
    req.onblocked = () => resolve(null)
  }).then((db) => {
    if (!db) dbPromise = null // try again next time
    return db
  })
  return dbPromise
}

/** Run one request in a transaction; resolves with its result, or `fallback` on any failure. */
async function run(mode, makeRequest, fallback) {
  const db = await openDb()
  if (!db) return fallback
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, mode)
      const req = makeRequest(tx.objectStore(STORE))
      let result = fallback
      req.onsuccess = () => {
        result = req.result
      }
      tx.oncomplete = () => resolve(mode === 'readonly' ? (result ?? fallback) : true)
      tx.onerror = () => resolve(fallback)
      tx.onabort = () => resolve(fallback)
    } catch {
      resolve(fallback)
    }
  })
}

/**
 * Save a take. Stored as { blob, type, savedAt, text } so the type survives browsers that drop it,
 * and so a take is only shown again for the text it was recorded for (keys stay few and stable).
 * @param {string} [text] what was read aloud
 * @returns {Promise<boolean>} whether it was saved
 */
export function put(key, blob, text = null) {
  if (!key || !blob) return Promise.resolve(false)
  return run('readwrite', (store) => store.put({ blob, type: blob.type || '', savedAt: Date.now(), text }, key), false)
}

/** @returns {Promise<{blob: Blob, text: string|null}|null>} */
export async function getTake(key) {
  if (!key) return null
  const rec = await run('readonly', (store) => store.get(key), null)
  if (!rec) return null
  let blob = rec.blob instanceof Blob ? rec.blob : rec instanceof Blob ? rec : null
  if (!blob) return null
  if (!blob.type && rec.type) blob = new Blob([blob], { type: rec.type })
  return { blob, text: typeof rec.text === 'string' ? rec.text : null }
}

/** @returns {Promise<Blob|null>} */
export async function get(key) {
  return (await getTake(key))?.blob || null
}

/** @returns {Promise<boolean>} */
export function del(key) {
  if (!key) return Promise.resolve(false)
  return run('readwrite', (store) => store.delete(key), false)
}

/** Remove every saved take. @returns {Promise<boolean>} */
export function clear() {
  return run('readwrite', (store) => store.clear(), false)
}
