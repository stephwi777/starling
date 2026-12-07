import * as Astronomy from 'astronomy-engine'
import { localParts } from '../night.js'
import { addDays, daysIn, keyOf, localMidnight, noonOf } from './days.js'
import { sunDay } from './events.js'
import { csvLine } from './month.js'
import { fmt, lengthWords, time } from './words.js'



// SETTINGS

const DAY_MINUTES = 1440
const DAY = 24 * 60 * 60 * 1000

const STEPS = [
  ['astroDawn', 'astro'],
  ['nauticalDawn', 'nautical'],
  ['civilDawn', 'civil'],
  ['rise', 'day'],
  ['set', 'civil'],
  ['civilDusk', 'nautical'],
  ['nauticalDusk', 'astro'],
  ['astroDusk', 'night'],
]



// DAYS

export function monthDays(place, year, month) {
  return Array.from({ length: daysIn(year, month) }, (_, i) => {
    const d = { year, month, day: i + 1 }

    return { d, sun: sunDay(place, d) }
  })
}

export function yearDays(place, year) {
  return Array.from({ length: 12 }, (_, m) => monthDays(place, year, m + 1)).flat()
}



// SEGMENTS

function minutesOf(date, timeZone) {
  const parts = localParts(date, timeZone)

  return parts.hour * 60 + parts.minute
}

export function segments(sun, timeZone) {
  const changes = STEPS.filter(([key]) => sun[key]).map(([key, id]) => ({ at: minutesOf(sun[key], timeZone), id })).sort((a, b) => a.at - b.at)
  const out = []
  let from = 0
  let id = sun.startBand

  for (const change of changes) {
    if (change.at > from) out.push({ id, from, to: change.at })
    from = Math.max(from, change.at)
    id = change.id
  }

  out.push({ id, from, to: DAY_MINUTES })

  return out
}



// SUMMARY

function fromNoon(day, field, timeZone) {
  const at = day.sun[field]
  const peak = day.sun.top?.time ?? noonOf(day.d, timeZone)
  let shift = 0

  if (field === 'set' && at < peak) shift = DAY
  if (field === 'rise' && at > peak) shift = -DAY

  return at - noonOf(day.d, timeZone) + shift
}

function pick(list, field, timeZone, better) {
  return list.reduce((best, day) => (better(fromNoon(day, field, timeZone), fromNoon(best, field, timeZone)) ? day : best))
}

function monthSummary(place, year, month, days) {
  const tz = place.timeZone
  const name = fmt(noonOf({ year, month, day: 15 }, tz), tz, { month: 'long' })
  const risen = days.filter(day => day.sun.rise && day.sun.set)
  const start = localMidnight({ year, month, day: 1 }, tz)
  const end = localMidnight(addDays({ year, month, day: daysIn(year, month) }, 1), tz)
  const full = Astronomy.SearchMoonPhase(180, start, 32)
  const fulls = full && full.date < end ? [full.date] : []
  const second = full ? Astronomy.SearchMoonPhase(180, new Date(full.date.getTime() + 86400000), 32) : null

  if (second && second.date < end) fulls.push(second.date)

  if (!risen.length) return { name, rise: '—', set: '—', length: days[0].sun.startBand === 'day' ? 'Sun up all day' : 'Sun down all day', full: fulls.map(date => fmt(date, tz, { month: 'short', day: 'numeric' })).join(', ') || '—' }

  const early = pick(risen, 'rise', tz, (a, b) => a < b)
  const late = pick(risen, 'set', tz, (a, b) => a > b)
  const lengths = risen.map(day => day.sun.length).filter(Boolean)

  return {
    name,
    rise: `${time(early.sun.rise, tz)} on ${early.d.day}`,
    set: `${time(late.sun.set, tz)} on ${late.d.day}`,
    length: lengths.length ? `${lengthWords(Math.min(...lengths), false)} to ${lengthWords(Math.max(...lengths), false)}` : '—',
    full: fulls.map(date => fmt(date, tz, { month: 'short', day: 'numeric' })).join(', ') || '—',
  }
}

function polarRuns(days, test) {
  const runs = []

  days.forEach((day, i) => {
    if (!test(day)) return
    if (i > 0 && test(days[i - 1])) runs.at(-1).to = day.d
    else runs.push({ from: day.d, to: day.d })
  })

  const first = runs[0]
  const last = runs.at(-1)

  if (runs.length > 1 && keyOf(first.from) === keyOf(days[0].d) && keyOf(last.to) === keyOf(days.at(-1).d)) {
    last.to = first.to
    runs.shift()
  }

  return runs
}

export function yearSummary(place, days) {
  const year = days[0].d.year
  const withLength = days.filter(day => day.sun.length)
  const longest = withLength.length ? withLength.reduce((a, b) => (b.sun.length > a.sun.length ? b : a)) : null
  const shortest = withLength.length ? withLength.reduce((a, b) => (b.sun.length < a.sun.length ? b : a)) : null
  const months = Array.from({ length: 12 }, (_, m) => monthSummary(place, year, m + 1, days.filter(day => day.d.month === m + 1)))

  const still = day => !day.sun.rise && !day.sun.set
  const up = polarRuns(days, day => still(day) && day.sun.startBand === 'day')
  const down = polarRuns(days, day => still(day) && day.sun.startBand !== 'day')

  return { longest, shortest, months, up, down }
}

export function yearLine(summary, timeZone, details) {
  const date = d => fmt(noonOf(d, timeZone), timeZone, { month: 'short', day: 'numeric' })
  const spans = runs => runs.map(run => `from ${date(run.from)} to ${date(run.to)}`).join(' and ')
  const parts = [
    summary.up.length && `never sets ${spans(summary.up)}`,
    summary.down.length && `never rises ${spans(summary.down)}`,
  ].filter(Boolean)

  if (parts.length) return `The Sun ${parts.join(', and ')}.`
  if (!summary.longest) return 'The Sun doesn’t rise and set every day here, so there’s no longest or shortest day.'

  return `Longest day ${date(summary.longest.d)} (${lengthWords(summary.longest.sun.length, details)}). Shortest day ${date(summary.shortest.d)} (${lengthWords(summary.shortest.sun.length, details)}).`
}



// CSV

export function yearCsv(place, days) {
  const tz = place.timeZone
  const header = csvLine(['Date', 'Astronomical dawn', 'Nautical dawn', 'Civil dawn', 'Sunrise', 'Sunset', 'Civil dusk', 'Nautical dusk', 'Astronomical dusk', 'Day length'])
  const rows = days.map(({ d, sun }) => csvLine([
    keyOf(d),
    ...['astroDawn', 'nauticalDawn', 'civilDawn', 'rise', 'set', 'civilDusk', 'nauticalDusk', 'astroDusk'].map(key => time(sun[key], tz) ?? ''),
    sun.length ? lengthWords(sun.length, true) : '',
  ]))

  return `${[header, ...rows].join('\n')}\n`
}



// KEYS

const MOVES = { ArrowLeft: -1, ArrowRight: 1, PageUp: -30, PageDown: 30, Home: -Infinity, End: Infinity }

export function moveIndex(index, key, length) {
  if (!(key in MOVES)) return null

  return Math.min(length - 1, Math.max(0, index + MOVES[key]))
}
