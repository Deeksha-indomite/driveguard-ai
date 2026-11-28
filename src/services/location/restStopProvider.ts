export type RestStop = {
  id: string
  name: string
  category: string
  lat: number
  lon: number
  distanceKm: number
}

export interface RestStopProvider {
  find(lat: number, lon: number, radiusM: number): Promise<RestStop[]>
}

export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const R = 6371
  const rad = (x: number) => (x * Math.PI) / 180
  const dLat = rad(bLat - aLat)
  const dLon = rad(bLon - aLon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

type OsmElement = {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

// Only places OpenStreetMap explicitly classifies as rest areas, service areas or fuel stations.
function categoryOf(tags: Record<string, string>): string | null {
  if (tags.highway === 'rest_area') return 'Rest area'
  if (tags.highway === 'services') return 'Service area'
  if (tags.amenity === 'fuel') return 'Fuel station'
  return null
}

export const overpassProvider: RestStopProvider = {
  async find(lat, lon, radiusM) {
    const around = '(around:' + radiusM + ',' + lat + ',' + lon + ')'
    const q =
      '[out:json][timeout:20];(' +
      'nwr["highway"="rest_area"]' + around + ';' +
      'nwr["highway"="services"]' + around + ';' +
      'nwr["amenity"="fuel"]' + around + ';' +
      ');out center tags 60;'
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 25000)
    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: 'data=' + encodeURIComponent(q),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: ctrl.signal,
      })
      if (!res.ok) throw new Error('Overpass error ' + res.status)
      const json = (await res.json()) as { elements: OsmElement[] }
      const out: RestStop[] = []
      for (const el of json.elements) {
        const tags = el.tags ?? {}
        const category = categoryOf(tags)
        const pLat = el.lat ?? el.center?.lat
        const pLon = el.lon ?? el.center?.lon
        if (!category || pLat === undefined || pLon === undefined) continue
        out.push({
          id: el.type + el.id,
          name: tags.name ?? 'Unnamed ' + category.toLowerCase(),
          category,
          lat: pLat,
          lon: pLon,
          distanceKm: distanceKm(lat, lon, pLat, pLon),
        })
      }
      return out.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 20)
    } finally {
      clearTimeout(timer)
    }
  },
}
