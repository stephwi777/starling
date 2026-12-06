import { CLOUDY, REACH_MILES, milesBetween } from './cloudMath.js'
import { ringBounds } from './cloudStyle.js'



// SCENE

export function cloudScene({ on, frames, wanted, shown, preload, home, reach, light }) {
  if (!on || frames.length === 0) return null

  return {
    frames,
    loading: preload ? frames.map((_, i) => i) : [wanted],
    shown: shown ?? wanted,
    near: reach === 'near' && home ? home : null,
    light,
  }
}



// MARKERS

export function cloudLookup({ frame, home, reach, at }) {
  return place => {
    if (reach === 'near' && home && milesBetween(home, place) > REACH_MILES) return null

    const cloudiness = at(frame, place.longitude, place.latitude)

    return cloudiness === null ? null : cloudiness >= CLOUDY
  }
}



// VIEW

export function ringInView([[west, south], [east, north]], home) {
  const shift = 360 * Math.round((west + east) / 2 / 360 - home.longitude / 360)
  const [[ringWest, ringSouth], [ringEast, ringNorth]] = ringBounds(home)

  return west <= ringWest + shift && east >= ringEast + shift && south <= ringSouth && north >= ringNorth
}
