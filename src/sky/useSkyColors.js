import { useEffect, useMemo, useState } from 'react'
import { buildDays } from './colorsDays.js'
import { fetchColors, spotsFor } from './colorsSpots.js'
import { dayStarts, sunEvents } from './colorsSun.js'
import { useAir } from './useAir.js'
import { useNow } from './useNow.js'
import { moments } from './weather.js'



// SETTINGS

const MINUTE = 60 * 1000
const HAZE_REACH = 2 * 60 * MINUTE
const LONG_SLEEP = 60 * MINUTE
const remembered = new Map()



// HAZE

export function hazeAt(airRaw, date) {
  const values = airRaw?.hourly?.aerosol_optical_depth

  if (!values) return null

  const times = moments(airRaw)
  let best = -1

  times.forEach((time, i) => {
    if (Math.abs(time - date) <= HAZE_REACH && (best === -1 || Math.abs(time - date) < Math.abs(times[best] - date))) best = i
  })

  return best === -1 ? null : values[best] ?? null
}



// STATE

export function colorsState(previous, key, outcome) {
  if (outcome.weather) return { key, weather: outcome.weather, status: 'ready', updated: outcome.updated ?? new Date() }
  if (previous.key === key && previous.weather) return previous

  return { key, weather: null, status: 'failed', updated: null }
}

export function startState(previous, key) {
  return previous.key === key && previous.weather ? previous : { key, weather: null, status: 'loading', updated: null }
}

export function stillFresh(saved, refresh, day, now) {
  return Boolean(saved) && saved.refresh === refresh && saved.day === day && now - saved.at < LONG_SLEEP
}

export function sleptLong(hiddenFor) {
  return hiddenFor > LONG_SLEEP
}

function spotsToday(place) {
  const { sunrise, sunset } = sunEvents(place, dayStarts(place, new Date(), 1)[0])

  return spotsFor(place, sunrise?.az ?? 90, sunset?.az ?? 270)
}



// WAKE

function useWakeRound() {
  const [round, setRound] = useState(0)

  useEffect(() => {
    let hiddenAt = document.hidden ? Date.now() : null
    let last = Date.now()

    const check = hiddenFor => {
      if (sleptLong(hiddenFor)) setRound(count => count + 1)
    }

    const tick = () => {
      const now = Date.now()
      const gap = now - last

      last = now
      if (!document.hidden) check(gap)
    }

    const wake = () => {
      if (document.hidden) {
        hiddenAt = Date.now()
        return
      }

      const hiddenFor = hiddenAt === null ? 0 : Date.now() - hiddenAt

      hiddenAt = null
      last = Date.now()
      check(hiddenFor)
    }

    const timer = setInterval(tick, MINUTE)

    document.addEventListener('visibilitychange', wake)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [])

  return round
}



// HOOK

export function useSkyColors(place, refresh = 0) {
  const key = `${place.latitude} ${place.longitude}`
  const now = useNow()
  const round = useWakeRound()
  const day = dayStarts(place, now, 1)[0].getTime()
  const air = useAir(place)
  const [state, setState] = useState({ key: '', weather: null, status: 'loading', updated: null })

  useEffect(() => {
    const saved = remembered.get(key)

    if (stillFresh(saved, refresh, day, Date.now())) {
      setState(saved.state)
      return
    }

    const controller = new AbortController()

    setState(previous => startState(previous, key))
    fetchColors(spotsToday(place), controller.signal)
      .then(weather => {
        const next = colorsState({}, key, { weather })

        remembered.set(key, { refresh, day, at: Date.now(), state: next })
        setState(next)
      })
      .catch(() => {
        if (!controller.signal.aborted) setState(previous => colorsState(previous, key, { error: true }))
      })

    return () => controller.abort()
  }, [place, key, refresh, day, round])

  const shown = state.key === key ? state : { key, weather: null, status: 'loading', updated: null }
  const days = useMemo(() => buildDays(place, now, shown.weather, date => hazeAt(air.raw, date)), [place, now, shown.weather, air.raw])

  return { status: shown.status, days, updated: shown.updated }
}
