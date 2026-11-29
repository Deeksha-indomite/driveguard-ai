export type CameraResult =
  | { ok: true; stream: MediaStream }
  | { ok: false; reason: 'denied' | 'unavailable'; message: string }

export async function openCamera(): Promise<CameraResult> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return { ok: false, reason: 'unavailable', message: 'Camera is not available on this device or browser.' }
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
    return { ok: true, stream }
  } catch (e) {
    const name = (e as { name?: string }).name
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      return { ok: false, reason: 'denied', message: 'Camera permission was denied. Allow it in your browser settings and try again.' }
    }
    return { ok: false, reason: 'unavailable', message: 'Camera is not available on this device.' }
  }
}
