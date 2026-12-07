import { moonbowAt, moonHaloAt, rainbowAt, sunColor, sunDogsAt } from './colorsRules.js'
import { dayStarts, opposite, skyAt, sunEvents } from './colorsSun.js'
import { clock, compass } from './words.js'



// SETTINGS

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const SUN_WORDS = [null, 'Not much color', 'Some color', 'Could be lovely']
const NIGHT = ['moonbow', 'moonhalo']

const HOURLY = [
  { kind: 'rainbow', name: 'Rainbow', rule: rainbowAt, face: sky => `Face ${compass(opposite(sky.sunAz))}, with the Sun behind you` },
  { kind: 'sundogs', name: 'Sun dogs and halos', rule: sunDogsAt, face: () => 'Look beside the Sun, about two hand-spans to each side' },
  { kind: 'moonbow', name: 'Moonbow', rule: moonbowAt, face: sky => `Face ${compass(opposite(sky.moonAz))}, with the Moon behind you` },
  { kind: 'moonhalo', name: 'Moon halo', rule: moonHaloAt, face: () => 'Look for a big ring around the Moon, about two hand-spans out' },
]



// WORDS

export function levelWord(kind, level) {
  if (!level) return null
  if (kind === 'sunrise' || kind === 'sunset') return SUN_WORDS[level]
  if (kind === 'moonbow') return 'Maybe (rare)'

  return level === 3 ? 'Good chance' : 'Maybe'
}

export function bestWords(start, end, timeZone) {
  const from = clock(start, timeZone)
  const to = clock(end, timeZone)
  const half = text => text.match(/(am|pm)$/)?.[1]

  if (half(from) && half(from) === half(to)) return `best from ${from.replace(/(am|pm)$/, '')} to ${to.replace(/(am|pm)$/, '')}`

  return `best from ${from} to ${to}`
}

function windowText(start, end, timeZone) {
  if (end - start <= HOUR) return clock(start, timeZone)

  const from = clock(start, timeZone)
  const to = clock(end, timeZone)
  const half = text => text.match(/(am|pm)$/)?.[1]

  return half(from) && half(from) === half(to) ? `${from.replace(/(am|pm)$/, '')}–${to}` : `${from}–${to}`
}

function format(date, timeZone, options) {
  return new Intl.DateTimeFormat('en-US', { timeZone, ...options }).format(date)
}

function dayLabels(start, index, timeZone) {
  const weekday = format(start, timeZone, { weekday: 'long' })
  const monthDay = format(start, timeZone, { month: 'short', day: 'numeric' })

  return {
    weekday,
    title: ['Today', 'Tomorrow'][index] ?? weekday,
    date: index < 2 ? `${weekday}, ${monthDay}` : monthDay,
  }
}



// SUNRISE AND SUNSET

function sunShow(kind, event, weather, haze, timeZone) {
  const before = kind === 'sunset' ? 10 : 20
  const after = kind === 'sunset' ? 20 : 10
  const start = new Date(event.time.getTime() - before * MINUTE)
  const end = new Date(event.time.getTime() + after * MINUTE)
  const result = weather ? sunColor(weather, event, kind, haze(event.time)) : null
  const level = result?.level ?? null

  return {
    kind,
    name: kind === 'sunset' ? 'Sunset' : 'Sunrise',
    when: clock(event.time, timeZone),
    face: `Face ${compass(event.az)} · ${bestWords(start, end, timeZone)}`,
    level,
    word: levelWord(kind, level),
    reason: result?.reason ?? null,
    numbers: result?.numbers ?? null,
    start,
    end,
  }
}

function polarNote(events, sunUp, index, weekday) {
  const when = ['today', 'tomorrow'][index] ?? `on ${weekday}`

  if (!events.sunrise && !events.sunset) return sunUp ? `The Sun doesn’t set here ${when}.` : `The Sun doesn’t rise here ${when}.`
  if (!events.sunset) return `The Sun doesn’t set here ${when}.`
  if (!events.sunrise) return `The Sun doesn’t rise here ${when}.`

  return null
}



// HOURLY SHOWS

function hourlyRuns(place, weather, from, to, sky) {
  const hours = []
  const runs = []

  for (let time = from; time < to; time += HOUR) hours.push({ time, date: new Date(time), view: sky(place, new Date(time)) })

  for (const each of HOURLY) {
    let run = null

    for (const { time, date, view } of hours) {
      const result = each.rule(weather, date, view)

      if (result && run) {
        run.end = time + HOUR
        if (result.level > run.result.level) Object.assign(run, { result, view })
      } else if (result) {
        run = { ...each, start: time, end: time + HOUR, result, view }
        runs.push(run)
      } else {
        run = null
      }
    }
  }

  return runs
}

