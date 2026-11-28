import { useLocalStorage } from '../hooks/useLocalStorage'
import { clearSessions } from '../services/storage/sessionStore'

type Key = 'consent' | 'speech' | 'vibrate' | 'shareLocation'
const toggles: { k: Key; label: string; hint: string }[] = [
  { k: 'consent', label: 'Monitoring consent', hint: 'Required to use the camera' },
  { k: 'speech', label: 'Spoken alerts', hint: 'Speech synthesis' },
  { k: 'vibrate', label: 'Vibration alerts', hint: 'Where supported' },
  { k: 'shareLocation', label: 'Location sharing', hint: 'Opt-in, off by default' },
]

export default function Settings() {
  const [s, setS] = useLocalStorage('dg_settings', { consent: false, speech: false, vibrate: true, shareLocation: false, cooldown: 30, contact: '' })

  return (
    <div>
      <h1 className="text-2xl mb-3">Safety settings</h1>
      <div className="panel mb-4">
        {toggles.map(({ k, label, hint }) => (
          <label key={k} className="flex justify-between items-center py-3 border-b border-white/10 last:border-0">
            <span>{label}<br /><small className="text-muted">{hint}</small></span>
            <input type="checkbox" checked={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.checked })} />
          </label>
        ))}
        <label className="block py-3">
          Alert cooldown: {s.cooldown}s
          <input type="range" min={10} max={120} step={5} value={s.cooldown} className="w-full" onChange={(e) => setS({ ...s, cooldown: +e.target.value })} />
        </label>
        <label className="block py-3">
          Emergency contact (optional, stored only on this device)
          <input type="text" value={s.contact} placeholder="Name / phone" className="w-full mt-1 bg-bg2 border border-white/20 rounded-lg p-2" onChange={(e) => setS({ ...s, contact: e.target.value })} />
        </label>
      </div>
      <div className="panel">
        <h2 className="text-lg mb-2">Local data</h2>
        <p className="text-muted mb-3">Only metadata is stored. No video is saved or uploaded.</p>
        <button className="bg-crit text-white px-4 py-2 rounded-xl" onClick={async () => { if (confirm('Delete all local data?')) { await clearSessions(); localStorage.clear(); location.reload() } }}>Delete all local data</button>
      </div>
    </div>
  )
}

