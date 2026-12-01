import * as Astronomy from 'astronomy-engine'



// SETTINGS

const RAD = Math.PI / 180
const DAY = 24 * 60 * 60 * 1000
const SIDEREAL_HOUR = 15.041
const EDGE_MARGIN = 8



// TIME ZONE

function offsetAt(date, timeZone) {
  const text = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' }).formatToParts(date).find(part => part.type === 'timeZoneName').value
  const match = text.match(/GMT([+-])(\d{2}):(\d{2})/)

  if (!match) return 0

  return (match[1] === '-' ? -1 : 1) * (Number(match[2]) + Number(match[3]) / 60)
}

export function standardOffset(timeZone, year) {
  const january = offsetAt(new Date(Date.UTC(year, 0, 15)), timeZone)
  const july = offsetAt(new Date(Date.UTC(year, 6, 15)), timeZone)

  return { hours: Math.min(january, july), summerTime: january !== july }
}



// FRAME

export function wheelFrame(latitude) {
  const south = latitude < 0

  return {
    south,
    latitude: Math.abs(latitude),
    lowest: Math.abs(latitude) - 90 - EDGE_MARGIN,
    turn: south ? -1 : 1,
  }
}

export function toFrame(frame, ra, dec) {
  return frame.south ? [(360 - ra) % 360, -dec] : [ra, dec]
}



// SIZES

export function wheelSizes(paper) {
  const disk = Math.min(paper.width - 60, 540) / 2
  const scale = disk / 270

  return { cx: paper.width / 2, cy: 66 + disk, disk, stars: 228 * scale, cover: 232 * scale, scale }
}

export function wheelRadius(sizes, frame, dec) {
  return sizes.stars * (90 - dec) / (90 - frame.lowest)
}

export function polar(sizes, r, angle) {
  return [sizes.cx + r * Math.cos(angle * RAD), sizes.cy - r * Math.sin(angle * RAD)]
}

export function diskPoint(sizes, frame, ra, dec) {
  const [fra, fdec] = toFrame(frame, ra, dec)

  return polar(sizes, wheelRadius(sizes, frame, fdec), -fra)
}

export function coverPoint(sizes, frame, hourAngle, dec) {
  return polar(sizes, wheelRadius(sizes, frame, dec), -90 + hourAngle)
}



// HORIZON

export function horizonPoint(latitude, azimuth) {
  const lat = latitude * RAD
  const a = azimuth * RAD
  const dec = Math.asin(Math.cos(lat) * Math.cos(a))
  const hourAngle = Math.atan2(-Math.sin(a), -Math.sin(lat) * Math.sin(dec) / Math.cos(lat))

  return { dec: dec / RAD, hourAngle: hourAngle / RAD }
}

export function windowOutline(sizes, frame) {
  return Array.from({ length: 181 }, (_, i) => {
    const point = horizonPoint(frame.latitude, i * 2)

    return coverPoint(sizes, frame, point.hourAngle, point.dec)
  })
}

export function directionMarks(frame) {
  const words = frame.south ? ['South', 'West', 'North', 'East'] : ['North', 'East', 'South', 'West']

  return [0, 90, 180, 270].map((az, i) => ({ word: words[i], az, ...horizonPoint(frame.latitude, az) }))
}



// DATES

export function midnightRa(year, month, day, place, offset) {
  const utc = new Date(Date.UTC(year, month, day + 1) - offset * 60 * 60 * 1000)

  return ((Astronomy.SiderealTime(utc) + place.longitude / 15) * 15 + 720) % 360
}

export function dateTicks(place, year, offset) {
  const first = Date.UTC(year, 0, 1)
  const count = Math.round((Date.UTC(year + 1, 0, 1) - first) / DAY)

  return Array.from({ length: count }, (_, i) => {
    const date = new Date(first + i * DAY)
    const month = date.getUTCMonth()
    const day = date.getUTCDate()

    return { month, day, ra: midnightRa(year, month, day, place, offset) }
  })
}

export function dateAngle(frame, ra) {
  return frame.south ? 180 + ra : 180 - ra
}

export function hourAngle(frame, hours) {
  return 90 + frame.turn * hours * SIDEREAL_HOUR
}

export function hourName(hours) {
  if (hours === 0) return 'Midnight'
  if (hours < 0) return `${12 + hours}${hours === -7 ? ' pm' : ''}`

  return `${hours}${hours === 7 ? ' am' : ''}`
}



// CHECK

export function meridianRa(frame, tickRa, hours) {
  const tick = dateAngle(frame, tickRa)
  const turned = hourAngle(frame, hours) - tick
  const diskAngle = -90 - turned
  const fra = (-diskAngle + 720) % 360

  return frame.south ? (360 - fra) % 360 : fra
}
