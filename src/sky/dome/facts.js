import * as Astronomy from 'astronomy-engine'
import { clock, wideCompass, fists } from '../words.js'
import { observerFor } from '../night.js'
import { HINTS } from '../catalog/hints.js'
import { STARS } from '../catalog/stars.js'
import { ofDate } from '../fastSky.js'
import { horizonVector } from './skyAt.js'
import { altAzOf } from './view.js'



// SETTINGS

const HOUR = 3600e3
const KM_PER_AU = 149597870.7

const GEAR_KINDS = { binoculars: 'In your binoculars', telescope: 'In your telescope' }
const SEE_WITH = { 1: 'Just your eyes', 2: 'Binoculars', 3: 'A small telescope' }
const NO_MAG_WORDS = { 2: 'Binoculars', 3: 'Needs a telescope' }
export const SUN_ICON = { kind: 'star', tint: 'yellow', mag: -1.5 }
const SUN_SAFETY = 'Never look at the Sun directly, or through binoculars or a telescope, without a proper solar filter.'



// WORDS

function capital(text) {
  return `${text[0].toUpperCase()}${text.slice(1)}`
}

function signed(value, digits) {
  const text = Math.abs(value).toFixed(digits)

  return value < 0 && Number(text) !== 0 ? `−${text}` : text
}

export function brightnessWords(mag, gear = 1) {
  if (!Number.isFinite(mag)) return NO_MAG_WORDS[gear] ?? 'Easy to see'
  if (mag < 0) return 'Very easy to see'
  if (mag < 2) return 'Easy to see'
  if (mag < 4) return 'Easy from a dark place'
  if (mag < 6) return 'Needs a dark sky'

  return 'Binoculars or a telescope'
}

export function fitWords(sizeDeg, field) {
  if (sizeDeg === undefined || sizeDeg === null) return 'Fits easily'
  if (sizeDeg < 0.6 * field) return 'Yes, with room around it'
  if (sizeDeg < field) return 'Just fits, edge to edge'

  return 'Too big: you’ll see part of it at a time'
}



// POSITION

function whereWords(alt, az, rise) {
  const side = capital(wideCompass(az))

  if (alt < 0) {
    const when = rise ? ` Rises at ${rise.time} in the ${wideCompass(rise.az)}.` : ''

    return `Below the horizon now.${when}`
  }

  if (alt >= 75) return 'Nearly overhead'
  if (alt < 5) return `${side}, right on the horizon`

  return `${side}, about ${fists(alt)}`
}

function riseOf(body, observer, from) {
  const found = Astronomy.SearchRiseSet(body, observer, 1, from, 1)

  if (!found) return null

  const equator = Astronomy.Equator(body, found.date, observer, true, true)
  const horizon = Astronomy.Horizon(found.date, observer, equator.ra, equator.dec, 'normal')

  return { date: found.date, az: horizon.azimuth }
}

function highestLine(body, observer, from, timeZone) {
  const high = Astronomy.SearchHourAngle(body, observer, 0, from)

  return high ? `Highest ${clock(high.time.date, timeZone)}` : null
}

function tonightOf(body, observer, time, timeZone, alt) {
  const start = new Date(time - 12 * HOUR)
  const rise = Astronomy.SearchRiseSet(body, observer, 1, start, 1.5)

  if (!rise) {
    if (alt <= 0) return { lines: ['Doesn’t rise tonight'] }

    const high = highestLine(body, observer, start, timeZone)

    return { lines: ['Up all night', high].filter(Boolean) }
  }

  const set = Astronomy.SearchRiseSet(body, observer, -1, rise.date, 1.5)

  return { lines: [`Rises ${clock(rise.date, timeZone)}`, highestLine(body, observer, rise.date, timeZone), set ? `Sets ${clock(set.date, timeZone)}` : null].filter(Boolean) }
}

function j2000Of(item, time) {
  if (item.kind === 'faint') return ofDate(item.ra, item.dec, Astronomy.Rotation_EQD_EQJ(time))

  return { ra: item.object.ra, dec: item.object.dec }
}

function schedule(item, sky, place, alt) {
  const observer = observerFor(place)
  const timeZone = place.timeZone
  const time = sky.time

  if (item.kind === 'body') {
    const tonight = tonightOf(item.object.body, observer, time, timeZone, alt)
    const next = riseOf(item.object.body, observer, time)

    return { lines: tonight.lines, next: next && { time: clock(next.date, timeZone), az: next.az } }
  }

  const { ra, dec } = j2000Of(item, time)
  const maxAlt = 90 - Math.abs(place.latitude - dec)
  const minAlt = -90 + Math.abs(place.latitude + dec)

  Astronomy.DefineStar(Astronomy.Body.Star1, ra, dec, 1000)

  if (minAlt > 0) {
    const high = highestLine(Astronomy.Body.Star1, observer, new Date(time - 12 * HOUR), timeZone)

    return { lines: [['Up all night', high].filter(Boolean).join('. ')], next: null }
  }

  if (maxAlt < 0) return { lines: ['Never rises here'], next: null }

  const tonight = tonightOf(Astronomy.Body.Star1, observer, time, timeZone, alt)
  const next = riseOf(Astronomy.Body.Star1, observer, time)

  return { lines: tonight.lines, next: next && { time: clock(next.date, timeZone), az: next.az } }
}



