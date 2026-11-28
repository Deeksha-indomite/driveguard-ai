export type Metrics = {
  ear: number | null
  mar: number | null
  closed: boolean
  longClosure: boolean
  blinks: number
  yawns: number
  ok: boolean
}

// Uncalibrated demonstration thresholds. Not clinically validated.
const EAR_CLOSED = 0.21
const MAR_YAWN = 0.45

export class BlinkTracker {
  blinks = 0
  yawns = 0
  private closedSince: number | null = null
  private yawnSince: number | null = null
  private yawnCounted = false

  reset() {
    this.blinks = 0
    this.yawns = 0
    this.closedSince = null
    this.yawnSince = null
    this.yawnCounted = false
  }

  update(t: number, ear: number | null, mar: number | null, ok: boolean): Metrics {
    if (!ok || ear === null || mar === null) {
      this.closedSince = null
      this.yawnSince = null
      this.yawnCounted = false
      return { ear: null, mar: null, closed: false, longClosure: false, blinks: this.blinks, yawns: this.yawns, ok: false }
    }
    const closed = ear < EAR_CLOSED
    if (closed && this.closedSince === null) this.closedSince = t
    if (!closed && this.closedSince !== null) {
      const dur = t - this.closedSince
      if (dur >= 60 && dur < 800) this.blinks++
      this.closedSince = null
    }
    const longClosure = closed && this.closedSince !== null && t - this.closedSince >= 1000

    if (mar > MAR_YAWN) {
      if (this.yawnSince === null) this.yawnSince = t
      else if (!this.yawnCounted && t - this.yawnSince >= 1000) {
        this.yawns++
        this.yawnCounted = true
      }
    } else {
      this.yawnSince = null
      this.yawnCounted = false
    }
    return { ear, mar, closed, longClosure, blinks: this.blinks, yawns: this.yawns, ok: true }
  }
}

