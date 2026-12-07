import { localParts } from '../night.js'



// SETTINGS

export const MIN = '1900-01-01'
export const MAX = '2100-12-31'

const DAY = 24 * 60 * 60 * 1000
const QUARTER_HOUR = 15 * 60 * 1000



// KEYS

function pad(n) {
  return String(n).padStart(2, '0')
}

export function keyOf(d) {
  return `${d.year}-${pad(d.month)}-${pad(d.day)}`
}

export function fromKey(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key ?? '')

  if (!match || key < MIN || key > MAX) return null

  const [year, month, day] = match.slice(1).map(Number)

  if (month < 1 || month > 12 || day < 1 || day > daysIn(year, month)) return null

  return { year, month, day }
}



// STEPS

export function addDays(d, n) {
  const t = new Date(Date.UTC(d.year, d.month - 1, d.day + n))

  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() }
}

export function addMonths(d, n) {
  const t = new Date(Date.UTC(d.year, d.month - 1 + n, 1))

  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: 1 }
}

export function daysIn(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}



// LOCAL TIME

function localAt(d, hour, timeZone) {
  const target = Date.UTC(d.year, d.month - 1, d.day, hour)
  let guess = target

  for (let i = 0; i < 3; i++) {
    const shown = localParts(new Date(guess), timeZone)

    guess -= Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute) - target
  }

  for (let i = 0; i < 16 && keyOf(localParts(new Date(guess), timeZone)) < keyOf(d); i++) guess += QUARTER_HOUR

  return new Date(guess)
}

export function localMidnight(d, timeZone) {
  return localAt(d, 0, timeZone)
}

export function noonOf(d, timeZone) {
  return localAt(d, 12, timeZone)
}

export function atHour(d, hour, timeZone) {
  return localAt(d, hour, timeZone)
}

export function bounds(d, timeZone) {
  return { start: localMidnight(d, timeZone), end: localMidnight(addDays(d, 1), timeZone) }
}

export function todayOf(timeZone, now = new Date()) {
  const { year, month, day } = localParts(now, timeZone)

  return { year, month, day }
}

export function skipped(d, timeZone) {
  const { start, end } = bounds(d, timeZone)

  return end <= start
}

export function clockShift(d, timeZone) {
  const { start, end } = bounds(d, timeZone)

  if (end <= start) return null
  if (end - start > DAY) return 'back'
  if (end - start < DAY) return 'forward'

  return null
}



// STEPS

function clamp(d) {
  const key = keyOf(d)

  if (key < MIN) return fromKey(MIN)
  if (key > MAX) return fromKey(MAX)

  return d
}

export function stepDate(d, view, n) {
  if (view === 'day') return clamp(addDays(d, n))
  if (view === 'month') return clamp(addMonths(d, n))

  const year = d.year + n

  return clamp({ year, month: d.month, day: Math.min(d.day, daysIn(year, d.month)) })
}