// KIND

export function kindLine(item) {
  const object = item.object

  if (item.kind === 'body') return object.kind === 'moon' ? 'Our Moon' : object.kind === 'sun' ? 'Our star' : 'Planet'
  if (item.kind === 'star') return `${object.tint ? `${capital(object.tint)} star` : 'Star'} in ${object.con}`
  if (item.kind === 'deep') return `${object.id} in ${object.con}`
  if (item.kind === 'faint') return Number.isFinite(item.mag) ? `Faint star, magnitude ${item.mag.toFixed(1)}` : 'Faint star'
  if (item.kind !== 'shape') return ''

  return object.english === object.id ? 'Constellation' : `Constellation: the ${object.english.toLowerCase()}`
}



// ITEM DETAILS

function nearestShape(item, sky, place) {
  const v = horizonVector(item.ra, item.dec, sky.lst, place.latitude)
  let best = null
  let bestDot = -2

  sky.shapes.forEach(shape => {
    const dot = v[0] * shape.label[0] + v[1] * shape.label[1] + v[2] * shape.label[2]

    if (dot > bestDot) {
      bestDot = dot
      best = shape.item.name
    }
  })

  return best
}

function details(item, sky, place) {
  const object = item.object

  if (item.kind === 'body') {
    const entry = sky.bodies.find(body => body.item === item)
    return { title: item.name, kind: kindLine(item), hint: object.hint ?? 'The star at the center of our solar system.', gear: object.gear ?? 1, sizeDeg: entry.sizeDeg, dist: entry.dist, icon: object.kind === 'sun' ? SUN_ICON : object }
  }

  if (item.kind === 'star') {
    return { title: item.name, kind: kindLine(item), hint: HINTS[item.name] ?? `A bright star in ${object.con}.`, gear: object.gear ?? 1, icon: { kind: 'star', tint: object.tint, mag: object.mag } }
  }

  if (item.kind === 'faint') {
    return { title: `Star of magnitude ${item.mag.toFixed(1)}`, kind: `A faint star in ${nearestShape(item, sky, place)}`, hint: 'One of about 5,000 stars you can see from a dark place.', gear: item.mag > 4.5 ? 2 : 1, icon: { kind: 'star', tint: 'white', mag: item.mag } }
  }

  if (item.kind === 'deep') {
    return { title: item.name, kind: kindLine(item), hint: HINTS[object.id] ?? 'A faint, fuzzy patch.', gear: object.gear, sizeDeg: object.size ? Math.max(...object.size) / 60 : undefined, icon: object }
  }

  return { title: item.name, kind: kindLine(item), hint: HINTS[object.id] ?? 'One of the 88 constellations.', gear: 1, icon: { ...object, kind: 'shape' } }
}

function brightestStars(constellation) {
  return STARS
    .filter(star => star.con === constellation)
    .sort((a, b) => a.mag - b.mag)
    .slice(0, 3)
    .map(star => star.id)
}



// CARD

export function cardFacts(item, sky, place, { mode, gear } = {}) {
  const detail = details(item, sky, place)
  const v = horizonVector(item.ra, item.dec, sky.lst, place.latitude)
  const { alt, az } = altAzOf(v)
  const when = schedule(item, sky, place, alt)

  const sun = item.kind === 'body' && item.object.kind === 'sun'

  const rows = [
    { label: 'Where', lines: [whereWords(alt, az, when.next)] },
    { label: 'Tonight', lines: when.lines },
    { label: 'Brightness', lines: [brightnessWords(item.mag, detail.gear)] },
    sun ? { label: 'Safety', lines: [SUN_SAFETY] } : { label: 'See it with', lines: [SEE_WITH[detail.gear]] },
  ]

  if (gear && !sun) rows.push({ label: GEAR_KINDS[gear.kind], lines: [fitWords(detail.sizeDeg, gear.field)] })
  if (item.kind === 'shape') rows.push({ label: 'Brightest stars', lines: brightestStars(item.object.id) })

  if (mode === 'advanced') {
    if (Number.isFinite(item.mag)) rows.push({ label: 'Magnitude', lines: [item.mag.toFixed(2)] })

    if (detail.dist !== undefined) {
      const far = item.object.kind === 'moon' ? `${Math.round(detail.dist * KM_PER_AU).toLocaleString('en-US')} km` : `${detail.dist.toFixed(2)} AU`

      rows.push({ label: 'Distance', lines: [far] })
    }

    const hours = Math.floor(item.ra)
    const minutes = Math.round((item.ra - hours) * 60)

    rows.push({ label: 'RA / Dec', lines: [`${minutes === 60 ? hours + 1 : hours}h ${String(minutes === 60 ? 0 : minutes).padStart(2, '0')}m / ${signed(item.dec, 1)}°`] })
    rows.push({ label: 'Az / Alt', lines: [`${az.toFixed(1)}° / ${signed(alt, 1)}°`] })
  }

  return { title: detail.title, kind: detail.kind, hint: detail.hint, icon: detail.icon, rows }
}
