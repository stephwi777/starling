import * as Astronomy from 'astronomy-engine'
import { localParts, observerFor } from './night.js'



// SETTINGS

const HOUR = 60 * 60 * 1000



// DAYS

function localMidnight(year, month, day, timeZone) {
  const guess = Date.UTC(year, month - 1, day)
  const shown = localParts(new Date(guess), timeZone)
  const offset = Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute) - guess

  return new Date(guess - offset)
}

export function dayStarts(place, now, count = 3) {
  const starts = []
  let { year, month, day } = localParts(now, place.timeZone)

  for (let i = 0; i < count; i++) {
    const start = localMidnight(year, month, day, place.timeZone)

    starts.push(start)
    ;({ year, month, day } = localParts(new Date(start.getTime() + 36 * HOUR), place.timeZone))
  }

  return starts
}



// SUN

function position(body, date, observer) {
  const sky = Astronomy.Equator(body, date, observer, true, true)

  return Astronomy.Horizon(date, observer, sky.ra, sky.dec, 'normal')
}

export function sunEvents(place, dayStart) {
  const observer = observerFor(place)
  const noon = Astronomy.SearchHourAngle('Sun', observer, 0, dayStart, 1).time.date
  const find = (direction, from, reach) => {
    const found = Astronomy.SearchRiseSet('Sun', observer, direction, from, 1)

    if (!found || found.date.getTime() - from.getTime() > reach) return null

    return { time: found.date, az: position('Sun', found.date, observer).azimuth }
  }

  return { sunrise: find(+1, dayStart, 25 * HOUR), sunset: find(-1, noon, 24 * HOUR) }
}



// SKY

export function skyAt(place, date) {
  const observer = observerFor(place)
  const sun = position('Sun', date, observer)
  const moon = position('Moon', date, observer)

  return {
    sunAlt: sun.altitude,
    sunAz: sun.azimuth,
    moonAlt: moon.altitude,
    moonAz: moon.azimuth,
    moonLit: Astronomy.Illumination('Moon', date).phase_fraction,
  }
}

export function opposite(az) {
  return (az + 180) % 360
}
