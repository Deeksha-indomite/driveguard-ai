import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { RestStop } from '../../services/location/restStopProvider'

const COLORS: Record<string, string> = {
  'Rest area': '#45D6A3',
  'Service area': '#45D6A3',
  'Fuel station': '#F5B94C',
  'EV charging': '#6687FF',
}

type Props = { center: { lat: number; lon: number }; stops: RestStop[]; selectedId: string | null }

export default function RestMap({ center, stops, selectedId }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)

  useEffect(() => {
    if (!el.current || map.current) return
    const m = L.map(el.current).setView([center.lat, center.lon], 13)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(m)
    layer.current = L.layerGroup().addTo(m)
    map.current = m
    return () => {
      m.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    const m = map.current
    const g = layer.current
    if (!m || !g) return
    g.clearLayers()
    L.circleMarker([center.lat, center.lon], { radius: 8, color: '#ffffff', fillColor: '#48D9E9', fillOpacity: 1, weight: 2 })
      .bindTooltip('Search point')
      .addTo(g)
    const pts: L.LatLngExpression[] = [[center.lat, center.lon]]
    stops.forEach((s) => {
      const d = document.createElement('div')
      d.textContent = s.name + ' - ' + s.category
      L.circleMarker([s.lat, s.lon], {
        radius: s.id === selectedId ? 11 : 6,
        color: s.id === selectedId ? '#ffffff' : COLORS[s.category] ?? '#8391A8',
        fillColor: COLORS[s.category] ?? '#8391A8',
        fillOpacity: 0.9,
        weight: 2,
      })
        .bindPopup(d)
        .addTo(g)
      pts.push([s.lat, s.lon])
    })
    const sel = stops.find((s) => s.id === selectedId)
    if (sel) m.flyTo([sel.lat, sel.lon], 16)
    else m.fitBounds(L.latLngBounds(pts).pad(0.1), { maxZoom: 15 })
  }, [center, stops, selectedId])

  return <div ref={el} className="isolate relative z-0 h-72 w-full rounded-xl overflow-hidden" />
}
