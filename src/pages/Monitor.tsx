import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { initFaceLandmarker, detectFace, closeFaceLandmarker } from '../services/vision/faceLandmarkService'
import { computeFeatures } from '../services/vision/featureExtractionService'
import { BlinkTracker, type Metrics } from '../services/fatigue/blinkTracker'
import { FatigueEstimator, type Inference } from '../services/fatigue/fatigueInferenceService'
import { maybeAlert, resetAlerts } from '../services/alerts/alertService'
import { readSettings } from '../services/storage/settingsStore'
import { computePose } from '../services/vision/headPoseService'
import { HeadPoseTracker, NO_POSE, type PoseMetrics } from '../services/fatigue/headPoseTracker'
import { computePose } from '../services/vision/headPoseService'
import { HeadPoseTracker, NO_POSE, type PoseMetrics } from '../services/fatigue/headPoseTracker'
import { saveSession } from '../services/storage/sessionStore'
import { openCamera } from '../services/camera/cameraService'
import { buildSession } from '../services/fatigue/monitoringSessionService'
import { DEFAULT_TH, clearCalibration, loadCalibration, median, saveCalibration, thresholdsFor } from '../services/storage/calibrationStore'

const EYES = [33, 160, 158, 133, 153, 144, 362, 385, 387, 263, 373, 380]
const MOUTH = [13, 14, 78, 308]
const EMPTY: Metrics = { ear: null, mar: null, closed: false, longClosure: false, blinks: 0, yawns: 0, ok: false }
const NO_INF: Inference = { level: 'INSUFFICIENT DATA', score: null, perclos: null, confidence: 0 }

