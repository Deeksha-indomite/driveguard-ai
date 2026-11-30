import { useLocalStorage } from '../hooks/useLocalStorage'
import { clearSessions } from '../services/storage/sessionStore'
import { useAuth } from '../services/sync/useAuth'

type Key = 'consent' | 'speech' | 'vibrate' | 'shareLocation'
const toggles: { k: Key; label: string; hint: string }[] = [
  { k: 'consent', label: 'Monitoring consent', hint: 'Required to use the camera' },
  { k: 'speech', label: 'Spoken alerts', hint: 'Speech synthesis' },
  { k: 'vibrate', label: 'Vibration alerts', hint: 'Where supported' },
  { k: 'shareLocation', label: 'Location sharing', hint: 'Opt-in, off by default' },
]

export default function Settings() {
  const auth = useAuth()
  const [sync, setSync] = useLocalStorage('dg_sync', false)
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
      <div className="panel mb-4">
        <h2 className="text-lg mb-2">Cloud sync (optional)</h2>
        <p className="text-muted text-sm mb-3">
          Off by default. When on and signed in, only session summaries (duration, blink, yawn and alert counts, peak risk) are sent to your private cloud storage. Video is never uploaded.
        </p>
        {!auth.ready
          ? <p className="text-muted text-sm">Checking sign-in...</p>
          : auth.email
            ? <p className="text-sm mb-3">Signed in as {auth.email} <button onClick={() => auth.signOut()} className="underline ml-2">Sign out</button></p>
            : <button onClick={() => auth.signIn()} className="border border-white/20 px-4 py-2 rounded-xl mb-3">Sign in</button>}
        <label className="flex justify-between items-center py-2">
          <span>Sync journeys<br /><small className="text-muted">Needs sign-in</small></span>
          <input type="checkbox" checked={sync && !!auth.email} disabled={!auth.email} onChange={(e) => setSync(e.target.checked)} />
        </label>
      </div>      <div className="panel">
        <h2 className="text-lg mb-2">Local data</h2>
        <p className="text-muted mb-3">Only metadata is stored. No video is saved or uploaded.</p>
        <button className="bg-crit text-white px-4 py-2 rounded-xl" onClick={async () => { if (confirm('Delete all local data?')) { await clearSessions(); localStorage.clear(); location.reload() } }}>Delete all local data</button>
      </div>
    </div>
  )
}


