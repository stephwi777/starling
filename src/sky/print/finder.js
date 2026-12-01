import { SKY_DEEP, SKY_SHAPES, SKY_STARS } from '../catalog/sky.js'
import { buildNight, observerFor } from '../night.js'
import { positionAt } from '../tracks.js'
import { clock, compass, fists } from '../words.js'
import { midnightRa, standardOffset } from './wheel.js'



// SETTINGS

const DARK = -12
const LOW = 10
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']



// TARGETS

function deepLabel(object) {
  return object.name !== object.id ? `${object.name} (${object.id})` : `${object.id} (${object.desig})`
}

export const FINDER_TARGETS = [
  ...SKY_DEEP.map(object => ({ id: object.id, type: 'deep', kind: object.kind, name: object.name, label: deepLabel(object), ra: object.ra * 15, dec: object.dec, mag: object.mag, size: object.size, hint: object.hint, con: object.con })),
  ...SKY_STARS.map(star => ({ id: star.id, type: 'star', kind: 'star', name: star.name, label: `${star.name} (star in ${star.con})`, ra: star.ra * 15, dec: star.dec, mag: star.mag, hint: star.hint, con: star.con })),
  ...SKY_SHAPES.filter(shape => shape.group === 'constellation').map(shape => ({ id: shape.id, type: 'constellation', kind: 'shape', name: shape.name, label: `${shape.name} (constellation)`, ra: shape.ra * 15, dec: shape.dec, mag: shape.mag, hint: shape.hint, con: shape.name })),
]

export function findTarget(text) {
  const wanted = text.trim().toLowerCase()

  if (!wanted) return null

  return FINDER_TARGETS.find(target => target.label.toLowerCase() === wanted || target.id.toLowerCase() === wanted || target.name.toLowerCase() === wanted) ?? null
}



// TONIGHT

function darkSteps(night) {
  return night.times.map((time, i) => ({ time, sun: night.sun[i] })).filter((step, i) => step.sun < DARK && i % 3 === 0)
}

export function bestTonight(target, place, now) {
  const night = buildNight(place, 0, now)
  const observer = observerFor(place)
  const object = { ra: target.ra / 15, dec: target.dec }
  const best = darkSteps(night)
    .map(step => ({ time: step.time, ...positionAt(object, step.time, observer) }))
    .reduce((top, point) => (!top || point.alt > top.alt ? point : top), null)

  return best && best.alt >= LOW ? best : null
}

export function suggestTarget(place, now) {
  const night = buildNight(place, 0, now)
  const observer = observerFor(place)
  const time = night.nauticalDusk ? new Date(night.nauticalDusk.getTime() + 2 * 60 * 60 * 1000) : night.midnight
  const easy = FINDER_TARGETS.filter(target => target.type === 'deep' && target.mag <= 6)

  return easy.reduce((top, target) => {
    const alt = positionAt({ ra: target.ra / 15, dec: target.dec }, time, observer).alt
    const score = alt - target.mag * 4

    return !top || score > top.score ? { target, score } : top
  }, null).target
}

export function whereWords(point, timeZone, advanced = false) {
  const spot = point.alt >= 75 ? 'nearly straight overhead' : `${fists(point.alt)} in the ${compass(point.az)}`
  const degrees = advanced ? ` (${Math.round(point.alt)}° up, ${Math.round(point.az)}° around from north)` : ''

  return `${spot} at ${clock(point.time, timeZone)}${degrees}`
}



// SEASONS

function raGap(a, b) {
  return Math.abs(((a - b + 540) % 360) - 180)
}

export function bestMonths(target, place, year) {
  const north = place.latitude >= 0
  const highest = 90 - Math.abs(place.latitude - target.dec)

  if (highest < LOW) return `Too far ${north ? 'south' : 'north'} to see well from here.`

  const offset = standardOffset(place.timeZone, year).hours
  const nine = MONTHS.map((_, month) => (midnightRa(year, month, 15, place, offset) - 45 + 360) % 360)
  const month = nine.reduce((best, ra, i) => (raGap(ra, target.ra) < raGap(nine[best], target.ra) ? i : best), 0)
  const always = north ? target.dec > 90 - place.latitude : target.dec < -90 - place.latitude

  if (always) return `Up all year. Highest on ${MONTHS[month]} evenings.`

  return `Best on evenings from ${MONTHS[(month + 11) % 12]} to ${MONTHS[(month + 2) % 12]}.`
}
