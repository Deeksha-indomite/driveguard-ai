export type RestStop = {
  id: string
  name: string
  category: string
  fuels: string[]
  lat: number
  lon: number
  distanceKm: number
}

export interface RestStopProvider {
  readonly note?: string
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

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
]

// Only places OpenStreetMap explicitly classifies as rest areas, service areas, fuel stations or EV chargers.
function categoryOf(tags: Record<string, string>): string | null {
  if (tags.highway === 'rest_area') return 'Rest area'
  if (tags.highway === 'services') return 'Service area'
  if (tags.amenity === 'fuel') return 'Fuel station'
  if (tags.amenity === 'charging_station') return 'EV charging'
  return null
}

function fuelsOf(tags: Record<string, string>): string[] {
  const out: string[] = []
  const has = (k: string) => tags[k] === 'yes'
  if (Object.keys(tags).some((k) => k.startsWith('fuel:octane_') && tags[k] === 'yes') || has('fuel:gasoline')) out.push('Petrol')
  if (has('fuel:diesel')) out.push('Diesel')
  if (has('fuel:lpg')) out.push('LPG')
  if (has('fuel:cng')) out.push('CNG')
  return out
}

function describe(e: unknown): string {
  const err = e as Error
  return err.name === 'AbortError' ? 'timed out' : err.message
}

async function overpassQuery(url: string, q: string): Promise<OsmElement[]> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 40000)
  try {
    const res = await fetch(url, {
      method: 'POST',
      body: 'data=' + encodeURIComponent(q),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: ctrl.signal,
    })
    if (!res.ok) throw new Error('status ' + res.status)
    const json = (await res.json()) as { elements: OsmElement[] }
    return json.elements
  } finally {
    clearTimeout(timer)
  }
}

type Raw = { id: string; lat?: number; lon?: number; tags: Record<string, string> }

function toStops(items: Raw[], lat: number, lon: number): RestStop[] {
  const out: RestStop[] = []
  for (const it of items) {
    const category = categoryOf(it.tags)
    if (!category || it.lat === undefined || it.lon === undefined) continue
    out.push({
      id: it.id,
      name: it.tags.name ?? it.tags.brand ?? it.tags.operator ?? 'Unnamed ' + category.toLowerCase(),
      category,
      fuels: fuelsOf(it.tags),
      lat: it.lat,
      lon: it.lon,
      distanceKm: distanceKm(lat, lon, it.lat, it.lon),
    })
  }
  return out.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 60)
}

type NomItem = {
  osm_type: string
  osm_id: number
  lat: string
  lon: string
  name?: string
  class?: string
  type?: string
  extratags?: Record<string, string>
}

// Fallback: OpenStreetMap place search inside a box around the point (about 1 request per second allowed).
async function nominatimSearch(lat: number, lon: number, radiusM: number): Promise<RestStop[]> {
  const dLat = radiusM / 111000
  const dLon = radiusM / (111000 * Math.cos((lat * Math.PI) / 180))
  const box = [lon - dLon, lat + dLat, lon + dLon, lat - dLat].join(',')
  const terms = ['petrol pump', 'fuel station', 'petrol bunk', 'EV charging station', 'charging station', 'rest area']
  const seen = new Map<string, Raw>()
  for (let i = 0; i < terms.length; i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, 1100))
    const url =
      'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=40&bounded=1&extratags=1&accept-language=en&viewbox=' +
      box + '&q=' + encodeURIComponent(terms[i])
    const res = await fetch(url)
    if (!res.ok) throw new Error('place search status ' + res.status)
    const items = (await res.json()) as NomItem[]
    for (const it of items) {
      const tags: Record<string, string> = { ...(it.extratags ?? {}) }
      if (it.name) tags.name = it.name
      if (it.class === 'amenity' && it.type) tags.amenity = it.type
      if (it.class === 'highway' && it.type) tags.highway = it.type
      const id = it.osm_type + it.osm_id
      seen.set(id, { id, lat: parseFloat(it.lat), lon: parseFloat(it.lon), tags })
    }
  }
  return toStops([...seen.values()], lat, lon)
}

let lastNote = ''

export const overpassProvider: RestStopProvider = {
  get note() {
    return lastNote
  },
  async find(lat, lon, radiusM) {
    const around = '(around:' + radiusM + ',' + lat + ',' + lon + ')'
    const q =
      '[out:json][timeout:35];(' +
      'nwr["highway"="rest_area"]' + around + ';' +
      'nwr["highway"="services"]' + around + ';' +
      'nwr["amenity"="fuel"]' + around + ';' +
      'nwr["amenity"="charging_station"]' + around + ';' +
      ');out center tags 100;'
    const errors: string[] = []
    let overpassStops: RestStop[] = []
    try {
      const els = await Promise.any(
        MIRRORS.map(async (url) => {
          try {
            return await overpassQuery(url, q)
          } catch (e) {
            errors.push(new URL(url).hostname + ' ' + describe(e))
            throw e
          }
        })
      )
      overpassStops = toStops(
        els.map((el) => ({ id: el.type + el.id, lat: el.lat ?? el.center?.lat, lon: el.lon ?? el.center?.lon, tags: el.tags ?? {} })),
        lat,
        lon
      )
      if (overpassStops.length > 0) {
        lastNote = 'Source: Overpass.'
        return overpassStops
      }
      errors.push('Overpass answered with 0 places')
    } catch {
      /* all mirrors failed; errors already recorded */
    }
    try {
      const stops = await nominatimSearch(lat, lon, radiusM)
      lastNote = 'Source: place search (' + errors.join('; ') + ').'
      return stops
    } catch (e) {
      throw new Error('Overpass: ' + errors.join('; ') + '. Place search: ' + describe(e))
    }
  },
}
