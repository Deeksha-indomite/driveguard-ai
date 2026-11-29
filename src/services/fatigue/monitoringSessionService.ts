import type { SessionRecord } from '../../types'

// Returns null for sessions shorter than 5 seconds (too little data to keep).
export function buildSession(startedAt: number, endedAt: number, blinks: number, yawns: number, alerts: number, peakRisk: number): SessionRecord | null {
  const durationSec = Math.round((endedAt - startedAt) / 1000)
  if (durationSec < 5) return null
  return { id: startedAt, durationSec, blinks, yawns, alerts, peakRisk: Math.min(1, Math.max(0, peakRisk)) }
}
