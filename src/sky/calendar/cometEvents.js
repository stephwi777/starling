import * as Astronomy from 'astronomy-engine'
import { localNoon, localParts, observerFor } from '../night.js'
import { clock } from '../words.js'
import { cometMagnitude, cometPlace } from './cometOrbit.js'
import { HOUR, MINUTE, dayKey, dayRange, horizon, look, monthKey, moonLit, nightKey, spelled, timeWord, windowWords } from './skyTools.js'



// SETTINGS

const BINOCULARS = 8
const TELESCOPE = 11
const NAKED_EYE = 6
const BINOCULAR_SUN = -12
const TELESCOPE_SUN = -18
const LOW = 10
const STEP = 30 * MINUTE
const SAMPLES_NEEDED = 2
const SUN_CLEAR = 20
const TINY = 20
const DAY = 24 * HOUR
const MILES_PER_AU = 92955807

const saved = new WeakMap()



// SKY

function moment(date) {
  return { date, time: Astronomy.MakeTime(date), earth: Astronomy.HelioVector('Earth', date), rotation: null }
}

function skySpot(comet, when) {
  const { vector, r, delta } = cometPlace(comet, when.date, when.earth)

  return { date: when.date, when, vector, mag: cometMagnitude(comet, r, delta) }
}

function placeInSky(spot, observer) {
  const { when, vector } = spot

  when.rotation ??= Astronomy.Rotation_EQJ_EQD(when.time)

  const today = Astronomy.EquatorFromVector(Astronomy.RotateVector(when.rotation, new Astronomy.Vector(vector.x, vector.y, vector.z, when.time)))
  const sky = Astronomy.Horizon(when.date, observer, today.ra, today.dec, 'normal')

  return { ...spot, alt: sky.altitude, az: sky.azimuth }
}

function j2000(spot) {
  const { vector, when } = spot

  return Astronomy.EquatorFromVector(new Astronomy.Vector(vector.x, vector.y, vector.z, when.time))
}

function sunAngle(spot) {
  const sun = spot.when.earth
  const dot = -(sun.x * spot.vector.x + sun.y * spot.vector.y + sun.z * spot.vector.z)

  return Math.acos(dot / (Math.hypot(sun.x, sun.y, sun.z) * Math.hypot(spot.vector.x, spot.vector.y, spot.vector.z))) * 180 / Math.PI
}



// NIGHTS

function darkness(noon, observer) {
  const samples = []

  for (let time = noon.getTime() + 4 * HOUR; time <= noon.getTime() + 20 * HOUR; time += STEP) {
    const date = new Date(time)
    const sun = horizon('Sun', date, observer).alt

    if (sun < BINOCULAR_SUN) samples.push({ ...moment(date), sun })
  }

  return samples
}

function nightOf(comet, samples, observer) {
  const binoculars = []
  const telescope = []

  samples.forEach(when => {
    const spot = skySpot(comet, when)

    if (spot.mag > TELESCOPE) return

    const seen = placeInSky(spot, observer)

    if (seen.alt < LOW) return
    if (seen.mag <= BINOCULARS) binoculars.push(seen)
    if (when.sun < TELESCOPE_SUN) telescope.push(seen)
  })

  return { binoculars: sightings(binoculars), telescope: sightings(telescope) }
}

function stretches(spots) {
  return spots.reduce((list, spot) => {
    const last = list.at(-1)

    if (last && spot.date - last.at(-1).date <= STEP) last.push(spot)
    else list.push([spot])

    return list
  }, [])
}

function highest(spots) {
  return spots.reduce((top, spot) => (spot.alt > top.alt ? spot : top))
}

function better(top, next) {
  if (next.length !== top.length) return next.length > top.length ? next : top

  return highest(next).alt > highest(top).alt ? next : top
}

export function sightings(spots) {
  const long = stretches(spots).filter(stretch => stretch.length >= SAMPLES_NEEDED)

  if (!long.length) return null

  const chosen = long.reduce(better)

  return {
    window: { from: chosen[0].date, to: chosen.at(-1).date },
    best: highest(chosen),
    mag: Math.min(...chosen.map(spot => spot.mag)),
  }
}

function spanOf(place, now) {
  const { year, month } = localParts(now, place.timeZone)
  const nights = []
  const end = Date.UTC(year + 1, month - 1, 1)

  for (let day = new Date(Date.UTC(year, month - 1, 1)); day.getTime() < end; day.setUTCDate(day.getUTCDate() + 1)) {
    nights.push(localNoon(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), place.timeZone))
  }

  return nights
}

