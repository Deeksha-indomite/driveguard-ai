import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { saveSession, loadSessions, clearSessions } from '../services/storage/sessionStore'

const rec = (id: number) => ({ id, durationSec: 30, blinks: 5, yawns: 1, alerts: 0, peakRisk: 0.2 })

describe('IndexedDB session store', () => {
  it('saves sessions and loads them newest first', async () => {
    await clearSessions()
    await saveSession(rec(1))
    await saveSession(rec(2))
    const r = await loadSessions()
    expect(r.map((x) => x.id)).toEqual([2, 1])
  })
  it('clears all sessions', async () => {
    await saveSession(rec(3))
    await clearSessions()
    expect(await loadSessions()).toEqual([])
  })
})
