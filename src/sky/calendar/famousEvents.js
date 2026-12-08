import * as Astronomy from 'astronomy-engine'
import { DEEP_SKY } from '../catalog/deepSky.js'
import { HINTS } from '../catalog/hints.js'
import { STARS } from '../catalog/stars.js'
import { localNoon } from '../night.js'
import { DAY, HOUR, dayKey, look, moonLit, spelled } from './skyTools.js'



// SETTINGS

export const FAMOUS = ['M42', 'M31', 'M45', 'C41', 'M44', 'C14', 'M13', 'M57', 'M27', 'M8', 'M20', 'M16', 'C80', 'C106', 'C92', 'C94', 'M51', 'M104', 'M81', 'M1', 'Albireo', 'Mizar and Alcor', 'LMC', 'SMC', 'NGC2264', 'Cr399', 'B33']

const LOW = 10
const RADIAN = Math.PI / 180
const TILT = 23.4393 * RADIAN

const SHORT = { LMC: 'Large Mag. Cloud', SMC: 'Small Mag. Cloud', NGC2264: 'Christmas Tree', B33: 'Horsehead', C14: 'Double Cluster' }

const EXTRA = { M81: 'Its neighbor M82, the Cigar Galaxy, sits in the same telescope view.' }

const OBJECTS = FAMOUS.map(id => [...STARS, ...DEEP_SKY].find(object => object.id === id))



// PLACEMENT

function oppositeSun({ ra }) {
  const angle = ((ra + 12) % 24) * 15 * RADIAN
  const longitude = Math.atan2(Math.sin(angle) / Math.cos(TILT), Math.cos(angle)) / RADIAN

  return (longitude + 360) % 360
}

const PLACED = OBJECTS.map(object => ({ object, sun: oppositeSun(object) }))



function nameOf(object) {
  return object.name ?? object.id
}



// FAMOUS EVENTS

export function famousEvents(start, end, place, observer) {
  return PLACED.flatMap(({ object, sun }) => {
    const found = Astronomy.SearchSunLongitude(sun, start, (end - start) / DAY)

    if (!found || found.date >= end) return []

    const key = dayKey(found.date, place.timeZone)
    const midnight = new Date(localNoon(...key.split('-').map(Number), place.timeZone).getTime() + 12 * HOUR)
    const sky = Astronomy.Horizon(midnight, observer, object.ra, object.dec, 'normal')
    const here = 90 - Math.abs(place.latitude - object.dec) >= LOW
    const name = nameOf(object)
    const short = SHORT[object.id] ?? name

    return [{
      id: `famous-${object.id}-${key}`,
      kinds: ['famous'],
      group: 'deep',
      date: found.date,
      day: key,
      time: here ? 'Around midnight' : '',
      here,
      where: here ? null : `Best seen from the ${object.dec < 0 ? 'Southern' : 'Northern'} Hemisphere.`,
      tags: [],
      subjects: [{ key: `famous:${object.id}`, label: `every year when ${name} is well placed` }],
      icon: `sky:${object.id}`,
      short,
      tiny: short,
      name: `${name} is well placed`,
      note: [HINTS[object.id], 'It’s highest around midnight, so it’s up for most of the night.', EXTRA[object.id]].filter(Boolean).join(' '),
      rows: here ? [['Look', look({ alt: sky.altitude, az: sky.azimuth })], ['In', spelled(object.con)], ['Moon', moonLit(midnight)]] : [['In', spelled(object.con)]],
    }]
  })
}
