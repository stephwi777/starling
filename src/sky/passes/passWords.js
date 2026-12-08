import { compass, shortCompass } from '../words.js'
import { brightWords } from './brightness.js'
import { STATIONS } from './orbitStore.js'
import { distance } from '../../place/units.js'



// SETTINGS

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const formats = new Map()

function format(timeZone, options) {
  const key = `${timeZone}${JSON.stringify(options)}`

  if (!formats.has(key)) formats.set(key, new Intl.DateTimeFormat('en-US', { timeZone, ...options }))
  return formats.get(key)
}

export function stationName(id) {
  return STATIONS.find(station => station.id === id).name
}



// TIMES

export function passTime(date, timeZone, seconds = false) {
  const parts = format(timeZone, { hour: 'numeric', minute: '2-digit', second: seconds ? '2-digit' : undefined }).formatToParts(date)
  const get = type => parts.find(part => part.type === type).value

  return `${get('hour')}:${get('minute')}${seconds ? `:${get('second')}` : ''}${get('dayPeriod').toLowerCase()}`
}

function localDay(date, timeZone) {
  const parts = format(timeZone, { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' }).formatToParts(date)
  const get = type => Number(parts.find(part => part.type === type).value)

  return { day: Date.UTC(get('year'), get('month') - 1, get('day')) / DAY, hour: get('hour') }
}

export function nightOf(pass) {
  return new Date(pass.start - 4 * HOUR)
}

export function nightLabel(pass, now, timeZone) {
  const shown = localDay(nightOf(pass), timeZone)
  const morning = shown.hour < 8
  const today = localDay(morning ? now : new Date(now - 4 * HOUR), timeZone).day
  const gap = shown.day - today
  const weekday = format(timeZone, { weekday: 'long' }).format(nightOf(pass))

  if (morning) {
    if (gap === 0) return 'This morning'
    if (gap === 1) return 'Tomorrow morning'
    return `${weekday} morning`
  }

  if (gap === 0) return 'Tonight'
  if (gap === 1) return 'Tomorrow night'
  return `${weekday} night`
}



export function dateLine(date, timeZone) {
  return format(timeZone, { weekday: 'short', month: 'short', day: 'numeric' }).format(date)
}

export function until(pass, now) {
  const left = Math.round((pass.start - now) / MINUTE)

  if (left < 1) return 'in under a minute'
  if (left < 60) return left === 1 ? 'in 1 minute' : `in ${left} minutes`

  const hours = Math.round(left / 60)

  if (hours < 20) return hours === 1 ? 'in about an hour' : `in about ${hours} hours`

  const days = Math.max(1, Math.round(hours / 24))

  return days === 1 ? 'in about a day' : `in ${days} days`
}



// AMOUNTS

export function fistsUp(alt) {
  const count = Math.max(1, Math.round(alt / 10))

  return count === 1 ? '1 fist' : `${count} fists`
}

export function minutes(pass) {
  const seconds = (pass.end - pass.start) / 1000

  if (seconds < 60) return 'Under a minute'

  const count = Math.round(seconds / 60)

  return count === 1 ? '1 minute' : `${count} minutes`
}

function upWords(alt, az) {
  return alt >= 15 ? `about ${fistsUp(alt)} up in the ${compass(az)}` : `low in the ${compass(az)}`
}



// STEPS

export function steps(pass, timeZone, advanced, country) {
  const { a, p, e } = pass
  const round = Math.round

  if (advanced) {
    return [
      { kind: 'appear', time: passTime(pass.start, timeZone, true), text: `Appears ${round(a.alt)}° up at ${round(a.az)}° (${shortCompass(a.az)})` },
      { kind: 'peak', time: passTime(pass.peak, timeZone, true), text: `Highest: ${round(p.alt)}° up at ${round(p.az)}° (${shortCompass(p.az)}), ${distance(p.range, country)} away` },
      { kind: pass.ends, time: passTime(pass.end, timeZone, true), text: `${pass.ends === 'fades' ? 'Enters Earth’s shadow' : 'Drops below 10°'} at ${round(e.alt)}°, ${round(e.az)}° (${shortCompass(e.az)})` },
    ]
  }

  return [
    { kind: 'appear', time: passTime(pass.start, timeZone), text: `Appears ${upWords(a.alt, a.az)}` },
    { kind: 'peak', time: passTime(pass.peak, timeZone), text: `Highest: about ${fistsUp(p.alt)} up, in the ${compass(p.az)}` },
    { kind: pass.ends, time: passTime(pass.end, timeZone), text: pass.ends === 'fades' ? `Fades out in the ${compass(e.az)}${e.alt > 15 ? `, ${fistsUp(e.alt)} up` : ''}` : `Sets in the ${compass(e.az)}` },
  ]
}

export function nowWords(pass, now) {
  const share = Math.min(1, Math.max(0, (now - pass.start) / (pass.end - pass.start)))
  const point = pass.track[Math.round(share * (pass.track.length - 1))]

  return `Look ${upWords(point.alt, point.az)}`
}



// NOTES

export function notes(pass) {
  const list = []

  if (pass.station === 'hubble') list.push('Harder to spot')
  if (pass.p.alt < 20) list.push('Low')
  if (pass.cloudy === true) list.push('Clouds likely')
  return list
}

export function tip(pass) {
  if (pass.station === 'hubble') return pass.p.alt < 20 ? 'Bonus catch: Hubble is faint and low, so find an open view.' : 'Bonus catch: Hubble is smaller and fainter, so look closely.'
  if (pass.p.alt < 20) return `Low pass: find an open view to the ${compass(pass.p.az)}.`
  if (pass.ends === 'fades') return 'It fades out partway across, as it enters Earth’s shadow.'
  return `Step out a minute early and face the ${compass(pass.a.az)}.`
}

export function stepWords(pass, now, timeZone) {
  return `${stationName(pass.station)}, ${nightLabel(pass, now, timeZone)} at ${passTime(pass.start, timeZone)}`
}

export function rowLabel(pass, now, timeZone) {
  const list = notes(pass)
  const extra = list.length ? `, ${list.join(', ').toLowerCase()}` : ''

  return `${nightLabel(pass, now, timeZone)}, ${passTime(pass.start, timeZone)}, ${stationName(pass.station)}, ${brightWords(pass.mag).word.toLowerCase()}, ${fistsUp(pass.p.alt)} up, ${minutes(pass).toLowerCase()}${extra}`
}



// QUIET LINE

export function quietLine(latitude, name) {
  const north = Math.abs(latitude)

  if (north > 64) return `The ISS, Tiangong and Hubble never rise high enough to see from ${name}.`
  if (north > 53) return `Tiangong and Hubble never rise high enough to see from ${name}.`
  if (north > 43) return `Hubble never rises high enough to see from ${name}.`
  return null
}



// UP TONIGHT

export function tonightPass(passes, now, timeZone) {
  const pass = passes.find(each => each.end > now && nightLabel(each, now, timeZone) === 'Tonight' && each.mag <= 0 && each.p.alt >= 20)

  return pass ? { id: pass.station, station: stationName(pass.station), time: passTime(pass.start, timeZone), word: brightWords(pass.mag).short } : null
}
