import 'fake-indexeddb/auto'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { buildSession } from '../services/fatigue/monitoringSessionService'
import { saveSession, loadSessions, clearSessions } from '../services/storage/sessionStore'
import { maybeAlert, resetAlerts } from '../services/alerts/alertService'

afterEach(() => vi.unstubAllGlobals())

describe('session state', () => {
  it('drops sessions shorter than 5 seconds', () => {
    expect(buildSession(0, 4000, 1, 0, 0, 0.1)).toBeNull()
  })
  it('builds a record for a normal session', () => {
    expect(buildSession(1000, 61000, 12, 2, 1, 0.7)).toEqual({ id: 1000, durationSec: 60, blinks: 12, yawns: 2, alerts: 1, peakRisk: 0.7 })
  })
  it('clamps peak risk to 0-1', () => {
    expect(buildSession(0, 10000, 0, 0, 0, 3)!.peakRisk).toBe(1)
    expect(buildSession(0, 10000, 0, 0, 0, -1)!.peakRisk).toBe(0)
  })
  it('keeps only the newest 100 sessions', async () => {
    await clearSessions()
    for (let i = 1; i <= 105; i++) await saveSession({ id: i, durationSec: 10, blinks: 0, yawns: 0, alerts: 0, peakRisk: 0 })
    const r = await loadSessions()
    expect(r.length).toBe(100)
    expect(r[0].id).toBe(105)
  })
})

describe('offline behaviour', () => {
  it('stores and loads sessions with no network', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    await clearSessions()
    await saveSession({ id: 1, durationSec: 20, blinks: 3, yawns: 0, alerts: 0, peakRisk: 0.2 })
    expect((await loadSessions()).length).toBe(1)
  })
  it('alerts still fire with no network', () => {
    vi.stubGlobal('navigator', { onLine: false })
    resetAlerts()
    expect(maybeAlert(0)).not.toBeNull()
  })
})
