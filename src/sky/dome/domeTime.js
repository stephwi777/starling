import * as Astronomy from 'astronomy-engine'
import { buildNight, nightStart, observerFor } from '../night.js'
import { dayName } from '../words.js'



// SETTINGS

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const PADDING = 30 * MINUTE
const DAYLIGHT = -0.8



// SUN

function sunAltitude(date, observer) {
  const equator = Astronomy.Equator('Sun', date, observer, true, true)

  return Astronomy.Horizon(date, observer, equator.ra, equator.dec, 'normal').altitude
}

function darkestPoint(night) {
  let darkest = 0

  night.sun.forEach((altitude, index) => {
    if (altitude < night.sun[darkest]) darkest = index
  })

  return night.times[darkest]
}



// OPENING

export function openingTime(place, now) {
  const observer = observerFor(place)

  if (sunAltitude(now, observer) < DAYLIGHT) return { time: now, daytime: false }

  const dusk = night => night.astroDusk ?? night.nauticalDusk ?? darkestPoint(night)
  const first = dusk(buildNight(place, 0, now))

  if (first >= now) return { time: first, daytime: true }

  return { time: dusk(buildNight(place, 1, now)), daytime: true }
}



// RANGE

export function rulerRange(night) {
  if (!night.sunset || !night.sunrise) return { start: night.start, end: night.end }

  return {
    start: new Date(night.sunset.getTime() - PADDING),
    end: new Date(night.sunrise.getTime() + PADDING),
  }
}



// MARKS

function moonEvent(direction, observer, start, end) {
  const found = Astronomy.SearchRiseSet('Moon', observer, direction, start, 1)

  return found && found.date >= start && found.date <= end ? found.date : null
}

export function rulerMarks(night, observer) {
  const { start, end } = rulerRange(night)

  const marks = [
    { key: 'sunset', label: 'Sunset', time: night.sunset },
    { key: 'dark', label: 'Dark', time: night.astroDusk },
    { key: 'moonrise', label: 'Moonrise', time: moonEvent(1, observer, start, end) },
    { key: 'moonset', label: 'Moonset', time: moonEvent(-1, observer, start, end) },
    { key: 'dawn', label: 'Dawn', time: night.astroDawn },
    { key: 'sunrise', label: 'Sunrise', time: night.sunrise },
  ]

  return marks.filter(mark => mark.time).sort((a, b) => a.time - b.time)
}



// TIME LINE

export function timeLine(time, now, night, timeZone, place) {
  if (Math.abs(time - now) < MINUTE) return null

  const { start, end } = rulerRange(night)
  const inNight = date => date >= start && date <= end
  const tonight = Math.abs(night.noon - nightStart(place, now)) <= HOUR

  if (tonight && inNight(time)) return 'Tonight'

  return dayName(time, timeZone)
}



// MIDNIGHT SUN

export function sunNeverSets(night) {
  return Math.min(...night.sun) > -0.8
}




// DAYTIME WORDS

export function daytimeWords(sunUp, shownClock) {
  return sunUp ? 'The Sun doesn’t set here tonight, so the dome shows the darkest part of the night.' : `It’s daytime, so the dome shows tonight at ${shownClock}.`
}
