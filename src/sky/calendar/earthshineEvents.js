import * as Astronomy from 'astronomy-engine'
import { localNoon } from '../night.js'
import { clock } from '../words.js'
import { DAY, HOUR, dayKey, dayRange, horizon, look } from './skyTools.js'



// SETTINGS

const SUN = -12
const LOWEST = 5
const THINNEST = 0.03
const THICKEST = 0.25
const REACH = 7

const SIDES = {
  evening: { direction: -1, start: 0, time: 'Evening', name: 'Earthshine on the evening crescent' },
  morning: { direction: 1, start: -12 * HOUR, time: 'Before dawn', name: 'Earthshine on the morning crescent' },
}



// NIGHTS

function shiftKey(key, days) {
  const [year, month, day] = key.split('-').map(Number)

  return new Date(Date.UTC(year, month - 1, day + days, 12)).toISOString().slice(0, 10)
}

function crescentAt(key, side, place, observer) {
  const noon = localNoon(...key.split('-').map(Number), place.timeZone)
  const found = Astronomy.SearchAltitude('Sun', observer, side.direction, new Date(noon.getTime() + side.start), 1, SUN)

  if (!found) return null

  const spot = horizon('Moon', found.date, observer)
  const lit = Astronomy.Illumination('Moon', found.date).phase_fraction

  return spot.alt >= LOWEST && lit >= THINNEST && lit <= THICKEST ? { key, date: found.date, spot } : null
}

function crescents(newMoon, side, place, observer) {
  const middle = dayKey(newMoon, place.timeZone)
  const step = side === SIDES.evening ? 1 : -1
  const found = []

  for (let days = 0; days <= REACH; days++) {
    const night = crescentAt(shiftKey(middle, days * step), side, place, observer)

    if (night && (night.date - newMoon) * step > 0) found.push(night)
    else if (found.length) break
  }

  return found.sort((a, b) => a.key.localeCompare(b.key))
}



// EVENT

function earthshineEvent(newMoon, side, place, observer) {
  const nights = crescents(newMoon, side, place, observer)

  if (!nights.length) return null

  const best = nights.reduce((top, night) => (night.spot.alt > top.spot.alt ? night : top))
  const range = { from: nights[0].key, to: nights.at(-1).key }

  return {
    id: `earthshine-${side.time === 'Evening' ? 'evening' : 'morning'}-${newMoon.getTime()}`,
    kinds: ['earthshine'],
    group: 'moon',
    date: best.date,
    day: best.key,
    time: side.time,
    here: true,
    where: null,
    tags: [],
    subjects: [{ key: 'earthshine', label: 'every earthshine' }],
    icon: 'earthshine',
    short: 'Earthshine',
    tiny: 'Earthshine',
    name: side.name,
    note: 'The dark part of the thin crescent Moon glows softly with sunlight bounced off Earth. Binoculars show it best.',
    rows: [
      ['Nights', dayRange(range)],
      ['Best seen', `Around ${clock(best.date, place.timeZone)}`],
      ['Look', look(best.spot)],
    ],
    range,
  }
}



// EARTHSHINE EVENTS

export function earthshineEvents(start, end, place, observer) {
  const events = []
  let newMoon = Astronomy.SearchMoonPhase(0, new Date(start.getTime() - 10 * DAY), 40)

  while (newMoon && newMoon.date < new Date(end.getTime() + 10 * DAY)) {
    for (const side of Object.values(SIDES)) {
      const event = earthshineEvent(newMoon.date, side, place, observer)

      if (event) events.push(event)
    }

    newMoon = Astronomy.SearchMoonPhase(0, new Date(newMoon.date.getTime() + DAY), 40)
  }

  return events
}
