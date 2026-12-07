import { least, max, range } from 'd3-array'
import { geoDistance } from 'd3-geo'
import { valueAt } from './auroraGrid.js'
import { sunAltitude } from './auroraTimes.js'



// PLACES

export const TOWNS = [
  { name: 'Fairbanks', country: 'Alaska', lon: -147.7, lat: 64.8 },
  { name: 'Yellowknife', country: 'Canada', lon: -114.4, lat: 62.5 },
  { name: 'Churchill', country: 'Canada', lon: -94.2, lat: 58.8 },
  { name: 'Reykjavík', country: 'Iceland', lon: -21.9, lat: 64.1 },
  { name: 'Tromsø', country: 'Norway', lon: 18.9, lat: 69.6 },
  { name: 'Abisko', country: 'Sweden', lon: 18.8, lat: 68.3 },
  { name: 'Rovaniemi', country: 'Finland', lon: 25.7, lat: 66.5 },
  { name: 'Hobart', country: 'Tasmania', lon: 147.3, lat: -42.9 },
  { name: 'Queenstown', country: 'New Zealand', lon: 168.7, lat: -45.0 },
  { name: 'Ushuaia', country: 'Argentina', lon: -68.3, lat: -54.8 },
]

export const AREAS = [
  ...TOWNS,
  { name: 'Hudson Bay', lon: -85, lat: 60 },
  { name: 'Greenland', lon: -40, lat: 72 },
  { name: 'Svalbard', lon: 16, lat: 78 },
  { name: 'northern Russia', lon: 60, lat: 68 },
  { name: 'Siberia', lon: 110, lat: 68 },
  { name: 'the Bering Sea', lon: -175, lat: 60 },
  { name: 'northern Canada', lon: -105, lat: 67 },
  { name: 'Scotland', lon: -4, lat: 57 },
  { name: 'the Great Lakes', lon: -84, lat: 45 },
  { name: 'Antarctica', lon: 0, lat: -78 },
  { name: 'the Southern Ocean', lon: 100, lat: -62 },
  { name: 'Patagonia', lon: -70, lat: -48 },
]



// NAMES

function coordinates(lon, lat) {
  return `${Math.abs(Math.round(lat))}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(Math.round(lon))}°${lon >= 0 ? 'E' : 'W'}`
}

export function nearestArea(lon, lat) {
  const found = least(AREAS, area => geoDistance([area.lon, area.lat], [lon, lat]))
  const km = geoDistance([found.lon, found.lat], [lon, lat]) * 6371
  return km < 700 ? `near ${found.name}` : `over ${coordinates(lon, lat)}`
}



// CLOUDS

export function cloudAt(series, date) {
  const hourly = series?.hourly

  if (!Array.isArray(hourly?.time) || !Array.isArray(hourly.cloud_cover) || !hourly.time.length) return null
  const times = hourly.time.map(time => new Date(`${time}:00Z`).getTime())
  const best = times.reduce((found, time, i) => (Math.abs(time - date) < Math.abs(times[found] - date) ? i : found), 0)
  return Number.isFinite(hourly.cloud_cover[best]) ? hourly.cloud_cover[best] : null
}



// BEST BETS

export function bestBets(grid, date, hemisphere, weather) {
  return TOWNS
    .map((town, i) => ({ town, series: weather?.[i + 1] ?? null }))
    .filter(({ town }) => Math.sign(town.lat) === hemisphere && sunAltitude(date, town.lat, town.lon) < -12)
    .map(({ town, series }) => {
      const strength = max(range(-2, 3).flatMap(dy => range(-4, 5).map(dx => valueAt(grid, town.lon + dx, town.lat + dy))))
      const sky = cloudAt(series, date)
      return { ...town, strength, sky, score: strength * (1 - (sky ?? 50) / 100) }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
}
