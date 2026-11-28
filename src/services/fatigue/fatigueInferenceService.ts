export type Level = 'INSUFFICIENT DATA' | 'LOW' | 'ELEVATED' | 'HIGH'
export type Inference = { level: Level; score: number | null; perclos: number | null; confidence: number }

type Sample = { t: number; ok: boolean; closed: boolean; yawns: number }

// Transparent baseline. Weights and cut-offs are uncalibrated, NOT a validated model.
export class FatigueEstimator {
  private s: Sample[] = []
  private start = 0

  reset(t: number) {
    this.s = []
    this.start = t
  }

  push(t: number, ok: boolean, closed: boolean, yawns: number) {
    this.s.push({ t, ok, closed, yawns })
    while (this.s.length && t - this.s[0].t > 30000) this.s.shift()
  }

  infer(t: number, longClosure: boolean): Inference {
    const n = this.s.length
    const good = this.s.filter((x) => x.ok)
    const confidence = n ? good.length / n : 0
    if (t - this.start < 10000 || n < 30 || confidence < 0.6) {
      return { level: 'INSUFFICIENT DATA', score: null, perclos: null, confidence }
    }
    const perclos = good.filter((x) => x.closed).length / good.length
    const recentYawns = this.s[n - 1].yawns - this.s[0].yawns
    const score = Math.min(1, perclos * 2.5 + (longClosure ? 0.3 : 0) + Math.min(recentYawns, 3) * 0.1)
    const level: Level = score >= 0.6 ? 'HIGH' : score >= 0.3 ? 'ELEVATED' : 'LOW'
    return { level, score, perclos, confidence }
  }
}
