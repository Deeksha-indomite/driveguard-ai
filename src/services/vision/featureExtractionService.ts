import type { Landmark } from './faceLandmarkService'

const RIGHT_EYE = [33, 160, 158, 133, 153, 144]
const LEFT_EYE = [362, 385, 387, 263, 373, 380]
const MOUTH = { top: 13, bottom: 14, left: 78, right: 308 }

export type Features = { ear: number; mar: number }

export function computeFeatures(pts: Landmark[], w: number, h: number): Features | null {
  if (!pts || pts.length < 468) return null
  const d = (a: number, b: number) => Math.hypot((pts[a].x - pts[b].x) * w, (pts[a].y - pts[b].y) * h)
  const eye = (p: number[]) => (d(p[1], p[5]) + d(p[2], p[4])) / (2 * d(p[0], p[3]))
  const ear = (eye(RIGHT_EYE) + eye(LEFT_EYE)) / 2
  const mar = d(MOUTH.top, MOUTH.bottom) / d(MOUTH.left, MOUTH.right)
  if (!Number.isFinite(ear) || !Number.isFinite(mar)) return null
  return { ear, mar }
}
