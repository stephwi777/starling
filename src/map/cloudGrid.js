// SETTINGS

const SIDE = 8
const LAT_STEP = 0.8
const REACH = 2.8
const MAX_LATITUDE = 89
const HOUR = 3600000
const CACHE_KEY = 'starling-cloud-grid'
const API = 'https://api.open-meteo.com/v1/forecast'



// POINTS

const wrap = lon => ((((lon + 180) % 360) + 360) % 360) - 180
const turn = degrees => ((degrees % 360) + 360) % 360

export function gridPoints(home) {
  const points = []
  const span = Math.min(REACH / Math.cos((home.latitude * Math.PI) / 180), 180)

  for (let row = 0; row < SIDE; row += 1) {
    const latitude = Math.min(Math.max(home.latitude - REACH + row * LAT_STEP, -MAX_LATITUDE), MAX_LATITUDE)

    for (let column = 0; column < SIDE; column += 1) {
      points.push({ latitude, longitude: wrap(home.longitude - span + (column * 2 * span) / (SIDE - 1)) })
    }
  }

  return points
}

export function gridUrl(points) {
  const latitudes = points.map(point => point.latitude.toFixed(2)).join(',')
  const longitudes = points.map(point => point.longitude.toFixed(2)).join(',')

  return `${API}?latitude=${latitudes}&longitude=${longitudes}&hourly=cloud_cover&forecast_days=2&timeformat=unixtime&timezone=GMT`
}



// READING

export function readGrid(raw, points) {
  return {
    times: raw[0].hourly.time.map(time => time * 1000),
    points: points.map((point, i) => ({ ...point, clouds: raw[i].hourly.cloud_cover })),
  }
}



// LOADING

function remember(storage, key, grid) {
  try {
    storage.setItem(CACHE_KEY, JSON.stringify({ key, grid }))
  } catch {
    return
  }
}

function recall(storage, key) {
  try {
    const saved = JSON.parse(storage.getItem(CACHE_KEY))

    return saved?.key === key ? saved.grid : null
  } catch {
    return null
  }
}

export async function loadGrid(home, now, { signal, fetcher = fetch, storage = sessionStorage } = {}) {
  const hour = Math.floor(+now / HOUR) * HOUR
  const key = `${home.latitude.toFixed(2)},${home.longitude.toFixed(2)}|${new Date(hour).toISOString()}`
  const cached = recall(storage, key)

  if (cached) return cached

  try {
    const points = gridPoints(home)
    const response = await fetcher(gridUrl(points), { signal })

    if (!response.ok) return null

    const grid = readGrid(await response.json(), points)

    remember(storage, key, grid)

    return grid
  } catch (error) {
    if (error.name === 'AbortError') throw error

    return null
  }
}



// PLACING

const between = (from, to, step) => from + (to - from) * step

function blend(grid, hour, row, column, across, up) {
  const at = (r, c) => grid.points[r * SIDE + c].clouds[hour]
  const corners = [at(row, column), at(row, column + 1), at(row + 1, column), at(row + 1, column + 1)]

  if (corners.some(value => value === null || value === undefined)) return null

  return between(between(corners[0], corners[1], across), between(corners[2], corners[3], across), up)
}

function nearestHour(times, target) {
  let best = -1

  times.forEach((time, i) => {
    if (Math.abs(time - target) <= HOUR / 2 && (best < 0 || Math.abs(time - target) < Math.abs(times[best] - target))) best = i
  })

  return best
}

export function placeClouds(grid, place, night) {
  const rows = Array.from({ length: SIDE }, (_, row) => grid.points[row * SIDE].latitude)
  const west = grid.points[0].longitude
  const step = turn(grid.points[1].longitude - west)
  const x = turn(place.longitude - west) / step
  const row = rows.findIndex((latitude, i) => i < SIDE - 1 && place.latitude >= latitude && place.latitude <= rows[i + 1])
  const outside = row < 0 || !(step > 0) || x > SIDE - 1
  const column = Math.min(Math.floor(x), SIDE - 2)
  const up = outside ? 0 : (place.latitude - rows[row]) / (rows[row + 1] - rows[row] || 1)

  return Array.from({ length: night.hours }, (_, h) => {
    const hour = nearestHour(grid.times, night.start.getTime() + h * HOUR)

    if (outside || hour < 0) return null

    return blend(grid, hour, row, column, x - column, up)
  })
}
