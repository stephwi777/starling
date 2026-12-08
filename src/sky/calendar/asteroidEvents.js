import * as Astronomy from 'astronomy-engine'
import { ASTEROIDS } from '../catalog/asteroids.js'
import { localNoon } from '../night.js'
import { cometPlace } from './cometOrbit.js'
import { DAY, HOUR, dayKey, look, moonLit, spelled } from './skyTools.js'



// SETTINGS

const RADIAN = Math.PI / 180
const LOW = 10
const EYES = 6
const BINOCULARS = 9

const ORBITS = ASTEROIDS.map(asteroid => ({ ...asteroid, perihelion: new Date((asteroid.tp - 2440587.5) * DAY) }))



// PLACE AND BRIGHTNESS

export function asteroidMagnitude(H, G, r, delta, phase) {
  const half = Math.tan((phase * RADIAN) / 2)
  const one = Math.exp(-3.33 * half ** 0.63)
  const two = Math.exp(-1.87 * half ** 1.22)

  return H + 5 * Math.log10(r * delta) - 2.5 * Math.log10((1 - G) * one + G * two)
}

function sky(asteroid, date) {
  const earth = Astronomy.HelioVector('Earth', date)
  const { vector, r, delta } = cometPlace(asteroid, date, earth)
  const sun = Math.hypot(earth.x, earth.y, earth.z)
  const dot = -(earth.x * vector.x + earth.y * vector.y + earth.z * vector.z)
  const elongation = Math.acos(dot / (sun * delta)) / RADIAN
  const phase = Math.acos((r * r + delta * delta - sun * sun) / (2 * r * delta)) / RADIAN

  return { date, vector, elongation, mag: asteroidMagnitude(asteroid.H, asteroid.G, r, delta, phase) }
}

function spotFor(found, observer) {
  const time = Astronomy.MakeTime(found.date)
  const today = Astronomy.EquatorFromVector(Astronomy.RotateVector(Astronomy.Rotation_EQJ_EQD(time), new Astronomy.Vector(found.vector.x, found.vector.y, found.vector.z, time)))
  const spot = Astronomy.Horizon(found.date, observer, today.ra, today.dec, 'normal')
  const j2000 = Astronomy.EquatorFromVector(new Astronomy.Vector(found.vector.x, found.vector.y, found.vector.z, time))

  return { alt: spot.altitude, az: spot.azimuth, dec: j2000.dec, constellation: spelled(Astronomy.Constellation(j2000.ra, j2000.dec).name) }
}



// OPPOSITION

function oppositions(asteroid, start, end) {
  const found = []
  const elongation = time => sky(asteroid, new Date(time)).elongation

  for (let time = start.getTime() - DAY; time < end.getTime() + DAY; time += DAY) {
    if (elongation(time) > elongation(time - DAY) && elongation(time) >= elongation(time + DAY)) {
      let best = time

      for (let hour = time - DAY; hour <= time + DAY; hour += HOUR) if (elongation(hour) > elongation(best)) best = hour

      if (best >= start.getTime() && best < end.getTime()) found.push(sky(asteroid, new Date(best)))
    }
  }

  return found
}



// WORDS

function seeing(mag) {
  if (mag <= EYES) return 'You can spot it by eye from a dark place.'
  if (mag <= BINOCULARS) return 'Binoculars show it as a star-like dot.'

  return 'You’ll need a small telescope.'
}

function hemisphere(place, dec) {
  return place.latitude >= 0 && dec < 0 ? 'Best seen from the Southern Hemisphere.' : 'Best seen from the Northern Hemisphere.'
}



// ASTEROID EVENTS

export function asteroidEvents(start, end, place, observer) {
  return ORBITS.flatMap(asteroid => oppositions(asteroid, start, end).map(found => {
    const key = dayKey(found.date, place.timeZone)
    const midnight = new Date(localNoon(...key.split('-').map(Number), place.timeZone).getTime() + 12 * HOUR)
    const spot = spotFor({ ...sky(asteroid, midnight), date: midnight }, observer)
    const here = spot.alt >= LOW
    const mag = Number(found.mag.toFixed(1))

    return {
      id: `asteroid-${asteroid.name}-${key}`,
      kinds: ['asteroid'],
      group: 'asteroid',
      date: found.date,
      day: key,
      time: here ? 'All night' : '',
      here,
      where: here ? null : hemisphere(place, spot.dec),
      tags: mag <= EYES ? ['Naked eye'] : [],
      subjects: [{ key: `asteroid:${asteroid.name}`, label: `every time ${asteroid.name} is at its best` }],
      icon: 'asteroid',
      short: asteroid.name,
      tiny: asteroid.name,
      name: `${asteroid.name} at its best`,
      mag,
      note: `The asteroid ${asteroid.name} is opposite the Sun and at its brightest (magnitude ${mag.toFixed(1)}). ${seeing(mag)}`,
      rows: here ? [['Look', look(spot)], ['In', spot.constellation], ['Moon', moonLit(found.date)]] : [['In', spot.constellation]],
    }
  }))
}
