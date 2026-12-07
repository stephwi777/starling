import { useEffect, useState, useSyncExternalStore } from 'react'
import { useForecast } from '../useForecast.js'
import { moments } from '../weather.js'
import { FRESH, loadOrbits, orbitState, setOrbitState, STALE, STATIONS, subscribeOrbits } from './orbitStore.js'
import { findPasses } from './passSearch.js'



// SETTINGS

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const RECHECK = 3 * HOUR
const KEEP = 6
const NONE = []
const searched = new WeakMap()
let askedAt = 0
let busy = false



// CLOUDS

export function withClouds(passes, raw) {
  if (!raw?.hourly?.cloud_cover) return passes.map(pass => ({ ...pass, cloudy: null, cover: null }))

  const times = moments(raw)
  const cover = raw.hourly.cloud_cover

  return passes.map(pass => {
    const hour = times.findIndex(time => Math.abs(time - pass.peak) <= HOUR / 2)

    if (hour < 0) return { ...pass, cloudy: null, cover: null }
    return { ...pass, cloudy: cover[hour] >= 60, cover: cover[hour] }
  })
}



// TIMING

export function searchFrom(now) {
  return new Date(Math.floor(now.getTime() / HOUR) * HOUR - 30 * MINUTE)
}

export function isUrgent(passes, now) {
  return passes.some(pass => pass.end > now && pass.start - now < 11 * MINUTE)
}



// SEARCH

function spotKey(place) {
  return `${place.latitude},${place.longitude}`
}

export function knownPasses(orbits, place, hour) {
  if (!STATIONS.some(station => orbits?.[station.id])) return NONE
  return searched.get(orbits)?.get(`${spotKey(place)}|${hour}`) ?? null
}

export function searchPasses(orbits, place, hour) {
  const found = findPasses(orbits, place, searchFrom(new Date(hour * HOUR)), 7)
  const known = searched.get(orbits) ?? new Map()

  known.set(`${spotKey(place)}|${hour}`, found)
  if (known.size > KEEP) known.delete(known.keys().next().value)
  searched.set(orbits, known)
  return found
}

function whenIdle(run) {
  if (globalThis.requestIdleCallback) {
    const id = requestIdleCallback(run, { timeout: 300 })

    return () => cancelIdleCallback(id)
  }

  const id = setTimeout(run, 0)

  return () => clearTimeout(id)
}



// LOADING

export function orbitsDue({ status, fetchedAt, askedAt: asked, now }) {
  if (fetchedAt !== null && now - fetchedAt > STALE && status !== 'stale') return true
  return now - asked >= RECHECK && (fetchedAt === null || now - fetchedAt >= FRESH)
}

function load(force = false) {
  askedAt = Date.now()
  busy = true
  if (force) setOrbitState({ status: 'loading' })
  loadOrbits({ force }).then(next => setOrbitState(next)).finally(() => {
    busy = false
  })
}

function checkOrbits() {
  if (!busy && orbitsDue({ ...orbitState(), askedAt, now: Date.now() })) load()
}



// HOOK

export function usePasses(place, now) {
  const store = useSyncExternalStore(subscribeOrbits, orbitState)
  const hour = Math.floor(now.getTime() / HOUR)
  const forecast = useForecast(place, hour)
  const [latest, setLatest] = useState(null)
  const spot = spotKey(place)
  const ready = store.status === 'loading' ? null : knownPasses(store.orbits, place, hour)

  useEffect(() => {
    checkOrbits()

    const timer = setInterval(checkOrbits, MINUTE)

    document.addEventListener('visibilitychange', checkOrbits)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', checkOrbits)
    }
  }, [])

  useEffect(() => {
    if (store.status === 'loading' || ready) return

    return whenIdle(() => setLatest({ spot, found: searchPasses(store.orbits, place, hour) }))
  }, [store.status, store.orbits, place, spot, hour, ready])

  const found = store.status === 'loading' ? NONE : ready ?? (latest?.spot === spot ? latest.found : null)
  const passes = withClouds((found ?? NONE).filter(pass => pass.end > now), forecast.raw)

  return { status: found === null ? 'loading' : store.status, passes, retry: () => load(true) }
}
