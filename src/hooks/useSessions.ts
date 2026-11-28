import { useEffect, useState } from 'react'
import { loadSessions } from '../services/storage/sessionStore'
import type { SessionRecord } from '../types'

export function useSessions() {
  const [s, setS] = useState<SessionRecord[] | null>(null)
  useEffect(() => {
    let alive = true
    loadSessions().then((r) => {
      if (alive) setS(r)
    })
    return () => {
      alive = false
    }
  }, [])
  return s
}
