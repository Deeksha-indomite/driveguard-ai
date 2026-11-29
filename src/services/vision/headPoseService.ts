import type { Landmark } from './faceLandmarkService'

export type Pose = { yaw: number; pitch: number; roll: number }

// 2D landmark ratios, not true angles. yaw/pitch are unitless, roll is in degrees.
export function computePose(pts: Landmark[], w: number, h: number): Pose | null {
  if (!pts || pts.length < 468) return null
  const P = (i: number) => ({ x: pts[i].x * w, y: pts[i].y * h })
  const a = P(33)
  const b = P(263)
  const nose = P(1)
  const chin = P(152)
  const eyeDist = Math.hypot(b.x - a.x, b.y - a.y)
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  const faceH = chin.y - mid.y
  if (!(eyeDist > 0) || !(Math.abs(faceH) > 0)) return null
  const yaw = (nose.x - mid.x) / eyeDist
  const pitch = (nose.y - mid.y) / faceH
  const roll = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  if (![yaw, pitch, roll].every(Number.isFinite)) return null
  return { yaw, pitch, roll }
}
