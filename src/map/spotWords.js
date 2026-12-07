import { wideCompass } from '../sky/words.js'
import { skyFacts } from './darkScale.js'
import { inUnits } from '../place/units.js'



// SETTINGS

const EARTH_KM = 6371



// WORDS

function radians(degrees) {
  return (degrees * Math.PI) / 180
}

export function coordinates(lat, lon) {
  return `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`
}

export function awayFrom(home, point) {
  const [a, b] = [radians(home.latitude), radians(point.latitude)]
  const across = radians(point.longitude - home.longitude)
  const arc = 2 * Math.asin(Math.sqrt(Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(across / 2) ** 2))
  const { value, unit } = inUnits(arc * EARTH_KM, home.country)
  const bearing = (Math.atan2(Math.sin(across) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(across)) * 180) / Math.PI

  return { distance: Math.round(value), unit, direction: wideCompass((bearing + 360) % 360) }
}

export function fromHome(home, spot) {
  const { distance, unit, direction } = awayFrom(home, spot)

  return distance < 1 ? 'At home' : `${distance} ${unit} ${direction} of home`
}



// ANNOUNCING

export function spotAnnouncement({ spot, step, home }) {
  const where = `Showing this spot: ${home ? fromHome(home, spot) : coordinates(spot.latitude, spot.longitude)}.`
  const facts = step ? skyFacts(step) : null

  if (step === undefined) return where
  if (!facts) return `${where} Couldn’t get light pollution right now.`

  return `${where} Light pollution: ${facts.word}, ${step} of 9.`
}