export default function Monitor() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef(0)
  const lastTime = useRef(-1)
  const lastPush = useRef(0)
  const tracker = useRef(new BlinkTracker())
  const estimator = useRef(new FatigueEstimator())
  const pose = useRef(new HeadPoseTracker())
  const pose = useRef(new HeadPoseTracker())
  const startedAt = useRef<number | null>(null)
  const peak = useRef(0)
  const alertCount = useRef(0)
  const calSamples = useRef<{ ear: number; mar: number }[]>([])
  const calUntil = useRef(0)
  const [status, setStatus] = useState<'idle' | 'loading' | 'running'>('idle')
  const [m, setM] = useState<Metrics>(EMPTY)
  const [inf, setInf] = useState<Inference>(NO_INF)
  const [poseM, setPoseM] = useState<PoseMetrics>(NO_POSE)
  const [poseM, setPoseM] = useState<PoseMetrics>(NO_POSE)
  const [alert, setAlert] = useState<string | null>(null)
  const [needConsent, setNeedConsent] = useState(false)
  const [err, setErr] = useState('')
  const [calibrating, setCalibrating] = useState(false)
  const [calMsg, setCalMsg] = useState(() => (loadCalibration() ? 'Calibrated to your face.' : 'Not calibrated - using default thresholds.'))

  function startCalibration() {
    calSamples.current = []
    calUntil.current = performance.now() + 20000
    setCalibrating(true)
    setCalMsg('Calibrating for 20 seconds: sit still, look at the camera, eyes open. Only do this while parked and alert.')
  }

  function finishCalibration() {
    calUntil.current = 0
    setCalibrating(false)
    const s = calSamples.current
    const ear = s.length ? median(s.map((x) => x.ear)) : 0
    if (s.length < 100 || ear < 0.15) {
      setCalMsg('Calibration failed: keep your face visible with eyes open, then try again.')
      return
    }
    const cal = { ear, mar: median(s.map((x) => x.mar)), at: Date.now() }
    saveCalibration(cal)
    tracker.current.th = thresholdsFor(cal)
    setCalMsg('Calibrated: open-eye EAR ' + ear.toFixed(2) + ', counts as closed below ' + tracker.current.th.earClosed.toFixed(2) + '.')
  }

  function resetCalibration() {
    clearCalibration()
    tracker.current.th = DEFAULT_TH
    setCalMsg('Calibration cleared - using default thresholds.')
  }

  function stop() {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    closeFaceLandmarker()
    calUntil.current = 0
    setCalibrating(false)
    const t0 = startedAt.current
    if (t0 !== null) {
      const rec = buildSession(t0, Date.now(), tracker.current.blinks, tracker.current.yawns, alertCount.current, peak.current)
      if (rec) saveSession(rec)
      startedAt.current = null
    }
    setM(EMPTY)
    setPoseM(NO_POSE)
    setPoseM(NO_POSE)
    setInf(NO_INF)
    setStatus('idle')
  }

  function loop() {
    const v = videoRef.current
    const c = canvasRef.current
    if (v && c && v.readyState >= 2 && v.currentTime !== lastTime.current) {
      lastTime.current = v.currentTime
      c.width = v.videoWidth
      c.height = v.videoHeight
      const ctx = c.getContext('2d')
      const now = performance.now()
      const pts = detectFace(v, now)
      ctx?.clearRect(0, 0, c.width, c.height)
      const f = pts ? computeFeatures(pts, c.width, c.height) : null
      if (calUntil.current) {
        if (f) calSamples.current.push({ ear: f.ear, mar: f.mar })
        if (now > calUntil.current) finishCalibration()
      }
      if (pts && ctx) {
        const dot = (i: number, color: string) => {
          ctx.fillStyle = color
          ctx.beginPath()
          ctx.arc(pts[i].x * c.width, pts[i].y * c.height, 3, 0, Math.PI * 2)
          ctx.fill()
        }
        EYES.forEach((i) => dot(i, '#48D9E9'))
        MOUTH.forEach((i) => dot(i, '#6687FF'))
      }
      const pm = pose.current.update(now, pts ? computePose(pts, c.width, c.height) : null)
      const pm = pose.current.update(now, pts ? computePose(pts, c.width, c.height) : null)
      const next = tracker.current.update(now, f ? f.ear : null, f ? f.mar : null, !!f)
      estimator.current.push(now, next.ok, next.closed, next.yawns)
      const r = estimator.current.infer(now, next.longClosure)
      if (r.score !== null) peak.current = Math.max(peak.current, r.score)
      if (r.level === 'HIGH' && !calUntil.current) {
        const msg = maybeAlert(now)
        if (msg) {
          alertCount.current++
          setAlert(msg)
        }
      }
      if (now - lastPush.current > 200) {
        lastPush.current = now
        setM(next)
        setPoseM(pm)
        setPoseM(pm)
        setInf(r)
      }
    }
    rafRef.current = requestAnimationFrame(loop)
  }

  async function start() {
    setErr('')
    if (!readSettings().consent) {
      setNeedConsent(true)
      return
    }
    setNeedConsent(false)
    setStatus('loading')
    const cam = await openCamera()
    if (!cam.ok) {
      setErr(cam.message)
      setStatus('idle')
      return
    }
    streamRef.current = cam.stream
    try {
      await initFaceLandmarker()
    } catch {
      setErr('Face model failed to load. Check that public/models and public/wasm exist.')
      stop()
      return
    }
    const v = videoRef.current
    if (v && streamRef.current) {
      v.srcObject = streamRef.current
      await v.play()
    }
    tracker.current.reset()
    pose.current.reset()
    pose.current.reset()
    tracker.current.th = thresholdsFor(loadCalibration())
    estimator.current.reset(performance.now())
    resetAlerts()
    peak.current = 0
    alertCount.current = 0
    startedAt.current = Date.now()
    setAlert(null)
    setStatus('running')
    rafRef.current = requestAnimationFrame(loop)
  }

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    closeFaceLandmarker()
  }, [])

  const on = status === 'running'
  const val = (x: number | null) => (!on ? '-' : x === null ? 'INSUFFICIENT DATA' : x.toFixed(2))
  const levelCls = inf.level === 'HIGH' ? 'text-crit' : inf.level === 'ELEVATED' ? 'text-warn' : inf.level === 'LOW' ? 'text-ok' : ''
  const cards: [string, string, string][] = [
    ['Face detection', !on ? '-' : m.ok ? 'Face detected' : 'No face', on && m.ok ? 'text-ok' : ''],
    ['Eye state', !on || !m.ok ? '-' : m.longClosure ? 'LONG CLOSURE' : m.closed ? 'Closed' : 'Open', m.longClosure ? 'text-crit' : ''],
    ['Eye aspect ratio (EAR)', val(m.ear), ''],
    ['Mouth aspect ratio (MAR)', val(m.mar), ''],
    ['Blinks', on ? String(m.blinks) : '-', ''],
    ['Yawns', on ? String(m.yawns) : '-', ''],
    ['Head position', !on ? '-' : poseM.label, poseM.changed ? 'text-warn' : ''],
    ['Head position changes', on ? String(poseM.changes) : '-', ''],
    ['Head position', !on ? '-' : poseM.label, poseM.changed ? 'text-warn' : ''],
    ['Head position changes', on ? String(poseM.changes) : '-', ''],
    ['Signal quality', !on ? '-' : Math.round(inf.confidence * 100) + '%', m.ok ? 'text-ok' : 'text-warn'],
    ['PERCLOS-like (30s)', !on ? '-' : inf.perclos === null ? 'INSUFFICIENT DATA' : Math.round(inf.perclos * 100) + '%', ''],
    ['Risk score', !on ? '-' : inf.score === null ? 'INSUFFICIENT DATA' : Math.round(inf.score * 100) + '%', levelCls],
    ['Fatigue indicators', on ? inf.level : '-', levelCls],
  ]

  return (
    <div>
      <h1 className="text-2xl mb-3">Live monitoring</h1>
      <div className="panel mb-4 border-l-4 border-l-warn">
        <p className="text-sm text-muted">
          Browsers cannot guarantee camera access when the tab is hidden or the phone is locked.
          Mount the phone safely and never use it while driving.
        </p>
      </div>
      {alert && (
        <div role="alert" className="panel mb-4 border border-crit text-crit flex justify-between gap-3">
          <span>{alert}</span>
          <button onClick={() => setAlert(null)} className="underline">Dismiss</button>
        </div>
      )}
      <div className="panel mb-4">
        <div className="relative aspect-[4/3] bg-black rounded-xl overflow-hidden grid place-items-center">
          <video ref={videoRef} playsInline muted className={'absolute inset-0 w-full h-full object-cover -scale-x-100 ' + (on ? '' : 'hidden')} />
          <canvas ref={canvasRef} className={'absolute inset-0 w-full h-full object-cover -scale-x-100 ' + (on ? '' : 'hidden')} />
          {!on && (
            <p className="text-muted text-center p-4">
              {status === 'loading' ? 'Loading face model...' : 'Camera is off. Video stays on this device and is never uploaded.'}
            </p>
          )}
        </div>
        {err && <p className="text-crit mt-3">{err}</p>}
        {needConsent && (
          <p className="text-warn mt-3">
            Turn on Monitoring consent in <Link to="/settings" className="underline">Safety settings</Link> first.
          </p>
        )}
        <div className="mt-3 flex gap-3 flex-wrap">
          {status === 'idle'
            ? <button onClick={start} className="bg-cyan text-bg px-4 py-2 rounded-xl font-medium">Start camera</button>
            : <button onClick={stop} className="bg-crit text-white px-4 py-2 rounded-xl">Stop monitoring</button>}
          {on && (
            <button onClick={startCalibration} disabled={calibrating} className="border border-white/20 px-4 py-2 rounded-xl disabled:opacity-50">
              Calibrate to my face (20 s)
            </button>
          )}
          <button onClick={resetCalibration} className="text-sm text-muted underline">Reset calibration</button>
        </div>
        <p className={'text-sm mt-3 ' + (calibrating ? 'text-warn' : 'text-muted')}>{calMsg}</p>
      </div>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        {cards.map(([k, v, cls]) => (
          <div key={k} className="panel">
            <div className="text-xs uppercase tracking-wide text-muted">{k}</div>
            <div className={'font-head mt-1 ' + cls}>{v}</div>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted mt-3">
        Demonstration baseline with uncalibrated thresholds. This is not a trained or validated model and not a safety system.
      </p>
    </div>
  )
}



