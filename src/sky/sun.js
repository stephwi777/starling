import * as Astronomy from 'astronomy-engine'
import { clock } from './words.js'



// SETTINGS

export const DISK = 0.5
export const DAY_TURN = 13.2
export const GLASSES_AREA = 1000

const RAD = Math.PI / 180
const HOUR = 60 * 60 * 1000
const EARTH_PER_DEGREE = 12140 / 12742
const EARTH_AREA = 42
const FACING = 45
const LATE = 2 * HOUR



// VIEWS

export const VIEWS = [
  {
    id: 'sunspots',
    label: 'Sunspots',
    code: 'HMIIC',
    ratio: 0.4705,
    kept: true,
    line: 'The Sun’s surface in ordinary light, the way a solar filter shows it. Dark spots are cooler patches where magnetism holds back the heat.',
  },
  {
    id: 'flares',
    label: 'Flares',
    code: '0131',
    ratio: 0.395,
    kept: false,
    line: 'Very hot gas, over 10 million degrees. Flares show up here as sudden bright white flashes.',
  },
  {
    id: 'loops',
    label: 'Glowing loops',
    code: '0171',
    ratio: 0.395,
    kept: false,
    line: 'The Sun’s outer air. Glowing loops trace magnetism arching up above the sunspots.',
  },
  {
    id: 'magnetic',
    label: 'Magnetic field',
    code: 'HMIB',
    ratio: 0.4705,
    kept: true,
    line: 'Magnetism on the surface. White areas point one way and black areas the other. Groups with both packed close together are most likely to flare.',
  },
]



// GEOMETRY

export function tiltB0(date) {
  const jd = date.getTime() / 86400000 + 2440587.5
  const node = (73.6667 + 1.3958333 * (jd - 2396758) / 36525) * RAD
  const sun = Astronomy.SunPosition(date).elon * RAD

  return Math.asin(Math.sin(sun - node) * Math.sin(7.25 * RAD))
}

export function parseLocation(text) {
  const found = /([NS])(\d+)([EW])(\d+)/.exec(text)

  return {
    lat: Number(found[2]) * (found[1] === 'S' ? -1 : 1),
    lon: Number(found[4]) * (found[3] === 'E' ? -1 : 1),
  }
}

export function groupAt(group, time) {
  const measured = new Date(Date.parse(`${group.date}T00:00:00Z`) + 24 * HOUR)
  const { lat } = parseLocation(group.location)
  const lon = parseLocation(group.location).lon + DAY_TURN * (time - measured) / (24 * HOUR)
  const b0 = tiltB0(time)
  const x = Math.cos(lat * RAD) * Math.sin(lon * RAD)
  const y = -(Math.sin(lat * RAD) * Math.cos(b0) - Math.cos(lat * RAD) * Math.cos(lon * RAD) * Math.sin(b0))
  const front = Math.sin(lat * RAD) * Math.sin(b0) + Math.cos(lat * RAD) * Math.cos(lon * RAD) * Math.cos(b0)

  return { ...group, lat, lon, x, y, visible: Math.abs(lon) < 88 && front > 0.03 }
}

export function groupsFor(days, time) {
  const date = time.toISOString().slice(0, 10)
  const known = Object.keys(days).sort()
  const pick = known.filter(day => day <= date).at(-1) ?? known[0]

  if (!pick) return []

  return days[pick]
    .map(group => groupAt(group, time))
    .filter(group => group.visible)
    .sort((a, b) => b.area - a.area)
}



// SIZE WORDS

function earths(n) {
  return n < 1.5 ? 'about 1 Earth' : `about ${Math.round(n)} Earths`
}

export function lowerFirst(text) {
  return `${text[0].toLowerCase()}${text.slice(1)}`
}

export function widthWords(group) {
  const n = group.extent * EARTH_PER_DEGREE

  if (n < 0.75) return 'Smaller than Earth'

  const words = `${earths(n)} wide`

  return `${words[0].toUpperCase()}${words.slice(1)}`
}

export function areaWords(group) {
  const n = group.area / EARTH_AREA

  if (n < 0.75) return 'Its dark spots together cover less than one Earth.'

  return `Its dark spots together cover ${earths(n).replace('about', 'about as much as')}.`
}



// TURNING WORDS

export function shortTurning(group) {
  if (group.lon < -FACING) return 'Turning into view'
  if (group.lon <= FACING) return 'Facing Earth'

  return 'Turning out of view'
}

export function turningWords(group) {
  if (group.lon < -FACING) return `Turning into view. It’ll reach the middle in about ${Math.max(1, Math.round(-group.lon / DAY_TURN))} days.`
  if (group.lon <= FACING) return 'Facing Earth right now.'

  const days = Math.round((90 - group.lon) / DAY_TURN)

  return days < 1 ? 'Turning out of view today.' : `Turning out of view in about ${days} day${days === 1 ? '' : 's'}.`
}



// CALM WORDS

const CALM = {
  A: ['Simple and calm', 'α'],
  B: ['A little tangled', 'β'],
  G: ['Tangled', 'γ'],
  BG: ['Tangled', 'βγ'],
  BD: ['Very tangled, most likely to flare', 'βδ'],
  GD: ['Very tangled, most likely to flare', 'γδ'],
  BGD: ['Very tangled, most likely to flare', 'βγδ'],
}

