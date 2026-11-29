export type Calibration = { ear: number; mar: number; at: number }
export type Thresholds = { earClosed: number; marYawn: number }

const KEY = 'dg_calibration'
export const DEFAULT_TH: Thresholds = { earClosed: 0.21, marYawn: 0.45 }

export function median(a: number[]): number {
  const s = [...a].sort((x, y) => x - y)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

// Uncalibrated heuristic: "closed" is 75% of this person's open-eye EAR.
export function thresholdsFor(c: Calibration | null): Thresholds {
  if (!c) return DEFAULT_TH
  return {
    earClosed: Math.min(0.3, Math.max(0.15, c.ear * 0.75)),
    marYawn: Math.max(0.35, c.mar + 0.35),
  }
}

export function loadCalibration(): Calibration | null {
  try {
    const s = localStorage.getItem(KEY)
    return s ? (JSON.parse(s) as Calibration) : null
  } catch {
    return null
  }
}

export function saveCalibration(c: Calibration) {
  try {
    localStorage.setItem(KEY, JSON.stringify(c))
  } catch {
    /* ignore */
  }
}

export function clearCalibration() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}
