import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { useForecast } from '../useForecast.js'
import { moments } from '../weather.js'
import { loadOrbits, orbitState, setOrbitState, subscribeOrbits } from './orbitStore.js'
import { findPasses } from './passSearch.js'



// SETTINGS

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
let started = false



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



// LOADING

function load(force = false) {
  started = true
  if (force) setOrbitState({ status: 'loading' })
  loadOrbits({ force }).then(next => setOrbitState(next))
}



// HOOK

export function usePasses(place, now) {
  const store = useSyncExternalStore(subscribeOrbits, orbitState)
  const hour = Math.floor(now.getTime() / HOUR)
  const forecast = useForecast(place, hour)

  useEffect(() => {
    if (!started) load()
  }, [])

  const found = useMemo(
    () => (store.status === 'loading' ? [] : findPasses(store.orbits, place, searchFrom(new Date(hour * HOUR)), 7)),
    [store.status, store.orbits, place, hour],
  )

  const passes = withClouds(found.filter(pass => pass.end > now), forecast.raw)

  return { status: store.status, passes, retry: () => load(true) }
}
