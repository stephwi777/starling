import { inUnits } from '../place/units.js'



// SETTINGS

const DAY = 24 * 60 * 60 * 1000
const AU_KM = 149597870.7

export const MIN_TIME = Date.UTC(1900, 0, 1, 12)
export const MAX_TIME = Date.UTC(2100, 11, 31, 12)

export const UNITS = {
  days: { label: 'Days', ms: DAY, play: 20 },
  months: { label: 'Months', ms: 30.44 * DAY, play: 4 },
  years: { label: 'Years', ms: 365.25 * DAY, play: 2 },
}



// DATES

export function clampTime(time) {
  return Math.min(MAX_TIME, Math.max(MIN_TIME, time))
}

const clocks = new Map()

function clockFor(timeZone) {
  if (!clocks.has(timeZone)) clocks.set(timeZone, new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }))

  return clocks.get(timeZone)
}

export function wallClock(time, timeZone) {
  const parts = Object.fromEntries(clockFor(timeZone).formatToParts(new Date(time)).map(part => [part.type, Number(part.value)]))

  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) + (((time % 60000) + 60000) % 60000)
}

export function fromWallClock(wall, timeZone) {
  const first = wall - (wallClock(wall, timeZone) - wall)

  return wall - (wallClock(first, timeZone) - first)
}

export function stepTime(time, unit, count, timeZone) {
  const next = new Date(wallClock(time, timeZone))

  if (unit === 'days') {
    next.setUTCDate(next.getUTCDate() + count)
    return clampTime(fromWallClock(next.getTime(), timeZone))
  }

  const day = next.getUTCDate()
  next.setUTCDate(1)
  if (unit === 'months') next.setUTCMonth(next.getUTCMonth() + count)
  if (unit === 'years') next.setUTCFullYear(next.getUTCFullYear() + count)
  const last = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate()
  next.setUTCDate(Math.min(day, last))

  return clampTime(fromWallClock(next.getTime(), timeZone))
}

export function longDate(time, timeZone) {
  return new Date(time).toLocaleDateString('en-US', { timeZone, weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
}



// DISTANCES

export function sunWords(au) {
  if (au < 0.5) return 'Less than half as far out as Earth'
  if (au < 0.9) return 'About three-quarters as far out as Earth'
  if (au < 1.1) return 'About as far out as Earth'
  if (au < 3) return `About ${au.toFixed(1)} times as far out as Earth`

  return `About ${Math.round(au)} times as far out as Earth`
}

export function pickWords(name, au, country) {
  return name === 'Earth' ? `Earth. About ${farWords(au, country)} from the Sun.` : `${name}. ${sunWords(au)}.`
}

export function farWords(au, country) {
  const { value, unit } = inUnits(au * AU_KM, country)
  if (value >= 1e9) return `${(value / 1e9).toFixed(1)} billion\u00a0${unit}`

  return `${Math.round(value / 1e6)} million\u00a0${unit}`
}
