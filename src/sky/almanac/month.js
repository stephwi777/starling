import { phaseName, moonAt } from '../moonFacts.js'
import { hoursWords } from '../darkPanel.js'
import { addDays, daysIn, keyOf, noonOf, skipped } from './days.js'
import { bodyDay, nightOf, planetFacts, sunDay } from './events.js'
import { brightness, changeWords, dayLengthWords, fmt, span, sunMissing, time, twilightMissing } from './words.js'



// TOPICS

export const TOPICS = [
  { id: 'sun', name: 'Sun' },
  { id: 'twilight', name: 'Twilight' },
  { id: 'night', name: 'Night' },
  { id: 'moon', name: 'Moon' },
  { id: 'planets', name: 'Planets' },
]



// SETTINGS

const TWILIGHT = [['astroDawn', -18], ['nauticalDawn', -12], ['civilDawn', -6], ['civilDusk', -6], ['nauticalDusk', -12], ['astroDusk', -18]]



// CELLS

function cell(main, sub = null) {
  return { main: main ?? '—', sub }
}

function degrees(value, details) {
  return details && value !== null ? `${Math.round(value)}°` : null
}

function upWords(top, details) {
  return details && top ? `${top.alt.toFixed(1)}° up` : null
}



// ROWS

function sunRow(place, day, details) {
  const tz = place.timeZone
  const sun = sunDay(place, day)
  const before = sunDay(place, addDays(day, -1))

  return [
    cell(time(sun.rise, tz) ?? sunMissing(sun), degrees(sun.riseAz, details)),
    cell(time(sun.set, tz) ?? sunMissing(sun), degrees(sun.setAz, details)),
    cell(dayLengthWords(sun, details)),
    cell(sun.length && before.length ? changeWords(sun.length - before.length, details) : null),
    cell(sun.top && time(sun.top.time, tz), upWords(sun.top, details)),
  ]
}

function twilightRow(place, day) {
  const sun = sunDay(place, day)

  return TWILIGHT.map(([key, altitude]) => cell(time(sun[key], place.timeZone) ?? twilightMissing(sun, altitude)))
}

function nightRow(place, day) {
  const { dark, moonless, moonlessTotal } = nightOf(place, day)
  const tz = place.timeZone

  return [
    cell(dark ? span(dark.from, dark.to, tz) : 'Not fully dark'),
    cell(moonless.length ? moonless.map(w => span(w.from, w.to, tz)).join(', ') : 'None'),
    cell(moonlessTotal ? hoursWords(moonlessTotal) : 'None'),
  ]
}

function moonRow(place, day, details) {
  const tz = place.timeZone
  const info = bodyDay(place, 'Moon', day)
  const moon = moonAt(noonOf(day, tz))

  return [
    { main: `${Math.round(moon.lit * 100)}%`, sub: phaseName(moon.angle), angle: moon.angle },
    cell(time(info.rise, tz) ?? 'None', degrees(info.riseAz, details)),
    cell(info.top && time(info.top.time, tz), upWords(info.top, details)),
    cell(time(info.set, tz) ?? 'None', degrees(info.setAz, details)),
  ]
}

function planetRow(place, planet, day, details) {
  const tz = place.timeZone
  const info = bodyDay(place, planet, day)
  const facts = planetFacts(place, planet, noonOf(day, tz))

  return [
    cell(time(info.rise, tz) ?? 'None', degrees(info.riseAz, details)),
    cell(info.top && time(info.top.time, tz), upWords(info.top, details)),
    cell(time(info.set, tz) ?? 'None', degrees(info.setAz, details)),
    cell(details ? `Mag ${facts.mag.toFixed(1).replace('-', '−')}` : brightness(facts.mag)),
    cell(facts.note),
  ]
}

const LAYOUTS = {
  sun: { columns: ['Sunrise', 'Sunset', 'Day length', 'Change', 'Solar noon'], row: sunRow },
  twilight: {
    groups: [{ name: 'Morning', span: 3 }, { name: 'Evening', span: 3 }],
    columns: ['Astronomical', 'Nautical', 'Civil', 'Civil', 'Nautical', 'Astronomical'],
    row: twilightRow,
  },
  night: { columns: ['Fully dark', 'Moonless', 'Moonless hours'], row: nightRow },
  moon: { columns: ['Phase', 'Rises', 'Highest', 'Sets'], row: moonRow },
  planets: { columns: ['Rises', 'Highest', 'Sets', 'Brightness', 'Sky'], row: (place, day, details, planet) => planetRow(place, planet, day, details) },
}



// TABLE

export function monthTable(place, topic, planet, d, details) {
  const layout = LAYOUTS[topic]
  const name = topic === 'planets' ? planet : TOPICS.find(t => t.id === topic).name
  const days = Array.from({ length: daysIn(d.year, d.month) }, (_, i) => ({ year: d.year, month: d.month, day: i + 1 }))

  return {
    title: `${name} in ${fmt(noonOf(d, place.timeZone), place.timeZone, { month: 'long', year: 'numeric' })}`,
    groups: layout.groups,
    columns: layout.columns,
    rows: days.map(day => ({ day, cells: skipped(day, place.timeZone) ? layout.columns.map(() => cell('Skipped')) : layout.row(place, day, details, planet) })),
  }
}



// CSV

export function csvLine(values) {
  return values.map(value => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)).join(',')
}

function headings(table) {
  if (!table.groups) return table.columns

  const names = table.groups.flatMap(group => Array(group.span).fill(group.name))

  return table.columns.map((column, i) => `${names[i]} ${column.toLowerCase()}`)
}

export function toCsv(table) {
  const lines = [csvLine(['Date', ...headings(table)]), ...table.rows.map(row => csvLine([keyOf(row.day), ...row.cells.map(c => c.main)]))]

  return `${lines.join('\n')}\n`
}
