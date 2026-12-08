import { localParts, observerFor } from '../night.js'
import { algolEvents } from './algolEvents.js'
import { asteroidEvents } from './asteroidEvents.js'
import { cometSeason } from './cometEvents.js'
import { cometState } from './cometStore.js'
import { earthshineEvents } from './earthshineEvents.js'
import { eclipseEvents } from './eclipseEvents.js'
import { famousEvents } from './famousEvents.js'
import { isFavorite } from './favorites.js'
import { flybyEvents } from './flybyEvents.js'
import { KINDS } from './kinds.js'
import { moonEvents } from './moonEvents.js'
import { PLANET_PARTS } from './planetEvents.js'
import { sunEvents } from './seasonEvents.js'
import { showerEvents } from './showerEvents.js'
import { STAR_PARTS } from './starEvents.js'
import { DAY, dayKey, monthBounds, monthKey } from './skyTools.js'



// CACHE

const saved = new Map()
const LIMIT = 48
const KIND_IDS = KINDS.map(kind => kind.id)



// MONTH EVENTS

function cometEvents(place, { comets, now }) {
  return comets.length ? cometSeason(comets, place, now) : []
}

function sources(place, year, month, comets) {
  const { start, end } = monthBounds(year, month, place.timeZone)
  const from = new Date(start.getTime() - DAY)
  const to = new Date(end.getTime() + DAY)
  const observer = observerFor(place)

  return [
    () => moonEvents(from, to, place, observer),
    () => earthshineEvents(from, to, place, observer),
    () => eclipseEvents(from, to, place, observer),
    ...PLANET_PARTS.map(part => () => part(from, to, place, observer)),
    () => showerEvents(from, to, place, observer),
    ...STAR_PARTS.map(part => () => part(from, to, place, observer)),
    () => sunEvents(from, to, place),
    () => cometEvents(place, comets),
    () => asteroidEvents(from, to, place, observer),
    () => flybyEvents(from, to, place, observer),
    () => famousEvents(from, to, place, observer),
    () => algolEvents(from, to, place, observer),
  ]
}

function* compute(place, year, month, comets) {
  const key = monthKey(year, month)
  const found = []

  for (const source of sources(place, year, month, comets)) {
    found.push(...source())
    yield
  }

  return found
    .filter(event => event.day.startsWith(key))
    .sort((a, b) => a.day.localeCompare(b.day) || a.date - b.date)
}

export function* monthSteps(place, year, month, comets = cometState()) {
  const key = `${place.latitude},${place.longitude},${place.timeZone},${place.country}|${year}-${month}|c${comets.version}`

  if (!saved.has(key)) {
    const events = yield* compute(place, year, month, comets)

    if (!saved.has(key)) {
      if (saved.size >= LIMIT) saved.delete(saved.keys().next().value)
      saved.set(key, events)
    }
  }

  return saved.get(key)
}

export function monthEvents(place, year, month, comets = cometState()) {
  const steps = monthSteps(place, year, month, comets)
  let step = steps.next()

  while (!step.done) step = steps.next()

  return step.value
}



// FILTER

export function shownEvents(events, { kinds, world, query, favorites = [], keep = null, favoritesOnly = false }) {
  const words = query.trim().toLowerCase()
  const loved = event => isFavorite(event, favorites)
  const onlyLoved = favoritesOnly && favorites.length > 0

  return events
    .filter(event => (
      ((onlyLoved ? loved(event) : event.kinds.some(kind => kinds.includes(kind)) || loved(event)) || event.id === keep)
      && (world || event.here)
      && (!words || `${event.name} ${event.tags.join(' ')} ${event.note}`.toLowerCase().includes(words))
    ))
    .sort((a, b) => (a.day === b.day ? loved(b) - loved(a) : a.day < b.day ? -1 : 1))
}



export function hiddenEvents(events, filters) {
  if (filters.favoritesOnly && filters.favorites?.length) return []

  const shown = new Set(shownEvents(events, filters))

  return shownEvents(events, { ...filters, kinds: KIND_IDS }).filter(event => !shown.has(event))
}



export function leavesOnClose(event, events, filters) {
  return !shownEvents(events, { ...filters, keep: null }).some(item => item.id === event.id)
}



// MONTHS AHEAD

export function monthsFrom(year, month, count) {
  return Array.from({ length: count }, (_, i) => {
    const index = month - 1 + i

    return { year: year + Math.floor(index / 12), month: (index % 12) + 1 }
  })
}



// COMING UP

export function upcoming(place, now, { kinds, favorites = [], count = 3, days = 30 }) {
  const today = dayKey(now, place.timeZone)
  const last = dayKey(new Date(now.getTime() + days * DAY), place.timeZone)
  const { year, month } = localParts(now, place.timeZone)

  return monthsFrom(year, month, 2)
    .flatMap(({ year: y, month: m }) => shownEvents(monthEvents(place, y, m), { kinds, favorites, world: false, query: '' }))
    .filter(event => event.day >= today && event.day <= last)
    .sort((a, b) => (a.day === b.day ? a.date - b.date : a.day < b.day ? -1 : 1))
    .slice(0, count)
}