function brightest(comet, weeks) {
  let best = null

  weeks.forEach(when => {
    const spot = skySpot(comet, when)

    if (spot.mag <= TELESCOPE && (!best || spot.mag < best.mag) && sunAngle(spot) >= SUN_CLEAR) best = spot
  })

  return best
}



// WORDS

function looks(mag) {
  if (mag <= 4) return 'easy to see by eye'
  if (mag <= NAKED_EYE) return 'visible by eye from a dark place'
  if (mag <= BINOCULARS) return 'a fuzzy patch in binoculars'

  return 'a faint smudge in a small telescope'
}

function lead(phase, name) {
  if (phase === 'arrives') return `Comet ${name} is now bright enough to find from here`
  if (phase === 'last') return `Your last good look at Comet ${name} before it fades or sets`

  return `Comet ${name} should be at its brightest`
}

function title(phase, name) {
  if (phase === 'arrives') return `Comet ${name} arrives`
  if (phase === 'last') return `Last look at Comet ${name}`

  return `Comet ${name} at its best`
}

function chip(phase, name) {
  if (phase === 'arrives') return `${name} arrives`
  if (phase === 'last') return `${name}: last look`

  return `${name} at its best`
}

function tinyName(name) {
  const short = name.length <= TINY ? name : name.split(/[-\s]/)[0]

  return short.length <= TINY ? short : `${short.slice(0, TINY - 1)}…`
}

function hemisphere(place, dec) {
  if (place.latitude >= 0 && dec < 0) return 'Best seen from the Southern Hemisphere.'
  if (place.latitude < 0 && dec > 0) return 'Best seen from the Northern Hemisphere.'

  return 'Not visible from here after dark.'
}



// EVENTS

function dayOf(night, place) {
  return timeWord(night.window, place.timeZone) === 'Before dawn' ? dayKey(night.window.from, place.timeZone) : nightKey(night.window.from, place.timeZone)
}

function cometEvent(comet, label, phase, kind, peak, night, place, range) {
  const tags = [phase === 'best' && peak <= NAKED_EYE && 'Just your eyes', kind === 'telescope-comet' && 'Telescope'].filter(Boolean)
  const mag = night.mag
  const base = {
    id: `comet-${comet.id}-${phase}`,
    kinds: [kind],
    group: 'comet',
    icon: 'comet',
    subjects: [{ key: `comet:${comet.id}`, label: `Comet ${label}` }],
    short: chip(phase, label),
    tiny: tinyName(comet.name),
    name: title(phase, label),
    tags,
    note: `${lead(phase, label)}, ${looks(mag)} (magnitude ${mag.toFixed(1).replace('-', '−')}). Comet forecasts are often off, so it could be brighter or fainter.`,
  }

  if (!night.window) {
    return {
      ...base,
      date: night.best.date,
      day: dayKey(night.best.date, place.timeZone),
      time: '',
      here: false,
      where: hemisphere(place, j2000(night.best).dec),
      rows: [],
    }
  }

  const time = timeWord(night.window, place.timeZone)
  const spot = night.best

  return {
    ...base,
    date: spot.date,
    day: dayOf(night, place),
    time,
    here: true,
    where: null,
    window: night.window,
    range,
    rows: [
      ['Visible', dayRange(range)],
      ['Best seen', windowWords(night.window, place.timeZone)],
      ['Look', look(spot)],
      ['In', spelled(Astronomy.Constellation(j2000(spot).ra, j2000(spot).dec).name)],
      ['Moon', moonLit(spot.date)],
    ],
  }
}

function distance(au, country) {
  const miles = country === 'US'

  return `${Number(((au * (miles ? MILES_PER_AU : Astronomy.KM_PER_AU)) / 1e6).toFixed(1))} million ${miles ? 'mi' : 'km'}`
}

function closestToEarth(comet, range, place) {
  const from = localNoon(...range.from.split('-').map(Number), place.timeZone).getTime()
  const to = localNoon(...range.to.split('-').map(Number), place.timeZone).getTime() + DAY
  const gap = time => cometPlace(comet, new Date(time)).delta
  let best = from

  for (let time = from; time <= to; time += DAY) if (gap(time) < gap(best)) best = time
  for (let time = best - DAY; time <= best + DAY; time += HOUR) if (gap(time) < gap(best)) best = time

  return { date: new Date(best), au: gap(best) }
}

