import { MOON, PLANETS } from '../catalog/planets.js'
import { SKY_DEEP, SKY_SHAPES, SKY_STARS } from '../catalog/sky.js'
import { observerFor } from '../night.js'
import { positionAt } from '../tracks.js'
import { compass, fists } from '../words.js'
import * as Astronomy from 'astronomy-engine'



// SETTINGS

const DAY = 24 * 60 * 60 * 1000
const HOUR = 60 * 60 * 1000
const GROUPS = [
  { gear: 1, title: 'With your eyes', count: 4 },
  { gear: 2, title: 'With binoculars', count: 3 },
  { gear: 3, title: 'With a telescope', count: 3 },
]



// CANDIDATES

function candidates() {
  return [
    { ...MOON, mag: -12, type: 'moon' },
    ...PLANETS.filter(planet => planet.gear === 1).map(planet => ({ ...planet, mag: 0, type: 'planet' })),
    ...SKY_STARS.filter(star => star.mag <= 1).map(star => ({ ...star, type: 'star' })),
    ...SKY_SHAPES.filter(shape => shape.group === 'asterism' || shape.rank === 1).map(shape => ({ ...shape, type: 'shape' })),
    ...SKY_DEEP.map(object => ({ ...object, type: object.kind })),
  ]
}

function ease(object) {
  const named = object.type !== 'moon' && object.name !== object.id ? 1.5 : 0

  return object.gear * 4 + object.mag - object.alt / 40 - named
}

function varied(list, count) {
  const types = new Map()
  const places = new Set()

  return list.filter(object => {
    const type = types.get(object.type) ?? 0
    const place = object.con && object.type !== 'star' ? object.con : null

    if (type >= 2 || (place && places.has(place))) return false

    types.set(object.type, type + 1)
    if (place) places.add(place)

    return true
  }).slice(0, count)
}



// PICKS

export function tonightPicks(place, time) {
  const observer = observerFor(place)
  const sun = positionAt({ body: 'Sun' }, time, observer).alt
  const up = candidates()
    .map(object => ({ ...object, ...positionAt(object, time, observer) }))
    .filter(object => object.alt >= (object.body ? 5 : 20))
    .sort((a, b) => ease(a) - ease(b))

  return {
    light: sun > -6,
    groups: GROUPS.map(group => ({
      ...group,
      items: varied(up.filter(object => object.gear === group.gear), group.count),
    })).filter(group => group.items.length),
  }
}

export function spotWords(object, advanced = false) {
  const where = object.alt >= 75 ? 'Overhead' : `${compass(object.az).charAt(0).toUpperCase()}${compass(object.az).slice(1)}`
  const height = object.alt >= 75 ? 'look straight up' : fists(object.alt)

  return { where, height: advanced ? `${height} · ${Math.round(object.alt)}°` : height }
}



// BODIES

export function bodiesAt(place, time) {
  const observer = observerFor(place)

  return ['Moon', 'Venus', 'Mars', 'Jupiter', 'Saturn'].map(name => {
    const equator = Astronomy.Equator(name, time, observer, true, true)

    return { name, ra: equator.ra * 15, dec: equator.dec, lit: name === 'Moon' ? Astronomy.Illumination('Moon', time).phase_fraction : null }
  })
}



// SAME SKY

export function sameSkyTimes(time) {
  return [-1, 0, 1].map(step => new Date(time.getTime() + step * 15 * DAY - step * HOUR))
}
