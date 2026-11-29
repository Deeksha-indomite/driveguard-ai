import type { Pose } from '../vision/headPoseService'
import { median } from '../storage/calibrationStore'

export type PoseMetrics = { label: string; changed: boolean; changes: number }
export const NO_POSE: PoseMetrics = { label: '-', changed: false, changes: 0 }

// Uncalibrated demonstration thresholds, relative to this session's own baseline.
const YAW = 0.25
const PITCH = 0.15
const ROLL = 20
const HOLD_MS = 1500
const BASE_N = 100

export class HeadPoseTracker {
  changes = 0
  private base: Pose | null = null
  private samples: Pose[] = []
  private since: number | null = null
  private counted = false

  reset() {
    this.changes = 0
    this.base = null
    this.samples = []
    this.since = null
    this.counted = false
  }

  update(t: number, p: Pose | null): PoseMetrics {
    if (!p) {
      this.since = null
      this.counted = false
      return { label: 'No face', changed: false, changes: this.changes }
    }
    if (!this.base) {
      this.samples.push(p)
      if (this.samples.length >= BASE_N) {
        this.base = {
          yaw: median(this.samples.map((s) => s.yaw)),
          pitch: median(this.samples.map((s) => s.pitch)),
          roll: median(this.samples.map((s) => s.roll)),
        }
      }
      return { label: 'Learning baseline...', changed: false, changes: this.changes }
    }
    const off =
      Math.abs(p.yaw - this.base.yaw) > YAW ||
      Math.abs(p.pitch - this.base.pitch) > PITCH ||
      Math.abs(p.roll - this.base.roll) > ROLL
    if (off) {
      if (this.since === null) this.since = t
      else if (!this.counted && t - this.since >= HOLD_MS) {
        this.changes++
        this.counted = true
      }
    } else {
      this.since = null
      this.counted = false
    }
    const changed = off && this.since !== null && t - this.since >= HOLD_MS
    return { label: changed ? 'Head position changed' : 'Normal', changed, changes: this.changes }
  }
}
