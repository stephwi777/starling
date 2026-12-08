import * as Astronomy from 'astronomy-engine'
import { distanceWords } from '../moonFacts.js'
import { localNoon, localParts } from '../night.js'
import { clock } from '../words.js'
import { DAY, HOUR, dayKey, horizon, nightKey } from './skyTools.js'



// SETTINGS

const SUPER_SHARE = 0.1
const MICRO_KM = 405000
const HARVEST_REACH = 20 * DAY
const DARK = -18
const DARK_HOURS = 3
const REACH = 15

const FULL_LABELS = {
  'full-moon': 'every Full Moon',
  supermoon: 'every supermoon',
  micromoon: 'every micromoon',
  'blue-moon': 'every Blue Moon',
}

const NAMES = ['Wolf', 'Snow', 'Worm', 'Pink', 'Flower', 'Strawberry', 'Buck', 'Sturgeon', 'Corn', 'Hunter’s', 'Beaver', 'Cold']



// HELPERS

function moonKm(date) {
  return Astronomy.GeoMoon(date).Length() * Astronomy.KM_PER_AU
}

const biggestCache = new Map()

function isSuper(date, km) {
  const apsides = []
  let apsis = Astronomy.SearchLunarApsis(new Date(date.getTime() - 16 * DAY))

  while (apsis.time.date < new Date(date.getTime() + 16 * DAY)) {
    apsides.push(apsis)
    apsis = Astronomy.NextLunarApsis(apsis)
  }

  const nearest = kind => apsides.filter(item => item.kind === kind).sort((a, b) => Math.abs(a.time.date - date) - Math.abs(b.time.date - date))[0]
  const perigee = nearest(Astronomy.ApsisKind.Pericenter)
  const apogee = nearest(Astronomy.ApsisKind.Apocenter)

  return Boolean(perigee && apogee) && km <= perigee.dist_km + SUPER_SHARE * (apogee.dist_km - perigee.dist_km)
}

function biggestOf(year, timeZone) {
  const key = `${year} ${timeZone}`

  if (!biggestCache.has(key)) {
    let best = null
    let full = Astronomy.SearchMoonPhase(180, new Date(Date.UTC(year, 0, 1) - DAY), 40)

    while (full && full.date < new Date(Date.UTC(year + 1, 0, 1) + DAY)) {
      if (localParts(full.date, timeZone).year === year && (!best || moonKm(full.date) < moonKm(best))) best = full.date
      full = Astronomy.SearchMoonPhase(180, new Date(full.date.getTime() + DAY), 40)
    }

    biggestCache.set(key, best?.getTime())
  }

  return biggestCache.get(key)
}

function sameMonth(a, b, timeZone) {
  const one = localParts(a, timeZone)
  const two = localParts(b, timeZone)

  return one.year === two.year && one.month === two.month
}

function moonrise(date, observer) {
  const rise = Astronomy.SearchRiseSet('Moon', observer, 1, new Date(date.getTime() - DAY / 2), 1)

  return rise?.date ?? null
}

function base(kinds, date, place, extra) {
  return {
    id: `${kinds[0]}-${date.getTime()}`,
    kinds,
    group: 'moon',
    date,
    day: dayKey(date, place.timeZone),
    time: clock(date, place.timeZone),
    here: true,
    where: null,
    tags: [],
    ...extra,
  }
}



// DARK NIGHTS

function moonCrossings(observer, from, to) {
  const found = []

  for (const direction of [1, -1]) {
    let start = from

    while (start < to) {
      const event = Astronomy.SearchRiseSet('Moon', observer, direction, start, (to - start) / DAY)

      if (!event || event.date >= to) break

      found.push(event.date)
      start = new Date(event.date.getTime() + 60 * 1000)
    }
  }

  return found.sort((a, b) => a - b)
}

function moonlessHours(noon, observer) {
  const dusk = Astronomy.SearchAltitude('Sun', observer, -1, noon, 1, DARK)
  const dawn = dusk && Astronomy.SearchAltitude('Sun', observer, 1, dusk.date, 1, DARK)

  if (!dawn || dawn.date - noon > DAY) return 0

  const edges = [dusk.date, ...moonCrossings(observer, dusk.date, dawn.date), dawn.date]
  let hours = 0

  for (let i = 0; i < edges.length - 1; i++) {
    const middle = new Date((edges[i].getTime() + edges[i + 1].getTime()) / 2)

    if (horizon('Moon', middle, observer).alt < 0) hours += (edges[i + 1] - edges[i]) / HOUR
  }

  return hours
}

