import { useState } from 'react'
import { overpassProvider, type RestStop } from '../services/location/restStopProvider'

export default function RestStops() {
  const [stops, setStops] = useState<RestStop[] | null>(null)
  const [radius, setRadius] = useState(10000)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  function search() {
    if (!navigator.geolocation) {
      setMsg('Geolocation is not supported on this device.')
      return
    }
    setBusy(true)
    setStops(null)
    setMsg('Getting your location...')
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        setMsg('Searching nearby places...')
        try {
          setStops(await overpassProvider.find(p.coords.latitude, p.coords.longitude, radius))
          setMsg('')
        } catch {
          setMsg(navigator.onLine ? 'Could not load places. Please try again.' : 'You are offline. Rest-stop search needs internet.')
        }
        setBusy(false)
      },
      (e) => {
        setMsg(e.code === 1 ? 'Location permission denied. Allow it in your browser settings.' : 'Location unavailable.')
        setBusy(false)
      },
      { timeout: 10000 }
    )
  }

  return (
    <div>
      <h1 className="text-2xl mb-3">Rest stop assistant</h1>
      <div className="panel mb-4 border-l-4 border-l-warn">
        <p className="text-sm text-muted">
          Search before you drive, or ask a passenger. Never use your phone while driving.
          Take a break about every 2 hours, and only stop where it is legal and safe.
        </p>
      </div>
      <div className="panel mb-4">
        <label className="block mb-3 text-sm">
          Search radius
          <select value={radius} onChange={(e) => setRadius(+e.target.value)} className="ml-2 bg-bg2 border border-white/20 rounded-lg p-1">
            <option value={5000}>5 km</option>
            <option value={10000}>10 km</option>
            <option value={25000}>25 km</option>
          </select>
        </label>
        <button onClick={search} disabled={busy} className="bg-cyan text-bg px-4 py-2 rounded-xl font-medium disabled:opacity-50">
          Find rest stops near me
        </button>
        {msg && <p className="text-warn mt-3">{msg}</p>}
      </div>
      {stops && stops.length === 0 && (
        <div className="panel text-muted">No classified rest areas, service areas or fuel stations found in this radius. Try a larger radius.</div>
      )}
      {stops && stops.length > 0 && (
        <div className="space-y-3">
          {stops.map((s) => (
            <div key={s.id} className="panel flex justify-between items-center gap-3">
              <div>
                <div className="font-head">{s.name}</div>
                <div className="text-sm text-muted">{s.category} - {s.distanceKm.toFixed(1)} km away</div>
              </div>
              <a
                className="border border-white/20 px-3 py-2 rounded-xl text-sm whitespace-nowrap"
                target="_blank"
                rel="noreferrer"
                href={'https://www.openstreetmap.org/?mlat=' + s.lat + '&mlon=' + s.lon + '#map=17/' + s.lat + '/' + s.lon}
              >
                Open map
              </a>
            </div>
          ))}
        </div>
      )}
      <p className="text-sm text-muted mt-4">
        Places come from OpenStreetMap tags and are not safety-verified. Check the location on arrival before stopping.
      </p>
    </div>
  )
}
