import { weatherUrl, nightWeather } from '../sky/weather.js'
import { buildNight } from '../sky/night.js'
import { bestWindow, shortVerdict } from '../sky/best.js'



// SETTINGS

const UNAVAILABLE = 'Couldn’t get clouds right now.'



// CLOUDS

export async function placeNight(place, now, { signal, fetcher = fetch } = {}) {
  try {
    const response = await fetcher(weatherUrl({ latitude: place.latitude, longitude: place.longitude, timeZone: 'auto' }), { signal })

    if (!response.ok) return null

    const raw = await response.json()
    const night = buildNight({ ...place, timeZone: raw.timezone }, 0, now)

    return { night, clouds: nightWeather(raw, night)?.clouds ?? null, timeZone: raw.timezone }
  } catch (error) {
    if (error?.name === 'AbortError') throw error

    return null
  }
}

export async function placeWeather(place, now, options) {
  const found = await placeNight(place, now, options)

  if (!found) return { clouds: UNAVAILABLE, timeZone: null }

  const { night, clouds, timeZone } = found

  return { clouds: shortVerdict({ night, clouds, best: bestWindow(night, clouds, now), timeZone, now }), timeZone: timeZone ?? null }
}

export async function spotClouds(spot, now, options) {
  return (await placeWeather(spot, now, options)).clouds
}
