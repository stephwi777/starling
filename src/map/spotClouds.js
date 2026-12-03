import { weatherUrl, nightWeather } from '../sky/weather.js'
import { buildNight } from '../sky/night.js'
import { bestWindow, shortVerdict } from '../sky/best.js'



// SETTINGS

const UNAVAILABLE = 'Clouds unavailable right now.'



// CLOUDS

export async function spotClouds(spot, now, { signal, fetcher = fetch } = {}) {
  try {
    const response = await fetcher(weatherUrl({ latitude: spot.latitude, longitude: spot.longitude, timeZone: 'auto' }), { signal })

    if (!response.ok) return UNAVAILABLE

    const raw = await response.json()
    const night = buildNight({ ...spot, timeZone: raw.timezone }, 0, now)
    const clouds = nightWeather(raw, night)?.clouds ?? null

    return shortVerdict({ night, clouds, best: bestWindow(night, clouds), timeZone: raw.timezone })
  } catch (error) {
    if (error?.name === 'AbortError') throw error

    return UNAVAILABLE
  }
}
