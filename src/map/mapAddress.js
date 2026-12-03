import { LINKABLE } from './layers.js'



// SETTINGS

const PLACE_ID = /^[a-z0-9-]{1,80}$/
const MIN_ZOOM = 1
const MAX_ZOOM = 13



// READING

function readAt(text) {
  const parts = (text ?? '').split(',')

  if (parts.length !== 3 || parts.some(part => part.trim() === '')) return null

  const [lat, lon, zoom] = parts.map(Number)

  if (![lat, lon, zoom].every(Number.isFinite)) return null
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null

  return { lat, lon, zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)) }
}

export function readMapAddress(search) {
  const params = new URLSearchParams(search)
  const asked = (params.get('layers') ?? '').split(',')
  const place = params.get('place')

  return {
    at: readAt(params.get('at')),
    layers: LINKABLE.filter(id => asked.includes(id)),
    place: place && PLACE_ID.test(place) ? place : null,
  }
}



// WRITING

export function writeMapAddress({ layers, place }) {
  const params = new URLSearchParams()
  const on = LINKABLE.filter(id => layers[id])

  if (on.length) params.set('layers', on.join(','))
  if (place) params.set('place', place)

  const text = params.toString().replaceAll('%2C', ',')

  return text ? `?${text}` : ''
}
