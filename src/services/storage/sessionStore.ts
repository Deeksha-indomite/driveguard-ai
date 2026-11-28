import type { SessionRecord } from '../../types'

const KEY = 'dg_sessions'

export function loadSessions(): SessionRecord[] {
  try {
    const s = localStorage.getItem(KEY)
    return s ? (JSON.parse(s) as SessionRecord[]) : []
  } catch {
    return []
  }
}

export function saveSession(r: SessionRecord) {
  try {
    localStorage.setItem(KEY, JSON.stringify([r, ...loadSessions()].slice(0, 100)))
  } catch {
    /* ignore */
  }
}
