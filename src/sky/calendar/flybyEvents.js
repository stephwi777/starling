import FLYBYS from './flybys.json'
import { clock } from '../words.js'
import { DAY, dayKey } from './skyTools.js'



// SETTINGS

const MOON_AU = 0.00257
const KM_PER_AU = 149597870.7
const MILES_PER_KM = 0.621371
const NAKED_EYE = 6
const OLD = 365 * DAY
const ALBEDO = 0.14



// WORDS

function size(approach) {
  const km = approach.km ?? (1329 / Math.sqrt(ALBEDO)) * 10 ** (-approach.h / 5)
  const words = km >= 1 ? `${Number(km.toFixed(1))} km` : `${Math.round((km * 1000) / 10) * 10} m`

  return `${approach.km ? 'about' : 'roughly'} ${words} wide`
}

function away(au, country) {
  const km = au * KM_PER_AU
  const value = country === 'US' ? km * MILES_PER_KM : km
  const rounded = Math.round(value / 100) * 100

  return `${rounded.toLocaleString('en-US')} ${country === 'US' ? 'mi' : 'km'}`
}

function passes(approach, country) {
  const moons = approach.au / MOON_AU

  if (moons < 1) return `passes inside the Moon’s orbit, ${away(approach.au, country)} from Earth`

  return `passes ${Number(moons.toFixed(1))} times the Moon’s distance from Earth`
}

function madeOn(made) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${made}T12:00:00Z`))
}



// FLYBY EVENTS

export function flybyEvents(start, end, place, observer, list = FLYBYS, now = new Date()) {
  const old = now - new Date(`${list.made}T12:00:00Z`) > OLD

  return list.approaches
    .map(approach => ({ ...approach, at: new Date(approach.date) }))
    .filter(({ at }) => at >= start && at < end)
    .map(approach => {
      const bright = approach.h !== null && approach.h + 5 * Math.log10(approach.au) <= NAKED_EYE

      return {
        id: `flyby-${approach.name}-${approach.date}`,
        kinds: ['flyby'],
        group: 'asteroid',
        date: approach.at,
        day: dayKey(approach.at, place.timeZone),
        time: clock(approach.at, place.timeZone),
        here: true,
        where: null,
        tags: bright ? ['Naked eye'] : [],
        subjects: [{ key: 'flyby', label: 'every asteroid flyby' }],
        icon: 'flyby',
        short: `${approach.name} flyby`,
        tiny: `${approach.name} flyby`,
        name: `Asteroid ${approach.name} passes Earth`,
        note: `The asteroid ${approach.name}, ${size(approach)}, ${passes(approach, place.country)}.`,
        rows: [
          ['Closest', clock(approach.at, place.timeZone)],
          ['Speed', `${approach.speed} km a second`],
          ...(old ? [['List made', madeOn(list.made)]] : []),
        ],
      }
    })
}
