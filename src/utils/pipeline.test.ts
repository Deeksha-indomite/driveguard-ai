import { describe, it, expect } from 'vitest'
import type { Landmark } from '../services/vision/faceLandmarkService'
import { computeFeatures } from '../services/vision/featureExtractionService'
import { BlinkTracker } from '../services/fatigue/blinkTracker'
import { FatigueEstimator } from '../services/fatigue/fatigueInferenceService'
import { maybeAlert, resetAlerts } from '../services/alerts/alertService'

function face(eyeH: number, mouthH: number): Landmark[] {
  const p: Landmark[] = Array.from({ length: 468 }, () => ({ x: 0, y: 0, z: 0 }))
  const eye = (ids: number[], x0: number) => {
    p[ids[0]] = { x: x0, y: 0.5, z: 0 }
    p[ids[3]] = { x: x0 + 0.2, y: 0.5, z: 0 }
    p[ids[1]] = { x: x0 + 0.05, y: 0.5 - eyeH / 2, z: 0 }
    p[ids[5]] = { x: x0 + 0.05, y: 0.5 + eyeH / 2, z: 0 }
    p[ids[2]] = { x: x0 + 0.15, y: 0.5 - eyeH / 2, z: 0 }
    p[ids[4]] = { x: x0 + 0.15, y: 0.5 + eyeH / 2, z: 0 }
  }
  eye([33, 160, 158, 133, 153, 144], 0.1)
  eye([362, 385, 387, 263, 373, 380], 0.6)
  p[78] = { x: 0.4, y: 0.8, z: 0 }
  p[308] = { x: 0.6, y: 0.8, z: 0 }
  p[13] = { x: 0.5, y: 0.8 - mouthH / 2, z: 0 }
  p[14] = { x: 0.5, y: 0.8 + mouthH / 2, z: 0 }
  return p
}

describe('EAR and MAR', () => {
  it('computes EAR for open eyes', () => {
    expect(computeFeatures(face(0.06, 0.04), 1, 1)!.ear).toBeCloseTo(0.3, 2)
  })
  it('computes a low EAR for closed eyes', () => {
    expect(computeFeatures(face(0.01, 0.04), 1, 1)!.ear).toBeLessThan(0.21)
  })
  it('computes MAR for a wide mouth', () => {
    expect(computeFeatures(face(0.06, 0.16), 1, 1)!.mar).toBeCloseTo(0.8, 2)
  })
  it('returns null when landmarks are missing', () => {
    expect(computeFeatures([], 1, 1)).toBeNull()
  })
  it('returns null for degenerate landmarks', () => {
    const p: Landmark[] = Array.from({ length: 468 }, () => ({ x: 0, y: 0, z: 0 }))
    expect(computeFeatures(p, 1, 1)).toBeNull()
  })
})

describe('BlinkTracker', () => {
  it('counts a blink', () => {
    const t = new BlinkTracker()
    t.update(0, 0.3, 0.2, true)
    t.update(100, 0.1, 0.2, true)
    const r = t.update(200, 0.3, 0.2, true)
    expect(r.blinks).toBe(1)
  })
  it('flags a long closure', () => {
    const t = new BlinkTracker()
    t.update(0, 0.1, 0.2, true)
    expect(t.update(1500, 0.1, 0.2, true).longClosure).toBe(true)
  })
  it('counts one yawn only once', () => {
    const t = new BlinkTracker()
    t.update(0, 0.3, 0.7, true)
    t.update(1600, 0.3, 0.7, true)
    expect(t.update(2000, 0.3, 0.7, true).yawns).toBe(1)
  })
  it('reports not ok when data is missing', () => {
    const r = new BlinkTracker().update(0, null, null, false)
    expect(r.ok).toBe(false)
    expect(r.ear).toBeNull()
  })
})

describe('FatigueEstimator', () => {
  function run(ok: boolean, closed: boolean, until: number) {
    const e = new FatigueEstimator()
    e.reset(0)
    for (let t = 0; t <= until; t += 100) e.push(t, ok, closed, 0)
    return e.infer(until, false)
  }
  it('is INSUFFICIENT DATA in the first 10 seconds', () => {
    expect(run(true, false, 5000).level).toBe('INSUFFICIENT DATA')
  })
  it('is INSUFFICIENT DATA when the face is missing', () => {
    expect(run(false, false, 15000).level).toBe('INSUFFICIENT DATA')
  })
  it('is LOW with eyes open', () => {
    expect(run(true, false, 15000).level).toBe('LOW')
  })
  it('is HIGH with eyes closed', () => {
    expect(run(true, true, 15000).level).toBe('HIGH')
  })
})

describe('Alert cooldown', () => {
  it('blocks repeat alerts inside the cooldown', () => {
    resetAlerts()
    expect(maybeAlert(0)).not.toBeNull()
    expect(maybeAlert(1000)).toBeNull()
    expect(maybeAlert(31000)).not.toBeNull()
  })
})
