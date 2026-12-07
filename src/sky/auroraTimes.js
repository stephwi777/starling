import * as Astronomy from 'astronomy-engine'



// SETTINGS

const HOUR = 60 * 60 * 1000
const STORM_NAMES = { G1: 'minor', G2: 'moderate', G3: 'strong', G4: 'severe', G5: 'extreme' }



// SKY

export function sunAltitude(date, latitude, longitude) {
  const observer = new Astronomy.Observer(latitude, longitude, 0)
  const sky = Astronomy.Equator('Sun', date, observer, true, true)
  return Astronomy.Horizon(date, observer, sky.ra, sky.dec, 'normal').altitude
}

export function darkSpan(place, now) {
  const observer = new Astronomy.Observer(place.latitude, place.longitude, 0)
  const darkNow = sunAltitude(now, place.latitude, place.longitude) < -12
  const from = darkNow ? new Date(now.getTime() - 16 * HOUR) : now
  const begin = Astronomy.SearchAltitude('Sun', observer, -1, from, 2, -12)

  if (!begin && darkNow) {
    const end = Astronomy.SearchAltitude('Sun', observer, 1, now, 1, -12)
    return { begin: end ? now : null, end: end?.date ?? null, allDark: !end }
  }

  const end = begin && Astronomy.SearchAltitude('Sun', observer, 1, begin.date, 2, -12)
  return { begin: begin?.date ?? null, end: end?.date ?? null, allDark: false }
}

export function moonTonight(place, span, now) {
  const at = span.begin ?? now
  const observer = new Astronomy.Observer(place.latitude, place.longitude, 0)
  const lit = Astronomy.Illumination('Moon', at).phase_fraction
  const waxing = Astronomy.MoonPhase(at) < 180
  const rise = Astronomy.SearchRiseSet('Moon', observer, 1, new Date(at.getTime() - 12 * HOUR), 1)
  const set = Astronomy.SearchRiseSet('Moon', observer, -1, at, 1)
  const name = lit < 0.05 ? 'New Moon' : lit < 0.4 ? `${waxing ? 'Waxing' : 'Waning'} crescent` : lit < 0.6 ? `${waxing ? 'First' : 'Last'} quarter` : lit < 0.95 ? `${waxing ? 'Waxing' : 'Waning'} gibbous` : 'Full Moon'
  return { name, lit: Math.round(lit * 100), angle: Astronomy.MoonPhase(at), rise: rise?.date ?? null, set: set?.date ?? null, bright: lit > 0.6 }
}



// WORDS

export function hourWord(date, timeZone) {
  const word = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone }).format(date).replace(':00', '').replace(/\s/g, '').toLowerCase()

  return { '12am': 'midnight', '12pm': 'noon' }[word] ?? word
}

export function darkWords(span, timeZone) {
  if (span.allDark) return 'Dark all day'
  if (!span.begin) return 'Not dark enough tonight'
  return `${hourWord(span.begin, timeZone)} to ${span.end ? hourWord(span.end, timeZone) : 'morning'}`
}

export function dayWord(date, timeZone) {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone }).format(date)
}

function nightKey(date, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date(date.getTime() - 12 * HOUR))
}

function tonightKey(now, place) {
  if (sunAltitude(now, place.latitude, place.longitude) < -12) return nightKey(now, place.timeZone)
  return new Intl.DateTimeFormat('en-CA', { timeZone: place.timeZone }).format(now)
}



// KP

export function parseKp(json) {
  return json.map(row => ({ start: new Date(`${row.time_tag}Z`), kp: row.kp, scale: row.noaa_scale ?? null }))
}

export function kpNow(rows, now, minuteKp) {
  return rows.find(row => row.start <= now && now - row.start < 3 * HOUR)?.kp ?? minuteKp
}

export function stormSentence(rows, now, timeZone) {
  const current = rows.find(row => row.start <= now && now - row.start < 3 * HOUR)
  if (current?.scale) return `NOAA says a ${STORM_NAMES[current.scale]} storm (${current.scale}) is happening now.`
  const storm = rows.filter(row => row.start > now && row.scale).sort((a, b) => b.scale.localeCompare(a.scale))[0]
  if (!storm) return 'No storms expected in the next 3 days. The Sun’s been fairly calm.'
  return `NOAA expects a ${STORM_NAMES[storm.scale]} storm (${storm.scale}) around ${hourWord(storm.start, timeZone)} ${dayWord(storm.start, timeZone)}.`
}



// BLOCKS

export function makeBlocks(rows, now, nowKp, place) {
  const blocks = [{ id: 'now', start: now, mid: now, kp: nowKp, scale: null, isNow: true }]

  rows.filter(row => row.start > now).forEach(row => {
    const moments = [1.5, 0, 3, 0.75, 2.25].map(hours => new Date(row.start.getTime() + hours * HOUR))
    const mid = moments.find(moment => sunAltitude(moment, place.latitude, place.longitude) < -12)
    if (mid) blocks.push({ id: row.start.toISOString(), start: row.start, mid, kp: row.kp, scale: row.scale, isNow: false })
  })

  const tonight = tonightKey(now, place)

  return blocks.map(block => {
    const key = nightKey(block.mid, place.timeZone)
    return {
      ...block,
      night: key === tonight ? 'Tonight' : `${dayWord(new Date(`${key}T12:00:00Z`), 'UTC')} night`,
      time: block.isNow ? 'Now' : hourWord(block.start, place.timeZone),
    }
  })
}

export function firstBlock(blocks, now, place) {
  if (sunAltitude(now, place.latitude, place.longitude) < -12) return 'now'
  return blocks[1]?.id ?? 'now'
}
