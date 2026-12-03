// SETTINGS

const INNER = ['Mercury', 'Venus', 'Earth', 'Mars']
const MARS_AU = 1.524
const KNOT = 32
const OPEN = 70



// KNOT

function marsRing(scale, power) {
  return scale * MARS_AU ** power
}

export function crowd(places, scale, power) {
  if (marsRing(scale, power) >= KNOT) return { kept: places, knot: [] }

  return {
    kept: places.filter(place => !INNER.includes(place.name)),
    knot: places.filter(place => INNER.includes(place.name)),
  }
}

export function openZoom(scale, power) {
  return OPEN / marsRing(scale, power)
}
