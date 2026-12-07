import * as Astronomy from 'astronomy-engine'
import { buildNight, observerFor } from '../night.js'
import { darkSpan } from '../darkness.js'
import { moonlessWindows } from '../darkPanel.js'
import { bounds, keyOf, noonOf } from './days.js'



// SETTINGS

export const PLANETS = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']
export const BODIES = ['Sun', 'Moon', ...PLANETS]

const MINUTE = 60 * 1000
const BAND_STEP = 5 * MINUTE
const LANE_STEP = 10 * MINUTE
const SEARCH_DAYS = 1.1
const LIMIT = 2000



// CACHE

const cache = new Map()

function remember(place, name, d, make) {
  const key = `${place.latitude},${place.longitude},${place.timeZone} ${name} ${keyOf(d)}`

  if (!cache.has(key)) {
    if (cache.size > LIMIT) cache.clear()
    cache.set(key, make())
  }

  return cache.get(key)
}



// POSITIONS

function sky(observer, body, date) {
  const equator = Astronomy.Equator(body, date, observer, true, true)
  const horizon = Astronomy.Horizon(date, observer, equator.ra, equator.dec, 'normal')

  return { alt: horizon.altitude, az: horizon.azimuth, ra: equator.ra, dec: equator.dec }
}

function within(found, start, end) {
  const date = found?.date ?? null

  return date && date >= start && date < end ? date : null
}



// EVENTS

export function bodyDay(place, body, d) {
  return remember(place, body, d, () => {
    const observer = observerFor(place)
    const { start, end } = bounds(d, place.timeZone)
    const rise = within(Astronomy.SearchRiseSet(body, observer, 1, start, SEARCH_DAYS), start, end)
    const set = within(Astronomy.SearchRiseSet(body, observer, -1, start, SEARCH_DAYS), start, end)
    const transit = Astronomy.SearchHourAngle(body, observer, 0, start, 1)
    const top = transit.time.date < end ? { time: transit.time.date, alt: transit.hor.altitude, az: transit.hor.azimuth } : null

    return {
      rise,
      set,
      top,
      riseAz: rise ? sky(observer, body, rise).az : null,
      setAz: set ? sky(observer, body, set).az : null,
    }
  })
}

export function sunDay(place, d) {
  return remember(place, 'sun day', d, () => {
    const observer = observerFor(place)
    const { start, end } = bounds(d, place.timeZone)
    const at = (direction, altitude) => within(Astronomy.SearchAltitude('Sun', observer, direction, start, SEARCH_DAYS, altitude), start, end)
    const base = bodyDay(place, 'Sun', d)
    const nextSet = base.rise && Astronomy.SearchRiseSet('Sun', observer, -1, base.rise, 1)
    const length = nextSet ? nextSet.date - base.rise : null
    const highest = Astronomy.SearchHourAngle('Sun', observer, 0, start, 1)
    const lowest = Astronomy.SearchHourAngle('Sun', observer, 12, start, 1)

    return {
      ...base,
      astroDawn: at(1, -18),
      nauticalDawn: at(1, -12),
      civilDawn: at(1, -6),
      blueDawn: at(1, -4),
      goldenEnds: at(1, 6),
      goldenBegins: at(-1, 6),
      blueDusk: at(-1, -4),
      civilDusk: at(-1, -6),
      nauticalDusk: at(-1, -12),
      astroDusk: at(-1, -18),
      length,
      high: highest.hor.altitude,
      low: lowest.hor.altitude,
      startBand: bandOf(sky(observer, 'Sun', start).alt),
    }
  })
}

export function nightOf(place, d) {
  return remember(place, 'night', d, () => {
    const night = buildNight(place, 0, noonOf(d, place.timeZone))
    const moonless = moonlessWindows(night)

    return {
      night,
      dark: darkSpan(night),
      moonless,
      moonlessTotal: moonless.reduce((sum, window) => sum + (window.to - window.from), 0),
    }
  })
}



// STRETCHES

export function bandOf(alt) {
  if (alt > -0.833) return 'day'
  if (alt > -6) return 'civil'
  if (alt > -12) return 'nautical'
  if (alt > -18) return 'astro'

  return 'night'
}

export function sunBands(place, d) {
  return remember(place, 'bands', d, () => {
    const observer = observerFor(place)
    const { start, end } = bounds(d, place.timeZone)
    const runs = []

    for (let t = start.getTime(); t < end.getTime(); t += BAND_STEP) {
      const id = bandOf(sky(observer, 'Sun', new Date(t)).alt)
      const last = runs.at(-1)
      const to = Math.min(t + BAND_STEP, end.getTime())

      if (last && last.id === id) last.to = to
      else runs.push({ id, from: t, to })
    }

    return runs
  })
}

export function upRuns(place, body, d) {
  return remember(place, `${body} up`, d, () => {
    const observer = observerFor(place)
    const { start, end } = bounds(d, place.timeZone)
    const runs = []

    for (let t = start.getTime(); t < end.getTime(); t += LANE_STEP) {
      if (sky(observer, body, new Date(t)).alt <= 0) continue

      const last = runs.at(-1)
      const to = Math.min(t + LANE_STEP, end.getTime())

      if (last && last.to === t) last.to = to
      else runs.push({ from: t, to })
    }

    return runs
  })
}



// PLANETS

export function planetFacts(place, body, date) {
  const elongation = Astronomy.Elongation(body, date)
  const where = sky(observerFor(place), body, date)
  const mag = Astronomy.Illumination(body, date).mag
  let note = elongation.visibility === 'evening' ? 'Evening sky' : 'Morning sky'

  if (elongation.elongation < 12) note = 'Too close to the Sun'
  else if (elongation.elongation > 140) note = 'Up most of the night'

  return { note, mag, constellation: Astronomy.Constellation(where.ra, where.dec).name, elongation: elongation.elongation }
}
