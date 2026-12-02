import { strongest, valueAt } from '../../sky/auroraGrid.js'
import { nearestArea } from '../../sky/auroraPlaces.js'
import { strengthWord } from '../../sky/auroraWords.js'



// SETTINGS

export const TILT = 56
export const START = 'Tap or click anywhere on the globe to read the aurora’s strength there.'



// VIEW

export function homeRotation(place) {
  const hemisphere = place.latitude >= 0 ? 1 : -1
  return [-place.longitude, -hemisphere * TILT]
}



// WORDS

export function spotWords(grid, [lon, lat], { advanced, estimate }) {
  const value = valueAt(grid, lon, lat)
  const where = nearestArea(lon, lat)
  return `${where[0].toUpperCase()}${where.slice(1)}: ${strengthWord(value)}${advanced ? ` (${Math.round(value)} out of 100)` : ''}${estimate ? ', estimated' : ''}.`
}

export function globeLabel({ grid, lines, place, hemisphere, estimate }) {
  const top = strongest(grid, hemisphere)
  const gap = Math.round((lines.eyesAt(place.longitude) - Math.abs(place.latitude)) * 111 / 50) * 50
  const start = `${estimate ? 'Estimated aurora' : 'The aurora'}: strongest ${nearestArea(top.lon, top.lat)} (${strengthWord(top.value).toLowerCase()}).`
  const distance = gap > 0 ? `The line where eyes might see it is about ${gap.toLocaleString('en-US')} km from ${place.name}.` : `${place.name} is inside the line where eyes might see it.`
  return `${start} ${distance}`
}

export function readout(grid, point, options) {
  return point ? spotWords(grid, point, options) : START
}

export function globeHeading(block) {
  if (block.isNow) return 'Where the aurora is right now'
  return `Where the aurora is ${block.night === 'Tonight' ? 'tonight' : block.night} at ${block.time}`
}