export function calmWords(mag) {
  const [words, code] = CALM[mag] ?? ['Not measured', '']

  return { words, code }
}



// FLARE WORDS

const ORDER = 'CMX'

export function flareKind(size) {
  return { C: 'Small', M: 'Medium', X: 'Big' }[size[0]]
}

function biggest(flares) {
  return flares
    .map(flare => flare.size)
    .sort((a, b) => ORDER.indexOf(b[0]) - ORDER.indexOf(a[0]) || parseFloat(b.slice(1)) - parseFloat(a.slice(1)))[0]
}

export function flareRows(flares, timeZone) {
  const dayOf = time => new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date(time))
  const rows = []
  const small = new Map()

  for (const flare of [...flares].sort((a, b) => new Date(b.time) - new Date(a.time))) {
    const day = dayOf(flare.time)

    if (flare.size[0] !== 'C') {
      rows.push({ count: 1, size: flare.size, time: flare.time, latest: flare.time, day })
      continue
    }

    const row = small.get(day)

    if (row) {
      row.count += 1
      row.time = null
      row.size = biggest([{ size: row.size }, flare])
    } else {
      const fresh = { count: 1, size: flare.size, time: flare.time, latest: flare.time, day }

      small.set(day, fresh)
      rows.push(fresh)
    }
  }

  return rows
}

function within(flares, now, hours) {
  return flares.filter(flare => now - new Date(flare.time) < hours * HOUR)
}



// SUMMARY

export function moodWords(flares, now) {
  const top = biggest(within(flares, now, 24))

  return !top || top[0] === 'C' ? 'Calm day' : top[0] === 'M' ? 'Busy day' : 'Very busy day'
}

export function sunSummary(groups, flares, now, { flaresFailed = false, mood: withMood = true } = {}) {
  const recent = within(flares, now, 24)
  const top = biggest(recent)

  const spots = groups.length === 0
    ? 'No sunspots today. A spotless Sun!'
    : `${groups.length} sunspot group${groups.length === 1 ? '' : 's'}, biggest ${lowerFirst(widthWords(groups[0])).replace(/^about /, '~')}.`

  const flareLine = recent.length === 0
    ? 'No flares in 24 hours.'
    : `${recent.length} flare${recent.length === 1 ? '' : 's'} in 24 hours, biggest ${flareKind(top).toLowerCase()} (${top}).`

  const mood = !top || top[0] === 'C' ? 'A calm day on the Sun.' : top[0] === 'M' ? 'A busy day on the Sun!' : 'A very busy day on the Sun!'

  if (flaresFailed) return `${spots} Couldn’t get NOAA’s flare list right now.`

  return withMood ? `${spots} ${flareLine} ${mood}` : `${spots} ${flareLine}`
}



// LATE PICTURES

export function lateWords(newest, now, timeZone) {
  return now - newest > LATE ? `NASA’s newest picture is from ${clock(newest, timeZone)}.` : null
}



// AURORA

const STORM_WORDS = { 1: 'a minor', 2: 'a moderate', 3: 'a strong', 4: 'a severe', 5: 'an extreme' }

export function auroraWords({ storm, stormFailed = false, flares, now }) {
  if (storm?.when === 'now') {
    const words = STORM_WORDS[storm.level]

    return {
      likely: true,
      text: `${words[0].toUpperCase()}${words.slice(1)} geomagnetic storm is under way right now. Big flares often send a cloud of solar material toward Earth, and it can spark auroras a day or two later.`,
    }
  }

  if (storm) {
    const peak = storm.peak ? `, and ${STORM_WORDS[storm.peak.level]} one ${storm.peak.when}` : ''

    return {
      likely: true,
      text: `NOAA expects ${STORM_WORDS[storm.level]} geomagnetic storm ${storm.when}${peak}. Big flares often send a cloud of solar material toward Earth, and it can spark auroras a day or two later.`,
    }
  }

  const big = biggest(within(flares, now, 72).filter(flare => /^[MX]/.test(flare.size)))

  if (big) {
    const when = within(flares, now, 24).some(flare => flare.size === big) ? 'in the past day' : 'in the past few days'

    return {
      likely: false,
      text: `A ${flareKind(big).toLowerCase()} flare went off ${when}. If it sent a cloud of solar material our way, auroras could follow a day or two later.${stormFailed ? '' : ' NOAA doesn’t expect a storm yet.'}`,
    }
  }

  if (stormFailed) return { likely: false, text: 'Couldn’t get NOAA’s storm forecast right now, so we can’t say.' }

  return { likely: false, text: 'Not likely right now. NOAA doesn’t expect any geomagnetic storms in the next three days.' }
}



// FACTS

export const SUN_FACTS = [
  'The Sun turns about once every 27 days, so a sunspot takes about two weeks to cross the side facing us.',
  'About 1.3 million Earths could fit inside the Sun.',
  'Sunlight takes about 8 minutes to reach us, so you always see the Sun as it was 8 minutes ago.',
  'Sunspots only look dark next to the rest of the Sun. On their own, they would shine brighter than a full Moon.',
  'The Sun goes through a cycle of about 11 years, from hardly any sunspots to lots of them and back again.',
  'The Sun’s middle spins faster than its poles, so its sunspots slowly stretch and drift.',
]

export function sunFact(date) {
  const day = Math.floor(date.getTime() / (24 * HOUR))

  return SUN_FACTS[day % SUN_FACTS.length]
}
