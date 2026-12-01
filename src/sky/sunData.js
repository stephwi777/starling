// SETTINGS

const SDO = 'https://sdo.gsfc.nasa.gov/assets/img'
const SLOT = 15 * 60 * 1000
const DELAY = 20 * 60 * 1000



// NASA ADDRESSES

const pad = n => String(n).padStart(2, '0')

export function archiveUrl(code, date, size = 1024) {
  const y = date.getUTCFullYear()
  const m = pad(date.getUTCMonth() + 1)
  const d = pad(date.getUTCDate())
  const stamp = `${y}${m}${d}_${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}00`

  return `${SDO}/browse/${y}/${m}/${d}/${stamp}_${size}_${code}.jpg`
}

export function latestUrl(code, now, size = 1024) {
  return `${SDO}/latest/latest_${size}_${code}.jpg?slot=${Math.floor(now.getTime() / SLOT)}`
}

export async function firstLoaded(slots, probe, batch = 6) {
  for (let i = 0; i < slots.length; i += batch) {
    const group = slots.slice(i, i + batch)
    const results = await Promise.all(group.map(probe))
    const found = results.indexOf(true)

    if (found !== -1) return group[found]
  }

  return null
}

export function slotsBefore(now, count) {
  const start = Math.floor((now.getTime() - DELAY) / SLOT) * SLOT

  return Array.from({ length: count }, (_, i) => new Date(start - i * SLOT))
}



// NOAA

function percent(value) {
  return Math.min(100, Math.max(0, Math.round(Number(value) || 0)))
}

export function parseRegions(entries) {
  const days = {}

  entries.forEach(entry => {
    if (!entry.number_spots || !entry.area) return

    const group = {
      region: entry.region,
      location: entry.location,
      date: entry.observed_date,
      area: entry.area,
      extent: entry.extent,
      spots: entry.number_spots,
      mag: entry.mag_class,
      small: percent(entry.c_flare_probability),
      medium: percent(entry.m_flare_probability),
      big: percent(entry.x_flare_probability),
      cEvents: entry.c_xray_events ?? 0,
      mEvents: entry.m_xray_events ?? 0,
      xEvents: entry.x_xray_events ?? 0,
    }

    days[group.date] = [...(days[group.date] ?? []), group]
  })

  return days
}

export function parseFlares(entries) {
  return entries
    .filter(entry => /^[CMX]/.test(entry.max_class ?? '') && !Number.isNaN(Date.parse(entry.max_time)))
    .map(entry => ({ time: entry.max_time, size: entry.max_class }))
    .sort((a, b) => new Date(b.time) - new Date(a.time))
}

export function parseChances(entries) {
  const newest = [...entries].sort((a, b) => b.date.localeCompare(a.date))[0]

  return { c: percent(newest.c_class_1_day), m: percent(newest.m_class_1_day), x: percent(newest.x_class_1_day) }
}



// STORMS

const STORM_DAY = 24 * 60 * 60 * 1000

function localDate(date, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

function whenWords(stamp, now, timeZone) {
  const start = new Date(`${stamp}T00:00:00Z`)
  const day = localDate(start, timeZone)

  if (start <= now) return 'today'
  if (day === localDate(now, timeZone)) return 'tonight'
  if (day === localDate(new Date(now.getTime() + STORM_DAY), timeZone)) return 'tomorrow'

  return `by ${new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone }).format(start)}`
}

export function parseStorm(scales, now, timeZone) {
  const current = Number(scales['0']?.G?.Scale ?? 0)

  if (current > 0) return { level: current, when: 'now', peak: null }

  const days = ['1', '2', '3']
    .map(key => scales[key])
    .filter(day => day && Number(day.G?.Scale ?? 0) > 0)
    .map(day => ({ level: Number(day.G.Scale), when: whenWords(day.DateStamp, now, timeZone) }))

  if (days.length === 0) return null

  const strongest = days.reduce((top, day) => (day.level > top.level ? day : top))

  return { ...days[0], peak: strongest.level > days[0].level ? strongest : null }
}
