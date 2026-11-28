export default function About() {
  return (
    <div>
      <h1 className="text-2xl mb-3">About and research</h1>
      <div className="panel space-y-3">
        <h2 className="text-lg">Problem</h2>
        <p className="text-muted">Drowsy driving contributes to road crashes. DriveGuard explores whether a phone camera can surface possible fatigue indicators early.</p>
        <h2 className="text-lg">Pipeline</h2>
        <p className="text-muted">Camera, face landmarks, features (EAR, MAR, blink duration, PERCLOS-like, head pose), signal quality, temporal aggregation, inference, local alerts and storage.</p>
        <h2 className="text-lg">Privacy</h2>
        <p className="text-muted">On-device processing, metadata-only storage, no video upload, all sharing opt-in.</p>
        <h2 className="text-lg">Limitations</h2>
        <p className="text-muted">Research prototype, not a certified automotive or medical system. Lighting, glasses, occlusion and camera angle affect reliability. Background camera use is not guaranteed in a PWA.</p>
      </div>
    </div>
  )
}
