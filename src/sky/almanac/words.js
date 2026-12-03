import { localParts } from '../night.js'



// SETTINGS

const MINUTE = 60 * 1000
const formats = new Map()



// FORMATS

export function fmt(date, timeZone, options) {
  const key = `${timeZone}${JSON.stringify(options)}`

  if (!formats.has(key)) formats.set(key, new Intl.DateTimeFormat('en-US', { timeZone, ...options }))

  return formats.get(key).format(date)
}

function pad(n) {
  return String(n).padStart(2, '0')
}



// TIMES

export function time(date, timeZone) {
  if (!date) return null

  const nearest = new Date(Math.round(date / MINUTE) * MINUTE)

  return fmt(nearest, timeZone, { hour: 'numeric', minute: '2-digit' }).replace(/\s?(AM|PM)$/, (_, half) => half.toLowerCase())
}

export function span(from, to, timeZone) {
  return `${time(from, timeZone)}–${time(to, timeZone)}`
}

export function lengthWords(ms, details) {
  const seconds = Math.round(ms / 1000)

  if (details) return `${Math.floor(seconds / 3600)}h ${pad(Math.floor((seconds % 3600) / 60))}m ${pad(seconds % 60)}s`

  const minutes = Math.round(seconds / 60)

  return `${Math.floor(minutes / 60)} hr ${minutes % 60} min`
}

export function dayLengthWords(sun, details) {
  if (sun.length) return lengthWords(sun.length, details)
  if (sun.rise) return 'Rises and stays up'
  if (sun.set) return 'Sets and stays down'

  return sun.startBand === 'day' ? 'Up all day' : 'Down all day'
}

export function changeWords(ms, details) {
  const seconds = Math.round(Math.abs(ms) / 1000)
  const word = ms < 0 ? 'shorter' : 'longer'

  if (details) return `${Math.floor(seconds / 60)} min ${seconds % 60} s ${word}`
  if (seconds < 30) return 'About the same'

  return `${Math.round(seconds / 60)} min ${word}`
}

export function zoneWords(date, timeZone) {
  return fmt(date, timeZone, { timeZoneName: 'long' }).split(', ').at(-1)
}



// NOTES

export function flipNote(info, timeZone) {
  if (!info.rise || !info.set || info.set > info.rise) return null

  return localParts(info.rise, timeZone).hour >= 15 ? 'Sets first, rises again tonight' : 'Sets first, rises again later'
}

export function missingWords(kind, body) {
  if (body === 'Sun' || body === 'Moon') return `No ${body.toLowerCase()}${kind} today`

  return kind === 'rise' ? 'Doesn’t rise today' : 'Doesn’t set today'
}

export function brightness(mag) {
  if (mag < -2) return 'Dazzling'
  if (mag < 0) return 'Very bright'
  if (mag < 2) return 'Bright'
  if (mag < 6) return 'Faint'

  return 'Telescope only'
}
