import { fromKey, keyOf } from './days.js'
import { PLANETS } from './events.js'
import { TOPICS } from './month.js'



// SETTINGS

export const VIEWS = ['day', 'month', 'year']



// PLACE

function zoneWorks(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })

    return true
  } catch {
    return false
  }
}

function placeFrom(params) {
  const latitude = Number(params.get('lat'))
  const longitude = Number(params.get('lon'))
  const timeZone = params.get('tz')
  const name = params.get('name')?.trim()

  if (!params.has('lat') || !params.has('lon') || !name || !timeZone) return null
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null
  if (!zoneWorks(timeZone)) return null

  return { name, region: params.get('region') ?? '', country: params.get('country') ?? '', latitude, longitude, timeZone, source: 'search' }
}



// ADDRESS

export function readAddress(search, todayKey) {
  const params = new URLSearchParams(search)
  const view = params.get('view')
  const topic = params.get('topic')
  const planet = params.get('planet')

  return {
    date: fromKey(params.get('date')) ?? fromKey(todayKey),
    view: VIEWS.includes(view) ? view : 'day',
    topic: TOPICS.some(t => t.id === topic) ? topic : 'sun',
    planet: PLANETS.includes(planet) ? planet : 'Jupiter',
    place: placeFrom(params),
  }
}

export function writeAddress({ date, view, topic, planet, place }, todayKey = null) {
  const params = new URLSearchParams()

  if (keyOf(date) !== todayKey) params.set('date', keyOf(date))
  params.set('view', view)

  if (view === 'month') {
    params.set('topic', topic)
    if (topic === 'planets') params.set('planet', planet)
  }

  if (place) {
    params.set('name', place.name)
    if (place.region) params.set('region', place.region)
    if (place.country) params.set('country', place.country)
    params.set('lat', String(place.latitude))
    params.set('lon', String(place.longitude))
    params.set('tz', place.timeZone)
  }

  return `?${params}`
}
