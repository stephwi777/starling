import * as Astronomy from 'astronomy-engine'
import { localNoon } from '../night.js'
import { clock, wideCompass } from '../words.js'
import { DAY, HOUR, dayKey, horizon, look } from './skyTools.js'



// SETTINGS

const BODIES = ['Mercury', 'Venus']
const SUN = -6
const LOWEST = 3
const REACH = 40

const saved = new Map()



// HEIGHT AT TWILIGHT

function twilightSpot(body, key, evening, place, observer) {
  const noon = localNoon(...key.split('-').map(Number), place.timeZone)
  const found = Astronomy.SearchAltitude('Sun', observer, evening ? -1 : 1, new Date(noon.getTime() - (evening ? 0 : 12 * HOUR)), 1, SUN)

  return found ? { date: found.date, spot: horizon(body, found.date, observer) } : null
}

function highestNight(body, elongation, place, observer) {
  const evening = elongation.visibility === 'evening'
  let best = null

  for (let days = -REACH; days <= REACH; days++) {
    const key = dayKey(new Date(elongation.time.date.getTime() + days * DAY), place.timeZone)
    const found = twilightSpot(body, key, evening, place, observer)

    if (found && (!best || found.spot.alt > best.spot.alt)) best = found
  }

  return best && best.spot.alt >= LOWEST ? { ...best, evening } : null
}



// EVENT

function highestEvent(body, night, place) {
  const height = Math.round(night.spot.alt)
  const direction = wideCompass(night.spot.az).toLowerCase()

  return {
    id: `highest-${night.date.getTime()}-${body}`,
    kinds: ['highest'],
    group: 'planet',
    date: night.date,
    day: dayKey(night.date, place.timeZone),
    time: night.evening ? 'After sunset' : 'Before dawn',
    here: true,
    where: null,
    tags: [],
    subjects: [{ key: `highest:${body}`, label: `every time ${body} is highest at ${night.evening ? 'dusk' : 'dawn'}` }],
    icon: 'highest',
    short: `${body} highest`,
    tiny: `${body} highest`,
    name: `${body} highest ${night.evening ? 'after sunset' : 'before dawn'}`,
    note: `${body} stands ${height}° up in the ${direction} at ${night.evening ? 'dusk' : 'dawn'}, its easiest ${night.evening ? 'night' : 'morning'} to find.`,
    rows: [
      ['Best seen', `Around ${clock(night.date, place.timeZone)}`],
      ['Look', look(night.spot)],
    ],
  }
}



// HIGHEST EVENTS

export function highestEvents(start, end, place, observer) {
  return BODIES.flatMap(body => {
    const events = []
    let cursor = new Date(start.getTime() - (REACH + 5) * DAY)

    for (;;) {
      const elongation = Astronomy.SearchMaxElongation(body, cursor)

      if (elongation.time.date.getTime() - REACH * DAY >= end.getTime()) break

      const key = `${place.latitude},${place.longitude},${body},${elongation.time.date.getTime()}`

      if (!saved.has(key)) saved.set(key, highestNight(body, elongation, place, observer))

      const night = saved.get(key)

      if (night && night.date >= start && night.date < end) events.push(highestEvent(body, night, place))

      cursor = new Date(elongation.time.date.getTime() + 20 * DAY)
    }

    return events
  })
}
