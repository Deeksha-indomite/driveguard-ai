import { describe, it, expect } from 'vitest'
import { median, thresholdsFor, DEFAULT_TH } from '../services/storage/calibrationStore'

describe('calibration', () => {
  it('computes the median for odd and even counts', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 3, 2])).toBe(2.5)
  })
  it('uses defaults when not calibrated', () => {
    expect(thresholdsFor(null)).toEqual(DEFAULT_TH)
  })
  it('scales the closed-eye threshold to the person', () => {
    expect(thresholdsFor({ ear: 0.24, mar: 0.05, at: 0 }).earClosed).toBeCloseTo(0.18, 2)
    expect(thresholdsFor({ ear: 0.4, mar: 0.05, at: 0 }).earClosed).toBeCloseTo(0.3, 2)
  })
  it('keeps a floor on the yawn threshold', () => {
    expect(thresholdsFor({ ear: 0.3, mar: 0, at: 0 }).marYawn).toBe(0.35)
  })
})
