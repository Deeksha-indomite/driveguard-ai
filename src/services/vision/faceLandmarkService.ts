import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'

export type Landmark = { x: number; y: number; z: number }

let lm: FaceLandmarker | null = null

export async function initFaceLandmarker() {
  if (lm) return lm
  const fileset = await FilesetResolver.forVisionTasks('/wasm')
  const make = (delegate: 'GPU' | 'CPU') =>
    FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: '/models/face_landmarker.task', delegate },
      runningMode: 'VIDEO',
      numFaces: 1,
    })
  try {
    lm = await make('GPU')
  } catch {
    lm = await make('CPU')
  }
  return lm
}

export function detectFace(video: HTMLVideoElement, ts: number): Landmark[] | null {
  if (!lm) return null
  const r = lm.detectForVideo(video, ts)
  return r.faceLandmarks[0] ?? null
}

export function closeFaceLandmarker() {
  lm?.close()
  lm = null
}
