import type { SessionRecord } from '../../types'

const DB_NAME = 'driveguard'
const STORE = 'sessions'
const OLD_KEY = 'dg_sessions'
const MAX = 100

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function finished(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

let migrated = false

// One-time copy of sessions saved by the earlier localStorage version.
async function migrate() {
  if (migrated) return
  migrated = true
  try {
    const raw = localStorage.getItem(OLD_KEY)
    if (!raw) return
    const old = JSON.parse(raw) as SessionRecord[]
    const db = await open()
    const tx = db.transaction(STORE, 'readwrite')
    old.forEach((r) => tx.objectStore(STORE).put(r))
    await finished(tx)
    db.close()
    localStorage.removeItem(OLD_KEY)
  } catch {
    /* ignore */
  }
}

export async function saveSession(r: SessionRecord): Promise<void> {
  try {
    await migrate()
    const db = await open()
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    store.put(r)
    const keysReq = store.getAllKeys()
    keysReq.onsuccess = () => {
      const keys = (keysReq.result as number[]).sort((a, b) => a - b)
      keys.slice(0, Math.max(0, keys.length - MAX)).forEach((k) => store.delete(k))
    }
    await finished(tx)
    db.close()
  } catch {
    /* ignore */
  }
}

export async function loadSessions(): Promise<SessionRecord[]> {
  try {
    await migrate()
    const db = await open()
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).getAll()
    await finished(tx)
    db.close()
    return (req.result as SessionRecord[]).sort((a, b) => b.id - a.id)
  } catch {
    return []
  }
}

export async function clearSessions(): Promise<void> {
  try {
    const db = await open()
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).clear()
    await finished(tx)
    db.close()
  } catch {
    /* ignore */
  }
}
