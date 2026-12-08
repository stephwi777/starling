import * as Astronomy from 'astronomy-engine'
import { clock } from '../words.js'
import { DAY, HOUR, horizon, look, nightKey } from './skyTools.js'



// SETTINGS

const EPOCH = Date.UTC(2026, 11, 2, 5, 7)
const PERIOD = 2.86731 * DAY
const ALGOL = { ra: 3.1361, dec: 40.956 }
const HIGH = 20
const DARK = -12



// ALGOL EVENTS

export function algolEvents(start, end, place, observer) {
  const events = []
  const first = Math.ceil((start.getTime() - EPOCH) / PERIOD)

  for (let cycle = first; EPOCH + cycle * PERIOD < end.getTime(); cycle++) {
    const date = new Date(EPOCH + cycle * PERIOD)
    const sky = Astronomy.Horizon(date, observer, ALGOL.ra, ALGOL.dec, 'normal')

    if (sky.altitude < HIGH || horizon('Sun', date, observer).alt > DARK) continue

    events.push({
      id: `algol-${date.getTime()}`,
      kinds: ['algol'],
      group: 'deep',
      date,
      day: nightKey(date, place.timeZone),
      time: clock(date, place.timeZone),
      here: true,
      where: null,
      tags: [],
      subjects: [{ key: 'algol', label: 'every time Algol dims' }],
      icon: 'algol',
      short: 'Algol dims',
      tiny: 'Algol dims',
      name: 'Algol at its dimmest',
      note: 'Algol, the Demon Star, fades to a third of its usual brightness for a few hours, then brightens again.',
      rows: [
        ['Best seen', `${clock(new Date(date.getTime() - HOUR), place.timeZone)}–${clock(new Date(date.getTime() + HOUR), place.timeZone)}`],
        ['Look', look({ alt: sky.altitude, az: sky.azimuth })],
      ],
    })
  }

  return events
}
