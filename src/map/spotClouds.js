import { weatherUrl, nightWeather } from '../sky/weather.js'
import { buildNight } from '../sky/night.js'
import { bestWindow, shortVerdict } from '../sky/best.js'



// SETTINGS

const UNAVAILABLE = 'Clouds unavailable right now.'



// CLOUDS

export async function placeWeather(place, now, { signal, fetcher = fetch } = {}) {
  try {
    const response = await fetcher(weatherUrl({ latitude: place.latitude, longitude: place.longitude, timeZone: 'auto' }), { signal })

    if (!response.ok) return { clouds: UNAVAILABLE, timeZone: null }

    const raw = await response.json()
    const night = buildNight({ ...place, timeZone: raw.timezone }, 0, now)
    const clouds = nightWeather(raw, night)?.clouds ?? null

    return { clouds: shortVerdict({ night, clouds, best: bestWindow(night, clouds), timeZone: raw.timezone }), timeZone: raw.timezone ?? null }
  } catch (error) {
    if (error?.name === 'AbortError') throw error

    return { clouds: UNAVAILABLE, timeZone: null }
  }
}

export async function spotClouds(spot, now, options) {
  return (await placeWeather(spot, now, options)).clouds
}
