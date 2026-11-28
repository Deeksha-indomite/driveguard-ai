import { loadSessions } from '../services/storage/sessionStore'

export default function Analytics() {
  const sessions = loadSessions()
  if (!sessions.length) {
    return (
      <div>
        <h1 className="text-2xl mb-3">Journey analytics</h1>
        <div className="panel text-center py-10 text-muted">
          No journeys yet. Complete a monitoring session (at least 5 seconds) to see history here.
        </div>
      </div>
    )
  }
  const weekAgo = new Date().getTime() - 7 * 24 * 3600 * 1000
  const week = sessions.filter((s) => s.id >= weekAgo)
  const sum = (f: (s: (typeof sessions)[number]) => number) => week.reduce((a, s) => a + f(s), 0)
  const mins = Math.round(sum((s) => s.durationSec) / 60)
  const weekly: [string, string][] = [
    ['Sessions', String(week.length)],
    ['Time monitored', mins + ' min'],
    ['Blinks', String(sum((s) => s.blinks))],
    ['Yawns', String(sum((s) => s.yawns))],
    ['Alerts', String(sum((s) => s.alerts))],
  ]
  const shown = sessions.slice(0, 20).reverse()
  return (
    <div>
      <h1 className="text-2xl mb-3">Journey analytics</h1>
      <h2 className="text-lg mb-2">Last 7 days</h2>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-5 mb-4">
        {weekly.map(([k, v]) => (
          <div key={k} className="panel">
            <div className="text-xs uppercase tracking-wide text-muted">{k}</div>
            <div className="font-head text-lg mt-1">{v}</div>
          </div>
        ))}
      </div>
      <div className="panel mb-4">
        <h2 className="text-lg mb-2">Peak risk per session</h2>
        <svg viewBox={'0 0 ' + (shown.length * 30 + 10) + ' 110'} className="w-full max-h-40">
          {shown.map((s, i) => (
            <rect key={s.id} x={i * 30 + 8} y={105 - s.peakRisk * 100} width={22} height={Math.max(2, s.peakRisk * 100)} rx={4} fill="#48D9E9" />
          ))}
        </svg>
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-2">Date</th><th>Duration</th><th>Blinks</th><th>Yawns</th><th>Alerts</th><th>Peak risk</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.id} className="border-t border-white/10">
                <td className="py-2">{new Date(s.id).toLocaleString()}</td>
                <td>{Math.floor(s.durationSec / 60)}m {s.durationSec % 60}s</td>
                <td>{s.blinks}</td>
                <td>{s.yawns}</td>
                <td>{s.alerts}</td>
                <td>{Math.round(s.peakRisk * 100)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
