// SETTINGS

const DAY = 24 * 60 * 60 * 1000
const AU_KM = 149597870.7

export const MIN_TIME = new Date(1900, 0, 1).getTime()
export const MAX_TIME = new Date(2100, 11, 31).getTime()

export const UNITS = {
  days: { label: 'Days', ms: DAY, play: 20 },
  months: { label: 'Months', ms: 30.44 * DAY, play: 4 },
  years: { label: 'Years', ms: 365.25 * DAY, play: 2 },
}



// DATES

export function clampTime(time) {
  return Math.min(MAX_TIME, Math.max(MIN_TIME, time))
}

export function stepTime(time, unit, count) {
  const next = new Date(time)

  if (unit === 'days') {
    next.setDate(next.getDate() + count)
    return clampTime(next.getTime())
  }

  const day = next.getDate()
  next.setDate(1)
  if (unit === 'months') next.setMonth(next.getMonth() + count)
  if (unit === 'years') next.setFullYear(next.getFullYear() + count)
  const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()
  next.setDate(Math.min(day, last))

  return clampTime(next.getTime())
}

export function longDate(time) {
  return new Date(time).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
}



// DISTANCES

export function sunWords(au) {
  if (au < 0.5) return 'Less than half as far out as Earth'
  if (au < 0.9) return 'About three-quarters as far out as Earth'
  if (au < 1.1) return 'About as far out as Earth'
  if (au < 3) return `About ${au.toFixed(1)} times as far out as Earth`

  return `About ${Math.round(au)} times as far out as Earth`
}

export function pickWords(name, au) {
  return name === 'Earth' ? `Earth. About ${kmWords(au)} from the Sun.` : `${name}. ${sunWords(au)}.`
}

export function kmWords(au) {
  const km = au * AU_KM
  if (km >= 1e9) return `${(km / 1e9).toFixed(1)} billion km`

  return `${Math.round(km / 1e6)} million km`
}