function shiftKey(key, days) {
  const [year, month, day] = key.split('-').map(Number)

  return new Date(Date.UTC(year, month - 1, day + days, 12)).toISOString().slice(0, 10)
}

function darkNights(date, place, observer) {
  const middle = nightKey(date, place.timeZone)
  const hoursOf = key => moonlessHours(localNoon(...key.split('-').map(Number), place.timeZone), observer)
  const nights = {}

  for (const direction of [-1, 1]) {
    for (let step = direction < 0 ? 0 : 1; step <= REACH; step++) {
      const key = shiftKey(middle, step * direction)
      const hours = hoursOf(key)

      if (hours < DARK_HOURS) break

      nights[key] = hours
    }

    if (!(middle in nights)) return undefined
  }

  const keys = Object.keys(nights).sort()

  const most = Math.max(...Object.values(nights))

  return {
    from: keys[0],
    to: keys.at(-1),
    shade: 'dark',
    strength: Object.fromEntries(keys.map(key => [key, Math.round((nights[key] / most) * 100) / 100])),
  }
}



// FULL MOON NAME

function harvestFull(year) {
  const equinox = Astronomy.Seasons(year).sep_equinox.date
  const before = Astronomy.SearchMoonPhase(180, new Date(equinox.getTime() - HARVEST_REACH), 40)

  return [before.date, Astronomy.SearchMoonPhase(180, new Date(before.date.getTime() + DAY), 40).date]
    .reduce((best, next) => (Math.abs(next - equinox) < Math.abs(best - equinox) ? next : best))
}

export function fullMoonName(date, place) {
  if (place.latitude < 0) return null

  const { year, month } = localParts(date, place.timeZone)
  const harvest = harvestFull(year)

  if (Math.abs(date - harvest) < DAY) return 'Harvest'
  if (date > harvest && date - harvest < 35 * DAY) return 'Hunter’s'

  return NAMES[month - 1]
}



// FULL AND NEW

function fullEvent(date, previous, place, observer) {
  const km = moonKm(date)
  const name = fullMoonName(date, place)
  const blue = previous && sameMonth(previous, date, place.timeZone)
  const superFull = isSuper(date, km)
  const { year } = localParts(date, place.timeZone)
  const biggest = biggestOf(year, place.timeZone) === date.getTime()
  const tags = [superFull && 'Supermoon', km > MICRO_KM && 'Micromoon', blue && 'Blue Moon', biggest && `Biggest of ${year}`].filter(Boolean)
  const kinds = ['full-moon', superFull && 'supermoon', km > MICRO_KM && 'micromoon', blue && 'blue-moon'].filter(Boolean)
  const title = name ? `Full ${name} Moon` : 'Full Moon'
  const rise = moonrise(date, observer)

  const notes = [
    'Rises around sunset and shines all night.',
    superFull && 'A supermoon: the Moon is close to Earth, so it looks a little bigger and brighter than usual.',
    km > MICRO_KM && 'A micromoon: the Moon is far from Earth, so it looks a little smaller than usual.',
    blue && 'A Blue Moon: the second full Moon this month.',
  ].filter(Boolean)

  return base(kinds, date, place, {
    subjects: kinds.map(kind => ({ key: kind, label: FULL_LABELS[kind] })),
    icon: 'full-moon',
    short: name ? `${name} Moon` : 'Full Moon',
    tiny: blue ? 'Blue Moon' : superFull ? 'Super\u00admoon' : 'Full Moon',
    name: title,
    tags,
    note: notes.join(' '),
    rows: [
      ['Moonrise', rise ? clock(rise, place.timeZone) : 'No moonrise'],
      ['Distance', distanceWords(km, place.country)],
    ],
  })
}