function turningPoint(comet, label, kind, phase, date, place, range, words) {
  const day = dayKey(date, place.timeZone)

  if (day < range.from || day > range.to) return null

  return {
    id: `comet-${comet.id}-${phase}`,
    kinds: [kind],
    group: 'comet',
    icon: phase === 'perihelion' ? 'comet-sun' : 'comet',
    subjects: [{ key: `comet:${comet.id}`, label: `Comet ${label}` }],
    short: phase === 'perihelion' ? `${label}: near Sun` : `${label}: closest`,
    tiny: tinyName(comet.name),
    name: phase === 'perihelion' ? `Comet ${label} closest to the Sun` : `Comet ${label} closest to Earth`,
    tags: kind === 'telescope-comet' ? ['Telescope'] : [],
    note: words,
    date,
    day,
    time: clock(date, place.timeZone),
    here: true,
    where: null,
    range,
    rows: [['Visible', dayRange(range)]],
  }
}

function turningPoints(comet, label, kind, place, range) {
  const near = closestToEarth(comet, range, place)
  const sunGap = cometPlace(comet, comet.perihelion).r

  return [
    turningPoint(comet, label, kind, 'perihelion', comet.perihelion, place, range, `Comet ${label} swings closest to the Sun, ${distance(sunGap, place.country)} from it. Comets often brighten most around now.`),
    turningPoint(comet, label, kind, 'closest', near.date, place, range, `Comet ${label} passes closest to Earth, ${distance(near.au, place.country)} away.`),
  ].filter(Boolean)
}

function seasonOf(comet, sky, place, observer) {
  const label = comet.name
  const top = brightest(comet, sky.weeks)

  if (!top) return []

  const seen = sky.dark().map(samples => nightOf(comet, samples, observer))
  const binocular = seen.some(night => night.binoculars)
  const kind = binocular ? 'comet' : 'telescope-comet'
  const visible = seen.map(night => (binocular ? night.binoculars : night.telescope))
  const shown = visible.map((night, index) => ({ night, index })).filter(({ night }) => night)

  if (!shown.length) {
    const limit = top.mag <= BINOCULARS ? 'comet' : 'telescope-comet'

    return [cometEvent(comet, label, 'best', limit, top.mag, { best: top, mag: top.mag }, place)]
  }

  const best = shown.reduce((top, next) => (next.night.mag < top.night.mag ? next : top))
  const first = shown[0]
  const last = shown.at(-1)
  const range = { from: dayOf(first.night, place), to: dayOf(last.night, place) }
  const phases = [
    first.index > 0 && first !== best && ['arrives', first],
    ['best', best],
    last.index < seen.length - 1 && last !== best && ['last', last],
  ].filter(Boolean)

  return [
    ...phases.map(([phase, { night }]) => cometEvent(comet, label, phase, kind, best.night.mag, night, place, range)),
    ...turningPoints(comet, label, kind, place, range),
  ]
}



// SAME NAMES

function rename(events, comet) {
  const plain = `Comet ${comet.name}`
  const full = `Comet ${comet.name} (${comet.designation})`

  return events.map(event => ({
    ...event,
    short: event.short.replace(plain, full),
    name: event.name.replace(plain, full),
    note: event.note.replace(plain, full),
    subjects: event.subjects.map(subject => ({ ...subject, label: subject.label.replace(plain, full) })),
  }))
}



// COMET SEASON

export function cometSeason(comets, place, now) {
  const { year, month } = localParts(now, place.timeZone)
  const key = `${place.latitude},${place.longitude},${place.timeZone}|${monthKey(year, month)}`

  if (!saved.has(comets)) saved.set(comets, new Map())

  const cache = saved.get(comets)

  if (!cache.has(key)) {
    const nights = spanOf(place, now)
    const observer = observerFor(place)
    let dark = null
    const sky = {
      weeks: nights.filter((noon, index) => index % 7 === 0).map(moment),
      dark: () => (dark ??= nights.map(noon => darkness(noon, observer))),
    }
    const found = comets.map(comet => ({ comet, events: seasonOf(comet, sky, place, observer) })).filter(({ events }) => events.length)
    const counts = new Map()

    found.forEach(({ comet }) => counts.set(comet.name, (counts.get(comet.name) ?? 0) + 1))

    const events = found.flatMap(({ comet, events: list }) => (counts.get(comet.name) > 1 ? rename(list, comet) : list))

    cache.set(key, events.sort((a, b) => a.date - b.date))
  }

  return cache.get(key)
}



// CHECKLIST NOTES

export function cometNotes(status, events, shown) {
  if (status === 'failed') return { group: 'Comet predictions couldn’t load right now.', kinds: {} }
  if (status !== 'ready') return { group: null, kinds: {} }

  const empty = ['comet', 'telescope-comet'].filter(kind => shown.includes(kind) && !events.some(event => event.kinds.includes(kind)))

  return { group: null, kinds: Object.fromEntries(empty.map(kind => [kind, 'No upcoming comets of this type yet.'])) }
}
