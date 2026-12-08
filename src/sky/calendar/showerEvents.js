import * as Astronomy from 'astronomy-engine'
import { SHOWERS } from '../catalog/showers.js'
import { peakTime, solarOffset, zhrAtOffset } from '../meteors.js'
import { localNoon } from '../night.js'
import { clock } from '../words.js'
import { HOUR, MINUTE, dayRange, horizon, look, moonLit, nightKey, spelled } from './skyTools.js'



// SETTINGS

const MAJOR = ['Quadrantids', 'Lyrids', 'Eta Aquariids', 'Perseids', 'Orionids', 'Leonids', 'Geminids']
const LOWEST_PEAK = 15
const FAINT = 3
const SCAN = 15 * MINUTE
const NIGHT_SCAN = 30 * MINUTE
const SHOWN_NIGHTS = 11
const DAY = 24 * HOUR
const SUN_PER_HOUR = 0.9856 / 24
const KEEP = 4000
const RADIAN = Math.PI / 180

const darkCache = new Map()
const noonCache = new Map()
const WEEKDAY = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short' })
const DARK = -12



// HELPERS

function eveningOf(key, timeZone) {
  const [year, month, day] = key.split('-').map(Number)
  const id = `${key} ${timeZone}`

  if (noonCache.size > KEEP) noonCache.clear()
  if (!noonCache.has(id)) noonCache.set(id, localNoon(year, month, day, timeZone))

  return noonCache.get(id)
}

function highestRadiant(shower, noon, observer) {
  let best = { alt: -90 }

  for (let time = noon.getTime() + 6 * HOUR; time <= noon.getTime() + 19 * HOUR; time += SCAN) {
    const date = new Date(time)

    if (horizon('Sun', date, observer).alt > DARK) continue

    const spot = Astronomy.Horizon(date, observer, shower.ra, shower.dec, 'normal')

    if (spot.altitude > best.alt) best = { date, alt: spot.altitude, az: spot.azimuth }
  }

  return best
}



// NIGHT BY NIGHT

function nightKeys({ from, to }) {
  const keys = []
  const [year, month, day] = from.split('-').map(Number)

  for (let time = Date.UTC(year, month - 1, day, 12); ; time += DAY) {
    const key = new Date(time).toISOString().slice(0, 10)

    keys.push(key)

    if (key >= to) return keys
  }
}

function weekdayLabel(key) {
  const [year, month, day] = key.split('-').map(Number)
  const weekday = WEEKDAY.format(Date.UTC(year, month - 1, day, 12))

  return `${weekday} ${day}`
}

function altitude(observer, sidereal, ra, dec) {
  const lat = observer.latitude * RADIAN
  const angle = (sidereal + observer.longitude / 15 - ra) * 15 * RADIAN

  return Math.sin(lat) * Math.sin(dec * RADIAN) + Math.cos(lat) * Math.cos(dec * RADIAN) * Math.cos(angle)
}

function darkTimes(noon, observer) {
  const key = `${observer.latitude},${observer.longitude},${noon.getTime()}`

  if (darkCache.size > KEEP) darkCache.clear()

  if (!darkCache.has(key)) {
    const sun = Astronomy.Equator('Sun', new Date(noon.getTime() + 12 * HOUR), observer, true, true)
    const times = []

    for (let time = noon.getTime() + 6 * HOUR; time <= noon.getTime() + 19 * HOUR; time += NIGHT_SCAN) {
      const sidereal = Astronomy.SiderealTime(new Date(time))

      if (altitude(observer, sidereal, sun.ra, sun.dec) <= Math.sin(DARK * RADIAN)) times.push({ hours: (time - noon.getTime()) / HOUR, sidereal })
    }

    darkCache.set(key, times)
  }

  return darkCache.get(key)
}



