import * as Astronomy from 'astronomy-engine'
import { nightStart } from '../night.js'
import { dayName } from '../words.js'



// SETTINGS

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const PADDING = 30 * MINUTE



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
