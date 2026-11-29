import { useState } from 'react'
import { overpassProvider, type RestStop } from '../services/location/restStopProvider'
import RestMap from '../components/maps/RestMap'

const FILTERS: [string, string[]][] = [
  ['All', []],
  ['Rest / services', ['Rest area', 'Service area']],
  ['Petrol / diesel', ['Fuel station']],
  ['EV charging', ['EV charging']],
]

export default function RestStops() {
  const [stops, setStops] = useState<RestStop[] | null>(null)
  const [pos, setPos] = useState<{ lat: number; lon: number } | null>(null)
  const [radius, setRadius] = useState(10000)
  const [filter, setFilter] = useState(0)
  const [place, setPlace] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function runSearch(lat: number, lon: number) {
    setPos({ lat, lon })
    setSelected(null)
    setMsg('Searching around ' + lat.toFixed(4) + ', ' + lon.toFixed(4) + ' (up to 30 seconds)...')
    try {
      const r = await overpassProvider.find(lat, lon, radius)
      setStops(r)
      setMsg('Searched around ' + lat.toFixed(4) + ', ' + lon.toFixed(4) + ' - found ' + r.length + ' places. ' + (overpassProvider.note ?? ''))
    } catch (e) {
      setStops(null)
      setMsg(navigator.onLine ? 'Could not load places: ' + (e as Error).message + '. Try again in a minute.' : 'You are offline. Search needs internet.')
    }
    setBusy(false)
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setMsg('Geolocation is not supported on this device.')
      return
    }
    setBusy(true)
    setStops(null)
    setMsg('Getting your location...')
    navigator.geolocation.getCurrentPosition(
      (p) => runSearch(p.coords.latitude, p.coords.longitude),
      (e) => {
        setMsg(e.code === 1 ? 'Location permission denied. Allow it in browser settings, or search a place below.' : 'Location unavailable. Turn on device location, or search a place below.')
        setBusy(false)
      },
      { timeout: 15000 }
    )
  }

  async function searchPlace() {
    if (!place.trim()) return
    setBusy(true)
    setStops(null)
    setMsg('Finding "' + place + '"...')
    try {
      const res = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(place))
      const j = (await res.json()) as { lat: string; lon: string }[]
      if (!j.length) {
        setMsg('Place not found. Try a different name.')
        setBusy(false)
        return
      }
      await runSearch(parseFloat(j[0].lat), parseFloat(j[0].lon))
    } catch {
      setMsg('Could not look up that place. Check your internet connection.')
      setBusy(false)
    }
  }

  const cats = FILTERS[filter][1]
  const shown = stops ? stops.filter((s) => cats.length === 0 || cats.includes(s.category)) : null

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
        <button onClick={useMyLocation} disabled={busy} className="bg-cyan text-bg px-4 py-2 rounded-xl font-medium disabled:opacity-50">
          Find places near me
        </button>
        <div className="flex gap-2 mt-3">
          <input
            type="text"
            value={place}
            placeholder="Or type a place, e.g. Davanagere"
            onChange={(e) => setPlace(e.target.value)}
            className="flex-1 bg-bg2 border border-white/20 rounded-lg p-2"
          />
          <button onClick={searchPlace} disabled={busy} className="border border-white/20 px-4 py-2 rounded-xl disabled:opacity-50">Search</button>
        </div>
        {msg && <p className="text-warn mt-3 text-sm">{msg}</p>}
      </div>
      {pos && (
        <div className="panel mb-4">
          <RestMap center={pos} stops={shown ?? []} selectedId={selected} />
        </div>
      )}
      {stops && (
        <div className="flex gap-2 flex-wrap mb-3">
          {FILTERS.map(([label], i) => (
            <button key={label} onClick={() => setFilter(i)} className={'px-3 py-1.5 rounded-full text-sm border ' + (i === filter ? 'bg-cyan text-bg border-cyan' : 'border-white/20')}>
              {label}
            </button>
          ))}
        </div>
      )}
      {shown && shown.length === 0 && (
        <div className="panel text-muted">Nothing of this type found in this radius. Try a larger radius or another filter.</div>
      )}
      {shown && shown.length > 0 && (
        <div className="space-y-3">
          {shown.map((s) => (
            <div key={s.id} className={'panel flex justify-between items-center gap-3 ' + (s.id === selected ? 'border-cyan' : '')}>
              <div>
                <div className="font-head">{s.name}</div>
                <div className="text-sm text-muted">
                  {s.category} - {s.distanceKm.toFixed(1)} km away
                  {s.category === 'Fuel station' && (s.fuels.length ? ' - ' + s.fuels.join(', ') : ' - fuel types not listed')}
                </div>
              </div>
              <div className="flex gap-2 flex-wrap justify-end">
                <button onClick={() => setSelected(s.id)} className="border border-white/20 px-3 py-2 rounded-xl text-sm whitespace-nowrap">Show on map</button>
                <a
                  className="bg-cyan text-bg px-3 py-2 rounded-xl text-sm whitespace-nowrap"
                  target="_blank"
                  rel="noreferrer"
                  href={'https://www.google.com/maps/dir/?api=1&destination=' + s.lat + ',' + s.lon}
                >
                  Directions
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="text-sm text-muted mt-4">
        Places and fuel types come from OpenStreetMap tags, which can be incomplete or out of date, and are not safety-verified. Confirm on arrival before stopping.
      </p>
    </div>
  )
}