function newEvent(date, previous, place, observer) {
  const black = previous && sameMonth(previous, date, place.timeZone)
  const range = darkNights(date, place, observer)

  return base(['new-moon', black && 'black-moon'].filter(Boolean), date, place, {
    subjects: [{ key: 'new-moon', label: 'every New Moon' }, black && { key: 'black-moon', label: 'every Black Moon' }].filter(Boolean),
    icon: 'new-moon',
    short: black ? 'Black Moon' : 'New Moon',
    tiny: black ? 'Black Moon' : 'New Moon',
    name: 'New Moon',
    tags: black ? ['Black Moon'] : [],
    note: `The Moon is lost in the Sun’s glare, so the nights are at their darkest. Great for faint galaxies and the Milky Way.${black ? ' A Black Moon: the second new Moon this month.' : ''}${range ? ' With this card open, the dark nights around it are shaded, darker on darker nights.' : ''}`,
    rows: [],
    ...(range && { range }),
  })
}

function quarterEvent(date, first, place) {
  return base(['quarter-moon'], date, place, {
    subjects: [{ key: 'quarter-moon', label: 'every first and last quarter Moon' }],
    icon: first ? 'first-quarter' : 'last-quarter',
    short: first ? 'First quarter' : 'Last quarter',
    tiny: first ? 'First quarter' : 'Last quarter',
    name: first ? 'First quarter Moon' : 'Last quarter Moon',
    note: first ? 'Half lit and high in the evening sky. Craters stand out along the edge of the shadow.' : 'Half lit, rising around midnight and high at dawn.',
    rows: [],
  })
}



// PHASES

function phaseEvents(start, end, place, observer) {
  const events = []
  const last = { 0: null, 2: null }
  let quarter = Astronomy.SearchMoonQuarter(new Date(start.getTime() - 32 * DAY))

  while (quarter.time.date < end) {
    const date = quarter.time.date
    const inside = date >= start

    if (quarter.quarter === 0 && inside) events.push(newEvent(date, last[0], place, observer))
    if (quarter.quarter === 2 && inside) events.push(fullEvent(date, last[2], place, observer))
    if ((quarter.quarter === 1 || quarter.quarter === 3) && inside) events.push(quarterEvent(date, quarter.quarter === 1, place))
    if (quarter.quarter in last) last[quarter.quarter] = date

    quarter = Astronomy.NextMoonQuarter(quarter)
  }

  return events
}



// DISTANCE

function distanceEvents(start, end, place) {
  const events = []
  let apsis = Astronomy.SearchLunarApsis(start)

  while (apsis.time.date < end) {
    const close = apsis.kind === 0

    events.push(base(['moon-distance'], apsis.time.date, place, {
      subjects: [close ? { key: 'moon-closest', label: 'every time the Moon is closest' } : { key: 'moon-farthest', label: 'every time the Moon is farthest' }],
      icon: close ? 'moon-close' : 'moon-far',
      short: close ? 'Moon closest' : 'Moon farthest',
      tiny: close ? 'Moon closest' : 'Moon farthest',
      name: close ? 'Moon at its closest' : 'Moon at its farthest',
      note: close ? 'The Moon reaches the nearest point of its orbit (perigee).' : 'The Moon reaches the farthest point of its orbit (apogee).',
      rows: [['Distance', distanceWords(apsis.dist_km, place.country)]],
    }))

    apsis = Astronomy.NextLunarApsis(apsis)
  }

  return events
}



// NODES

function nodeEvents(start, end, place) {
  const events = []
  let node = Astronomy.SearchMoonNode(start)

  while (node.time.date < end) {
    events.push(base(['moon-node'], node.time.date, place, {
      subjects: [{ key: 'moon-node', label: 'every time the Moon crosses the Sun’s path' }],
      icon: 'moon-node',
      short: 'Moon on Sun’s path',
      tiny: 'Sun’s path',
      name: 'Moon crosses the Sun’s path',
      note: `The Moon crosses the ecliptic (the Sun’s path) heading ${node.kind > 0 ? 'north' : 'south'}. Eclipses can only happen when a new or full Moon falls near one of these crossings.`,
      rows: [],
    }))

    node = Astronomy.NextMoonNode(node)
  }

  return events
}



// MOON EVENTS

export function moonEvents(start, end, place, observer) {
  return [
    ...phaseEvents(start, end, place, observer),
    ...distanceEvents(start, end, place),
    ...nodeEvents(start, end, place),
  ]
}
