type Item = [string, string]

const status: Item[] = [
  ['Working now', 'Camera access, on-device face landmark tracking, EAR/MAR, blink and yawn detection, PERCLOS-like score, per-user calibration, head-position indicator, local alerts with cooldown, IndexedDB journey history, weekly summary, nearby rest stops, fuel and EV charging search, sign-in and cloud sync of session summaries, offline app shell, installable PWA.'],

]

const sections: Item[] = [
  ['Problem', 'Drowsy driving contributes to road crashes. DriveGuard explores whether a phone camera can surface possible fatigue indicators early.'],
  ['Pipeline', 'Camera, face landmarks, features (EAR, MAR, blink duration, PERCLOS-like), signal quality, temporal aggregation, inference, local alerts and storage.'],
  ['Privacy', 'Video is processed on this device and is never uploaded or saved. Only session metadata (duration, blink and yawn counts, alert count, peak risk) is stored locally in IndexedDB. Location is used only when you search for rest stops.'],
  ['Rest stop data', 'Places and fuel types come from OpenStreetMap tags. EV charging stations come from OpenChargeMap.'],
];

export default function About() {
  return (
    <div>
      <h1 className="text-2xl mb-3">About and research</h1>
      <div className="panel mb-4">
        <h2 className="text-lg mb-3">Project status</h2>
        <div className="space-y-3">
          {status.map(([k, v]) => (
            <div key={k}>
              <div className="text-xs uppercase tracking-wide text-cyan">{k}</div>
              <p className="text-muted">{v}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="panel space-y-3">
        {sections.map(([k, v]) => (
          <div key={k}>
            <h2 className="text-lg">{k}</h2>
            <p className="text-muted">{v}</p>
          </div>
        ))}
      </div>
    </div>
  )
}