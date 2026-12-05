import { buildNight } from '../sky/night.js'
import { trackObject } from '../sky/tracks.js'
import { MOON } from '../sky/catalog/planets.js'
import { moonTiming } from '../sky/moon.js'
import { darknessWords } from '../sky/darkness.js'



// TONIGHT

export function placeTonight(place, now) {
  const night = buildNight(place, 0, now)
  const moon = trackObject(MOON, night, night.observer)

  return { moon: moonTiming(moon, night, place.timeZone), dark: darknessWords(night, place.timeZone).value }
}
