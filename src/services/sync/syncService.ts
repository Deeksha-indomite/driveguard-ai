import { getUser } from './authService'
import { AWS_CFG } from './config'
import type { SessionRecord } from '../../types'

export function syncEnabled(): boolean {
  try {
    return localStorage.getItem('dg_sync') === 'true'
  } catch {
    return false
  }
}

// Sends summary numbers only. Never video or images.
export async function pushSession(r: SessionRecord): Promise<boolean> {
  if (!syncEnabled()) return false
  try {
    const u = await getUser()
    if (!u) return false
    const res = await fetch(AWS_CFG.apiUrl + '/journeys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + u.id_token },
      body: JSON.stringify({
        sessionId: r.id,
        durationSec: r.durationSec,
        blinks: r.blinks,
        yawns: r.yawns,
        alerts: r.alerts,
        peakRisk: r.peakRisk,
      }),
    })
    return res.ok
  } catch {
    return false
  }
}
