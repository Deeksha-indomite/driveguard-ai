import { Link } from 'react-router-dom'
import { useOnline } from '../hooks/useOnline'
import { loadSessions } from '../services/storage/sessionStore'

export default function Overview() {
  const online = useOnline()
  const sessions = loadSessions()
  const alerts = sessions.reduce((a, s) => a + s.alerts, 0)
  const cards = [
    ['Fatigue risk', 'NOT MONITORING'],
    ['Journeys', String(sessions.length)],
    ['Safety events', String(alerts)],
    ['AI readiness', 'Baseline (uncalibrated)'],
  ]
  const recent = sessions.filter((s) => s.alerts > 0).slice(0, 5)
  return (
    <div>
      <h1 className="text-2xl mb-1">Welcome back</h1>
      <p className="text-muted mb-4">Fatigue-awareness prototype. Not a certified safety or medical system.</p>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4 mb-4">
        {cards.map(([k, v]) => (
          <div key={k} className="panel">
            <div className="text-xs uppercase tracking-wide text-muted">{k}</div>
            <div className="font-head text-lg mt-1">{v}</div>
          </div>
        ))}
      </div>
      <div className="panel mb-4">
        <h2 className="text-lg mb-2">System status</h2>
        <span className={'text-sm ' + (online ? 'text-ok' : 'text-warn')}>{online ? 'Online' : 'Offline'}</span>
        <span className="text-sm text-muted"> - Core monitoring runs on this device</span>
      </div>
      <div className="panel mb-4">
        <h2 className="text-lg mb-2">Recent safety events</h2>
        {recent.length === 0
          ? <p className="text-muted">No events yet. Real data appears after a monitoring session.</p>
          : recent.map((s) => <p key={s.id} className="text-sm">{new Date(s.id).toLocaleString()} - {s.alerts} alert(s)</p>)}
      </div>
      <div className="flex gap-3">
        <Link to="/monitor" className="bg-cyan text-bg px-4 py-2 rounded-xl font-medium">Start monitoring</Link>
        <Link to="/rest-stops" className="border border-white/20 px-4 py-2 rounded-xl">Rest stops</Link>
      </div>
    </div>
  )
}
