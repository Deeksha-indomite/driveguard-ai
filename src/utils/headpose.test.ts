import { describe, it, expect } from 'vitest'
import type { Landmark } from '../services/vision/faceLandmarkService'
import { computePose } from '../services/vision/headPoseService'
import { HeadPoseTracker } from '../services/fatigue/headPoseTracker'

function face(noseX = 0.5, rightEyeY = 0.4): Landmark[] {
  const p: Landmark[] = Array.from({ length: 468 }, () => ({ x: 0, y: 0, z: 0 }))
  p[33] = { x: 0.3, y: 0.4, z: 0 }
  p[263] = { x: 0.7, y: rightEyeY, z: 0 }
  p[1] = { x: noseX, y: 0.55, z: 0 }
  p[152] = { x: 0.5, y: 0.8, z: 0 }
  return p
}

describe('head pose', () => {
  it('computes a neutral pose', () => {
    const r = computePose(face(), 1, 1)!
    expect(r.yaw).toBeCloseTo(0, 2)
    expect(r.pitch).toBeCloseTo(0.375, 2)
    expect(r.roll).toBeCloseTo(0, 2)
  })
  it('detects a head turn through yaw', () => {
    expect(computePose(face(0.6), 1, 1)!.yaw).toBeCloseTo(0.25, 2)
  })
  it('detects a head tilt through roll', () => {
    expect(computePose(face(0.5, 0.5), 1, 1)!.roll).toBeCloseTo(14.04, 1)
  })
  it('returns null for missing landmarks', () => {
    expect(computePose([], 1, 1)).toBeNull()
  })
  it('flags a sustained change but not a brief one', () => {
    const t = new HeadPoseTracker()
    const ok = { yaw: 0, pitch: 0.4, roll: 0 }
    const off = { yaw: 0.5, pitch: 0.4, roll: 0 }
    for (let i = 0; i < 100; i++) t.update(i * 100, ok)
    expect(t.update(10000, off).changed).toBe(false)
    expect(t.update(10200, ok).changes).toBe(0)
    let r = t.update(11000, off)
    for (let i = 0; i <= 20; i++) r = t.update(11000 + i * 100, off)
    expect(r.changed).toBe(true)
    expect(r.changes).toBe(1)
  })
})