function bestRate(shower, noon, observer) {
  const offset = solarOffset(shower, noon)
  let best = 0

  for (const { hours, sidereal } of darkTimes(noon, observer)) {
    const height = altitude(observer, sidereal, shower.ra, shower.dec)

    if (height > 0) best = Math.max(best, zhrAtOffset(shower, offset + hours * SUN_PER_HOUR) * height)
  }

  return Math.round(best)
}



function nightRates(shower, range, peakDay, place, observer) {
  const all = nightKeys(range).map(day => ({ day, label: weekdayLabel(day), rate: bestRate(shower, eveningOf(day, place.timeZone), observer) }))
  const top = Math.max(...all.map(night => night.rate))

  if (!top) return {}

  const middle = Math.max(0, all.findIndex(night => night.day === peakDay))
  const first = Math.max(0, Math.min(middle - Math.floor(SHOWN_NIGHTS / 2), all.length - SHOWN_NIGHTS))

  return {
    nights: all.slice(first, first + SHOWN_NIGHTS),
    strength: Object.fromEntries(all.map(night => [night.day, night.rate / top])),
  }
}



// SHOWER EVENT

export function showerKind(shower) {
  if (MAJOR.includes(shower.name)) return 'major-shower'

  return shower.zhr <= FAINT ? 'faint-shower' : 'minor-shower'
}

function shortName(name) {
  return name.replace('Northern ', 'N. ').replace('Southern ', 'S. ').replace('September ', 'Sep. ').replace('October ', 'Oct. ').replace('November ', 'Nov. ').replace('Epsilon ', 'Eps. ')
}

function showerEvent(shower, year, place, observer) {
  const peak = peakTime(shower, year)
  const day = nightKey(peak, place.timeZone)
  const noon = eveningOf(day, place.timeZone)
  const reach = 90 - Math.abs(place.latitude - shower.dec)
  const here = reach >= LOWEST_PEAK
  const top = highestRadiant(shower, noon, observer)
  const startYear = shower.start > shower.peak ? year - 1 : year
  const endYear = shower.end < shower.peak ? year + 1 : year
  const active = { from: `${startYear}-${shower.start}`, to: `${endYear}-${shower.end}` }
  const { nights, strength } = here ? nightRates(shower, active, day, place, observer) : {}
  const range = strength ? { ...active, strength } : active

  return {
    id: `shower-${shower.name}-${year}`,
    kinds: [showerKind(shower)],
    group: 'meteor',
    date: peak,
    day,
    time: 'Peak night',
    here,
    tags: [],
    range,
    nights,
    where: here ? null : `Best seen from the ${shower.dec < 0 ? 'Southern' : 'Northern'} Hemisphere.`,
    icon: 'shower',
    subjects: [{ key: `shower:${shower.name}`, label: `every ${shower.name} peak` }],
    short: shower.name.length > 20 ? shortName(shower.name) : shower.name,
    tiny: shortName(shower.name),
    name: `${shower.name} peak`,
    note: `${shower.hint} Up to ${shower.zhr} meteors an hour from a dark site, fewer near towns.${shower.bursts ? ' Rates vary a lot from year to year.' : ''}`,
    rows: [
      ['Active', dayRange(range)],
      ['Radiant', spelled(Astronomy.Constellation(shower.ra, shower.dec).name)],
      here && ['Best time', top.alt > 0 ? clock(top.date, place.timeZone) : 'The radiant stays below your horizon'],
      here && top.alt > 0 && ['Look', look(top)],
      ['Moon', moonLit(new Date(noon.getTime() + 12 * HOUR))],
      shower.parent && ['Comes from', shower.parent],
    ].filter(Boolean),
  }
}



// SHOWER EVENTS

export function showerEvents(start, end, place, observer) {
  const years = [...new Set([start.getUTCFullYear(), end.getUTCFullYear()])]

  return years.flatMap(year => SHOWERS.map(shower => showerEvent(shower, year, place, observer)))
    .filter(event => event.date >= start && event.date < end)
}
