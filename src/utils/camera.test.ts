import { describe, it, expect, vi, afterEach } from 'vitest'
import { openCamera } from '../services/camera/cameraService'

function mockMedia(impl: () => Promise<unknown>) {
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: impl } })
}

afterEach(() => vi.unstubAllGlobals())

describe('camera service', () => {
  it('reports permission denial', async () => {
    mockMedia(() => Promise.reject({ name: 'NotAllowedError' }))
    const r = await openCamera()
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason).toBe('denied')
  })
  it('reports an unavailable camera', async () => {
    mockMedia(() => Promise.reject({ name: 'NotFoundError' }))
    const r = await openCamera()
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason).toBe('unavailable')
  })
  it('reports missing camera support', async () => {
    vi.stubGlobal('navigator', {})
    const r = await openCamera()
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason).toBe('unavailable')
  })
  it('returns the stream on success', async () => {
    const stream = { id: 's1' }
    mockMedia(() => Promise.resolve(stream))
    const r = await openCamera()
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.stream).toBe(stream)
  })
})