function hourlyShow(run, index, labels, now, beforeDawn, timeZone) {
  const start = new Date(run.start)
  const end = new Date(run.end)
  const night = NIGHT.includes(run.kind)
  const window = windowText(start, end, timeZone)
  const prefix = beforeDawn ? 'Before dawn' : index === 0 ? 'Tonight' : `${labels.weekday} night`
  const when = run.start <= now ? `Now until ${clock(end, timeZone)}` : night ? `${prefix}, ${window}` : window

  return {
    kind: run.kind,
    name: run.name,
    when,
    face: run.face(run.view),
    level: run.result.level,
    word: levelWord(run.kind, run.result.level),
    reason: run.result.reason,
    numbers: run.result.numbers,
    beforeDawn,
    start,
    end,
  }
}



// DAYS

export function buildDays(place, now, weather, haze = () => null, sky = skyAt) {
  const { timeZone } = place
  const starts = dayStarts(place, now, 4)
  const days = starts.slice(0, 3).map((start, index) => {
    const events = sunEvents(place, start)
    const shows = ['sunrise', 'sunset'].filter(kind => events[kind]).map(kind => sunShow(kind, events[kind], weather, haze, timeZone))

    const sunUp = skyAt(place, new Date(start.getTime() + 12 * HOUR)).sunAlt > 0
    const labels = dayLabels(start, index, timeZone)

    return { key: start.toISOString(), ...labels, shows, note: polarNote(events, sunUp, index, labels.weekday) }
  })

  if (weather) {
    const from = Math.ceil((starts[0].getTime() - 6 * HOUR) / HOUR) * HOUR
    const to = starts[3].getTime() + 6 * HOUR

    for (const run of hourlyRuns(place, weather, from, to, sky)) {
      const anchor = NIGHT.includes(run.kind) ? run.start - 12 * HOUR : run.start
      const early = anchor < starts[0].getTime()
      const index = early ? 0 : starts.findLastIndex(start => start.getTime() <= anchor)

      if (index > 2 || run.end <= now.getTime()) continue

      days[index].shows.push(hourlyShow(run, index, days[index], now.getTime(), early && run.start >= starts[0].getTime(), timeZone))
    }
  }

  for (const day of days) {
    day.shows = day.shows.filter(show => show.end > now).sort((a, b) => a.start - b.start)
  }

  if (weather && !days[0].shows.length && !days[0].note) days[0].note = 'Nothing more to look for today. Check back tomorrow!'

  return days
}



// HIGHLIGHT

export function pickHighlight(days) {
  const all = days.flatMap(day => day.shows.map(show => ({ show, day }))).sort((a, b) => a.show.start - b.show.start)
  const sun = kind => kind === 'sunrise' || kind === 'sunset'

  return all.find(({ show }) => show.level === 3)
    ?? all.find(({ show }) => show.kind === 'moonbow')
    ?? all.find(({ show }) => show.level === 2 && !sun(show.kind))
    ?? null
}

function whenWords(kind, title, beforeDawn) {
  const night = NIGHT.includes(kind)

  if (beforeDawn) return 'before dawn'
  if (title === 'Today') return night ? 'tonight' : 'today'
  if (title === 'Tomorrow') return night ? 'tomorrow night' : 'tomorrow'

  return night ? `on ${title} night` : `on ${title}`
}

export function highlightText({ show, day }) {
  const line = `${show.when} · ${show.face[0].toLowerCase()}${show.face.slice(1)}`
  const good = show.level === 3
  const words = whenWords(show.kind, day.title, show.beforeDawn)

  if (show.kind === 'sunrise' || show.kind === 'sunset') {
    const whose = day.title === 'Today' ? (show.kind === 'sunrise' ? 'This morning’s' : 'Tonight’s') : `${day.title}’s`

    return { title: `${whose} ${show.kind} could be lovely!`, line }
  }

  const titles = {
    rainbow: good ? `Good chance of a rainbow ${words}!` : `A rainbow might show up ${words}!`,
    sundogs: good ? `Good chance of sun dogs ${words}!` : `Sun dogs might show up ${words}!`,
    moonhalo: good ? `Good chance of a moon halo ${words}!` : `A moon halo might show up ${words}!`,
    moonbow: `A moonbow might show up ${words}!`,
  }

  return { title: titles[show.kind], line }
}
