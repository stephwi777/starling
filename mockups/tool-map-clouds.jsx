import { createRoot } from 'react-dom/client'
import { createPortal } from 'react-dom'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { MemoryRouter } from 'react-router'
import * as maplibre from 'maplibre-gl'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import { PlaceProvider } from '../src/place/PlaceContext.jsx'
import { SettingsProvider } from '../src/settings/SettingsContext.jsx'
import { loadPlace } from '../src/place/placeStorage.js'
import { cellsNear, makeCellLoader } from '../src/map/osmCells.js'
import { isObservatory } from '../src/map/placeWords.js'
import certified from '../src/map/places/certified.json'
import App from '../src/App.jsx'



// SETTINGS

if (window.cloudsMockup) location.reload()
window.cloudsMockup = true

const HOME = loadPlace()
const REACH_MILES = 150
const HOUR = 3600000
const STEP = 15 * 60000
const R = 6378137
const GRID = { lat: 2.8, lon: 3.5, latStep: 0.8, lonStep: 1 }
const NORTH = HOME.latitude + GRID.lat
const SOUTH = HOME.latitude - GRID.lat
const WEST = HOME.longitude - GRID.lon
const EAST = HOME.longitude + GRID.lon
const SATELLITE = 'https://nowcoast.noaa.gov/geoserver/satellite/wms'
const TIMES = layer => `https://nowcoast.noaa.gov/geoserver/satellite/${layer}/wms?service=WMS&request=GetCapabilities&version=1.3.0`
const SHARP = 'goes_longwave_imagery'
const WORLD = 'global_longwave_imagery_mosaic'
const SHARP_AREA = { west: -179.5, east: -50.75, south: 10.91, north: 50.4 }
const HANDOVER = 2
const WORLD_EDGE = 72.7
const BLOCK_PIXELS = 1024
const BLOCK_MARGIN = 0.125
const EARTH = 2 * Math.PI * R
const POLE_FADE = 5
const RING_FADE = 15
const TILE = 256
const SNOW = [185, 173, 228]
const DESTINATIONS = new Set(['national-park', 'state-park', 'provincial-park', 'forest'])

const CHOICES = [
  { key: 'sky', label: 'Which night', options: [['sample', 'Sample night (made up)'], ['real', 'Tonight (real)']] },
]



// STORE

const state = { sky: 'sample', grids: {}, clouds: true, reach: 'near', hidden: false, index: 0, playing: false, frames: [], grid: null, night: null, places: [], status: 'Loading clouds…' }
const listeners = new Set()

function set(changes) {
  Object.assign(state, changes)
  version++
  listeners.forEach(listener => listener())
}

let version = 0

function useStore() {
  useSyncExternalStore(listener => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => version)

  return state
}



// CATCHING THE MAP

let theMap = null
const setStyle = maplibre.Map.prototype.setStyle

maplibre.Map.prototype.setStyle = function (...args) {
  if (!theMap) {
    theMap = this
    queueMicrotask(() => mapFound(this))
  }

  return setStyle.apply(this, args)
}



// MAP MATH

const rad = d => (d * Math.PI) / 180
const deg = r => (r * 180) / Math.PI
const mercX = lon => R * rad(lon)
const mercY = lat => R * Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2))
const lonOf = x => deg(x / R)
const latOf = y => deg(2 * Math.atan(Math.exp(y / R)) - Math.PI / 2)
const inside = (lat, lon, area) => lon >= area.west && lon <= area.east && lat >= area.south && lat <= area.north

function tileBox(z, x, y) {
  const size = (2 * Math.PI * R) / 2 ** z
  const west = -Math.PI * R + x * size
  const north = Math.PI * R - y * size

  return [west, north - size, west + size, north]
}

function miles(a, b) {
  const dLat = rad(b.latitude - a.latitude)
  const dLon = rad(b.longitude - a.longitude)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2

  return 3958.8 * 2 * Math.asin(Math.sqrt(h))
}

function compass(a, b) {
  const y = Math.sin(rad(b.longitude - a.longitude)) * Math.cos(rad(b.latitude))
  const x = Math.cos(rad(a.latitude)) * Math.sin(rad(b.latitude)) - Math.sin(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.cos(rad(b.longitude - a.longitude))

  return ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(((deg(Math.atan2(y, x)) + 360) % 360) / 45) % 8]
}

function ring() {
  const d = REACH_MILES / 3958.8
  const lat1 = rad(HOME.latitude)

  return Array.from({ length: 73 }, (_, i) => {
    const b = rad(i * 5)
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(b))
    const lon2 = rad(HOME.longitude) + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2))

    return [deg(lon2), deg(lat2)]
  })
}



// SUN

function sunAltitude(ms, lat, lon) {
  const d = ms / 86400000 - 10957.5
  const g = rad(357.529 + 0.98560028 * d)
  const ecliptic = rad(280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g))
  const tilt = rad(23.439 - 0.00000036 * d)
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(ecliptic), Math.cos(ecliptic))
  const dec = Math.asin(Math.sin(tilt) * Math.sin(ecliptic))
  const hourAngle = rad(((18.697374558 + 24.06570982441908 * d) % 24) * 15 + lon) - ra

  return deg(Math.asin(Math.sin(rad(lat)) * Math.sin(dec) + Math.cos(rad(lat)) * Math.cos(dec) * Math.cos(hourAngle)))
}

function crossing(from, to, level, falling) {
  let before = sunAltitude(from, HOME.latitude, HOME.longitude)

  for (let t = from + 120000; t <= to; t += 120000) {
    const now = sunAltitude(t, HOME.latitude, HOME.longitude)

    if (falling ? before >= level && now < level : before < level && now >= level) return t
    before = now
  }

  return null
}

function tonight(now) {
  let start = now - 16 * HOUR

  for (let tries = 0; tries < 4; tries++) {
    const sunset = crossing(start, start + 30 * HOUR, -0.833, true)
    const sunrise = crossing(sunset, sunset + 20 * HOUR, -0.833, false)

    if (sunrise > now) return { sunset, sunrise }
    start = sunrise
  }

  return null
}

const isDark = (ms, place) => sunAltitude(ms + HOUR / 2, place.latitude, place.longitude) < -18



// WORDS

function clock(ms, minutes = true) {
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: minutes ? '2-digit' : undefined, timeZone: HOME.timeZone }).format(ms).replace(' AM', 'am').replace(' PM', 'pm').replace(':00', '')
}

function cloudWord(cover) {
  if (cover < 20) return 'Clear'
  if (cover < 40) return 'Mostly clear'
  if (cover < 70) return 'Partly cloudy'
  if (cover < 90) return 'Mostly cloudy'

  return 'Cloudy'
}



// DATA

async function listTimes(layer) {
  const xml = new DOMParser().parseFromString(await (await fetch(TIMES(layer))).text(), 'text/xml')
  const dimension = [...xml.getElementsByTagName('Dimension')].find(node => node.getAttribute('name') === 'time')

  return dimension.textContent.trim().split(',').map(text => Date.parse(text)).sort((a, b) => a - b)
}

async function photoTimes() {
  const [sharp, world] = await Promise.all([listTimes(SHARP), listTimes(WORLD)])
  const nearest = target => sharp.reduce((best, t) => (Math.abs(t - target) < Math.abs(best - target) ? t : best))
  const worldAt = time => {
    const before = world.findLast(t => t <= time) ?? world[0]
    const after = world.find(t => t > time)

    return { world: before, worldNext: after ?? null, blend: after ? (time - before) / (after - before) : 0 }
  }

  if (!inside(HOME.latitude, HOME.longitude, SHARP_AREA)) {
    return world.filter(time => time >= world.at(-1) - 3 * HOUR).map(time => ({ time, world: time, worldNext: null, blend: 0, sharp: false }))
  }

  return Array.from({ length: 13 }, (_, i) => nearest(sharp.at(-1) - (12 - i) * STEP)).map(time => ({ time, ...worldAt(time), sharp: true }))
}

function gridPoints() {
  const points = []

  for (let lat = SOUTH; lat <= NORTH + 0.001; lat += GRID.latStep) {
    for (let lon = WEST; lon <= EAST + 0.001; lon += GRID.lonStep) points.push([lat, lon])
  }

  return points
}

const POINTS = gridPoints()
const ROWS = Math.round((NORTH - SOUTH) / GRID.latStep) + 1
const COLUMNS = Math.round((EAST - WEST) / GRID.lonStep) + 1

async function loadGrid() {
  const key = `starling.mockup.clouds.${HOME.latitude},${HOME.longitude}.${Math.floor(Date.now() / HOUR)}`
  const saved = sessionStorage.getItem(key)

  if (saved) return JSON.parse(saved)

  const query = `latitude=${POINTS.map(p => p[0].toFixed(2)).join(',')}&longitude=${POINTS.map(p => p[1].toFixed(2)).join(',')}&hourly=cloud_cover&forecast_hours=36&timeformat=unixtime&timezone=GMT`
  const answer = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`)

  if (!answer.ok) throw new Error('forecast')

  const points = await answer.json()
  const grid = { times: points[0].hourly.time.map(t => t * 1000), cover: points.map(point => point.hourly.cloud_cover) }

  sessionStorage.setItem(key, JSON.stringify(grid))

  return grid
}

function coverAt(grid, hour, lat, lon) {
  const fy = Math.min(Math.max((lat - SOUTH) / GRID.latStep, 0), ROWS - 1.001)
  const fx = Math.min(Math.max((lon - WEST) / GRID.lonStep, 0), COLUMNS - 1.001)
  const r = Math.floor(fy)
  const c = Math.floor(fx)
  const at = (row, column) => grid.cover[row * COLUMNS + column][hour] ?? 0
  const top = at(r, c) + (at(r, c + 1) - at(r, c)) * (fx - c)
  const bottom = at(r + 1, c) + (at(r + 1, c + 1) - at(r + 1, c)) * (fx - c)

  return top + (bottom - top) * (fy - r)
}

async function nearbyPlaces() {
  const loader = makeCellLoader({ base: `${import.meta.env.BASE_URL}places/osm/` })
  const osm = await loader.load(cellsNear(HOME, REACH_MILES * 1.61))

  return [...certified, ...osm]
    .filter(place => !isObservatory(place) && place.step && place.step <= 4)
    .map(place => ({ ...place, miles: miles(HOME, place), certified: place.source !== 'osm' }))
    .filter(place => place.miles <= REACH_MILES)
}



// CLOUD TILES

const tiles = new Map()
const readyTiles = new Map()

function photoUrl(layer, time, box) {
  const query = new URLSearchParams({ service: 'WMS', version: '1.3.0', request: 'GetMap', layers: layer, styles: '', crs: 'EPSG:3857', bbox: box.join(','), width: TILE, height: TILE, format: 'image/png', transparent: 'true', time: new Date(time).toISOString() })

  return `${SATELLITE}?${query}`
}

const troubles = []

async function photoPixels(url) {
  const answer = await fetch(url)

  if (!answer.ok) {
    troubles.push(answer.status)
    return null
  }

  const context = new OffscreenCanvas(TILE, TILE).getContext('2d', { willReadFrequently: true })

  context.drawImage(await createImageBitmap(await answer.blob()), 0, 0)

  return context.getImageData(0, 0, TILE, TILE).data
}

function ease(t) {
  const clamped = Math.min(Math.max(t, 0), 1)

  return clamped * clamped * (3 - 2 * clamped)
}

const cloudiness = gray => ease((gray / 255 - 0.45) / 0.4)
const valueAt = (photo, i) => (photo && photo[i * 4 + 3] > 0 ? cloudiness(photo[i * 4]) : null)

function sharpWeight(lat, lon) {
  const inward = Math.min(lat - SHARP_AREA.south, SHARP_AREA.north - lat, lon - SHARP_AREA.west, SHARP_AREA.east - lon)

  return ease(inward / HANDOVER)
}

const blocks = new Map()
const NO_DATA = 255

function blockLevel(z) {
  return z <= 4 ? 2 : 4
}

function blockBox(bz, bx, by) {
  const [west, south, east, north] = tileBox(bz, bx, by)
  const margin = (east - west) * BLOCK_MARGIN

  return { core: [west, south, east, north], outer: [west - margin, Math.max(south - margin, -EARTH / 2), east + margin, Math.min(north + margin, EARTH / 2)], margin }
}

function worldBlock(time, bz, bx, by) {
  const key = `${time}|${bz}|${bx}|${by}`

  if (!blocks.has(key)) {
    const place = blockBox(bz, bx, by)
    const [west, south, east, north] = place.outer
    const width = Math.round(BLOCK_PIXELS * (1 + 2 * BLOCK_MARGIN))
    const height = Math.round((width * (north - south)) / (east - west))
    const query = new URLSearchParams({ service: 'WMS', version: '1.3.0', request: 'GetMap', layers: WORLD, styles: '', crs: 'EPSG:3857', bbox: place.outer.join(','), width, height, format: 'image/png', transparent: 'true', time: new Date(time).toISOString() })

    blocks.set(key, (async () => {
      const answer = await fetch(`${SATELLITE}?${query}`)

      if (!answer.ok) {
        troubles.push(answer.status)
        return null
      }

      const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })

      context.drawImage(await createImageBitmap(await answer.blob()), 0, 0)

      const pixels = context.getImageData(0, 0, width, height).data
      const clouds = new Uint8Array(width * height)

      for (let i = 0; i < width * height; i++) clouds[i] = pixels[i * 4 + 3] > 0 ? Math.round(cloudiness(pixels[i * 4]) * 254) : NO_DATA

      return { ...place, width, height, clouds }
    })().catch(error => {
      blocks.delete(key)
      throw error
    }))
  }

  return blocks.get(key)
}

function blocksFor(time, z, box) {
  const bz = blockLevel(z)
  const n = 2 ** bz
  const size = EARTH / n
  const reach = size * BLOCK_MARGIN
  const column = mx => Math.floor((mx + EARTH / 2) / size)
  const row = my => Math.floor((EARTH / 2 - my) / size)
  const wanted = []

  for (let bx = Math.max(column(box[0] - reach), 0); bx <= Math.min(column(box[2] + reach), n - 1); bx++) {
    for (let by = Math.max(row(box[3] + reach), 0); by <= Math.min(row(box[1] - reach), n - 1); by++) wanted.push(worldBlock(time, bz, bx, by))
  }

  return Promise.all(wanted).then(list => list.filter(Boolean))
}

function sampleBlock(block, mx, my) {
  const [west, south, east, north] = block.outer
  const fx = ((mx - west) / (east - west)) * block.width - 0.5
  const fy = ((north - my) / (north - south)) * block.height - 0.5
  const x0 = Math.floor(fx)
  const y0 = Math.floor(fy)
  let sum = 0
  let weight = 0

  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const x = x0 + dx
    const y = y0 + dy

    if (x < 0 || y < 0 || x >= block.width || y >= block.height) continue

    const value = block.clouds[y * block.width + x]

    if (value === NO_DATA) continue

    const w = (1 - Math.abs(fx - x)) * (1 - Math.abs(fy - y))

    sum += (value / 254) * w
    weight += w
  }

  return weight > 0 ? sum / weight : null
}

function blockShare(block, mx, my) {
  const [west, south, east, north] = block.outer
  const ramp = 2 * block.margin

  return ease(Math.min(mx - west, east - mx) / ramp) * ease(Math.min(my - south, north - my) / ramp)
}

function worldAt(list, mx, my) {
  let sum = 0
  let weight = 0

  for (const block of list) {
    const share = blockShare(block, mx, my)

    if (share <= 0) continue

    const value = sampleBlock(block, mx, my)

    if (value === null) continue
    sum += value * share
    weight += share
  }

  return weight > 0 ? sum / weight : null
}

async function readTile(z, x, y, frame) {
  const box = tileBox(z, x, y)
  const [west, south, east, north] = [lonOf(box[0]), latOf(box[1]), lonOf(box[2]), latOf(box[3])]
  const touchesSharp = frame.sharp && east > SHARP_AREA.west && west < SHARP_AREA.east && north > SHARP_AREA.south && south < SHARP_AREA.north
  const allSharp = touchesSharp && Math.min(south - SHARP_AREA.south, SHARP_AREA.north - north, west - SHARP_AREA.west, SHARP_AREA.east - east) > HANDOVER
  const [sharp, world, worldNext] = await Promise.all([
    touchesSharp ? photoPixels(photoUrl(SHARP, frame.time, box)) : null,
    allSharp ? null : blocksFor(frame.world, z, box),
    allSharp || !frame.worldNext ? null : blocksFor(frame.worldNext, z, box),
  ])
  const clouds = new Float32Array(TILE * TILE)

  for (let py = 0; py < TILE; py++) {
    const lat = latOf(box[3] - ((py + 0.5) / TILE) * (box[3] - box[1]))

    const my = box[3] - ((py + 0.5) / TILE) * (box[3] - box[1])

    for (let px = 0; px < TILE; px++) {
      const i = py * TILE + px
      const mx = box[0] + ((px + 0.5) / TILE) * (box[2] - box[0])
      const now = world ? worldAt(world, mx, my) ?? 0 : 0
      const later = worldNext ? worldAt(worldNext, mx, my) ?? now : now
      const wide = (now + (later - now) * frame.blend) * ease((WORLD_EDGE - Math.abs(lat)) / POLE_FADE)
      const close = valueAt(sharp, i)

      if (close === null) clouds[i] = wide
      else if (allSharp) clouds[i] = close
      else {
        const weight = sharpWeight(lat, lonOf(mx))

        clouds[i] = close * weight + wide * (1 - weight)
      }
    }
  }

  readyTiles.set(`${frame.time}|${z}|${x}|${y}`, clouds)

  return clouds
}

function cloudTile(z, x, y, frame) {
  const key = `${frame.time}|${z}|${x}|${y}`

  if (!tiles.has(key)) tiles.set(key, readTile(z, x, y, frame).catch(error => {
    tiles.delete(key)
    throw error
  }))

  return tiles.get(key)
}

function tileReach(z, x, y) {
  const box = tileBox(z, x, y)
  const lat = Math.min(Math.max(HOME.latitude, latOf(box[1])), latOf(box[3]))
  const lon = Math.min(Math.max(HOME.longitude, lonOf(box[0])), lonOf(box[2]))

  return miles(HOME, { latitude: lat, longitude: lon }) <= REACH_MILES
}

async function paintTile(z, x, y, frame, near) {
  const canvas = new OffscreenCanvas(TILE, TILE)
  const context = canvas.getContext('2d')

  if (!near || tileReach(z, x, y)) {
    const clouds = await cloudTile(z, x, y, frame)
    const box = tileBox(z, x, y)
    const image = new ImageData(TILE, TILE)

    for (let py = 0; py < TILE; py++) {
      const latitude = latOf(box[3] - ((py + 0.5) / TILE) * (box[3] - box[1]))

      for (let px = 0; px < TILE; px++) {
        const i = py * TILE + px
        const edge = near ? ease((REACH_MILES - miles(HOME, { latitude, longitude: lonOf(box[0] + ((px + 0.5) / TILE) * (box[2] - box[0])) })) / RING_FADE) : 1

        image.data.set([SNOW[0], SNOW[1], SNOW[2], Math.round(clouds[i] * 0.9 * edge * 255)], i * 4)
      }
    }

    context.putImageData(image, 0, 0)
  }

  return { data: await (await canvas.convertToBlob()).arrayBuffer() }
}

maplibre.addProtocol('clouds', async params => {
  const [, z, x, y, index, near] = params.url.match(/^clouds:\/\/(\d+)\/(\d+)\/(\d+)\?frame=(\d+)&near=(\d)/)

  return paintTile(Number(z), Number(x), Number(y), state.frames[Number(index)], near === '1')
})

function clearAt(frame, lat, lon) {
  if (!frame) return null
  if (state.reach === 'near' && miles(HOME, { latitude: lat, longitude: lon }) > REACH_MILES) return null

  for (let z = 10; z >= 0; z--) {
    const n = 2 ** z
    const fx = ((mercX(lon) + Math.PI * R) / (2 * Math.PI * R)) * n
    const fy = ((Math.PI * R - mercY(lat)) / (2 * Math.PI * R)) * n
    const clouds = readyTiles.get(`${frame.time}|${z}|${Math.floor(fx)}|${Math.floor(fy)}`)

    if (clouds) return clouds[Math.floor((fy % 1) * TILE) * TILE + Math.floor((fx % 1) * TILE)] < 0.35
  }

  return null
}



// ANSWER

function clearRuns(place) {
  const hours = state.grid.times.map((time, hour) => ({ time, hour })).filter(({ time }) => time >= state.night.sunset - HOUR && time < state.night.sunrise && isDark(time, place))
  const runs = []
  let run = null

  hours.forEach(({ time, hour }, i) => {
    const clear = coverAt(state.grid, hour, place.latitude, place.longitude) < 40

    if (clear && !run) run = { from: time, to: time + HOUR, first: i === 0 }
    if (clear) run.to = time + HOUR
    if ((!clear || i === hours.length - 1) && run) {
      run.last = clear && i === hours.length - 1
      runs.push(run)
      run = null
    }
  })

  return { hours, runs }
}

function clearPlaces() {
  const rank = place => (place.certified ? 0 : DESTINATIONS.has(place.kind) ? 1 : 2)

  return state.places
    .map(place => ({ ...place, direction: compass(HOME, place), run: clearRuns(place).runs.find(run => run.to - run.from >= 2 * HOUR) }))
    .filter(place => place.run)
    .sort((a, b) => rank(a) - rank(b) || a.miles - b.miles)
}

function answer() {
  if (!state.grid) return { line: 'We couldn’t get the cloud forecast just now.' }

  const { hours, runs } = clearRuns(HOME)

  if (!hours.length) return { line: 'It doesn’t get fully dark tonight.' }

  const longest = runs.reduce((best, run) => (!best || run.to - run.from > best.to - best.from ? run : best), null)

  if (longest?.first && longest.last) return { line: 'Clear skies here all night!' }
  if (longest?.first) return { line: `Clear here until about ${clock(longest.to)}, then clouds move in.` }
  if (longest?.last) return { line: `Clouds should clear here around ${clock(longest.from)}.` }
  if (longest) return { line: `Clear here from about ${clock(longest.from)} to ${clock(longest.to)}.` }

  const best = clearPlaces()[0]

  if (!best) return { line: `Cloudy here and within ${REACH_MILES} miles all night. Maybe tomorrow?` }

  return { line: `Cloudy here all night. Clear and dark at ${best.name}, ${Math.round(best.miles)} miles ${best.direction}, from ${clock(best.run.from)}.`, note: best.certified ? '' : 'Check it’s open at night before you go.', place: best }
}

const directions = place => `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`



// SAMPLE NIGHT

function sampleGrid(grid, start) {
  const cover = POINTS.map(([lat, lon]) => grid.times.map(time => {
    const hours = (time - start) / HOUR
    const front = WEST + 1.2 + hours * 0.55 + (lat - HOME.latitude) * 0.5
    const band = Math.max(0, 1 - Math.max(0, Math.abs(lon - front) - 0.9) / 1.6)
    const patch = Math.max(0, 1 - Math.hypot(lat - (HOME.latitude + 1.6), lon - (HOME.longitude + 2.2 - hours * 0.2)) / 1.4)

    return Math.round(Math.min(100, 100 * band + 70 * patch))
  }))

  return { times: grid.times, cover }
}



// LOADING

async function load() {
  const now = Date.now()
  const night = tonight(now)

  try {
    const [frames, grid, places] = await Promise.all([photoTimes(), loadGrid().catch(() => null), nearbyPlaces()])
    const grids = { real: grid, sample: grid && sampleGrid(grid, frames.at(-1).time) }

    set({ frames, index: frames.length - 1, grids, grid: grids[state.sky], night, places, status: null })
  } catch {
    set({ status: 'The satellite pictures didn’t load. Try reloading.' })
  }
}



// MAP LAYERS

const LIGHT_LAYERS = ['night-lights', 'darkness-steps']

function aboveLights(map) {
  const ids = map.getStyle().layers.map(layer => layer.id)
  const others = ids.filter(id => !id.startsWith('mock-'))
  const mine = ids.filter(id => id.startsWith('mock-clouds-')).concat(ids.includes('mock-ring') ? ['mock-ring'] : [])
  const lights = others.findLastIndex(id => LIGHT_LAYERS.includes(id))
  const next = lights < 0 ? map.getStyle().layers.find(layer => layer.type === 'symbol')?.id : others[lights + 1]
  const at = ids.indexOf(next)

  if (ids.slice(at - mine.length, at).join() === mine.join()) return

  mine.forEach(id => map.moveLayer(id, next))
}

const tilesFor = index => [`clouds://{z}/{x}/{y}?frame=${index}&near=${state.reach === 'near' ? 1 : 0}`]

function addFrame(map, index) {
  const id = `mock-clouds-${index}`

  if (map.getSource(id)) return

  map.addSource(id, { type: 'raster', tiles: tilesFor(index), tileSize: TILE, maxzoom: 8, attribution: 'Clouds: NOAA nowCOAST' })
  map.addLayer({ id, type: 'raster', source: id, paint: { 'raster-opacity': 0, 'raster-opacity-transition': { duration: 0 }, 'raster-fade-duration': 0 } })
  aboveLights(map)
}

function mapFound(map) {
  window.cloudsMap = map
  window.cloudsDebug = { tiles, state, troubles }

  const add = () => {
    if (!map.getSource('mock-ring')) {
      map.addSource('mock-ring', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: ring() } } })
      map.addLayer({ id: 'mock-ring', type: 'line', source: 'mock-ring', paint: { 'line-color': '#b4b6dc', 'line-width': 1.6, 'line-dasharray': [3, 3], 'line-opacity': 0.8 } })
    }

    aboveLights(map)
    draw()
  }

  map.on('style.load', add)
  map.on('styledata', () => map.getLayer('mock-ring') && aboveLights(map))
  map.on('sourcedata', event => event.sourceId?.startsWith('mock-clouds-') && draw())
  map.on('idle', draw)
  if (map.isStyleLoaded()) add()
}

let shownReach = state.reach
let shownFrame = null

function draw() {
  const map = theMap
  const frame = state.frames[state.index]

  if (!map || !frame || !map.getLayer('mock-ring')) return

  const ids = map.getStyle().layers.map(layer => layer.id).filter(id => id.startsWith('mock-clouds-'))

  if (shownReach !== state.reach) {
    shownReach = state.reach
    ids.forEach(id => map.getSource(id).setTiles(tilesFor(Number(id.slice(12)))))
  }

  map.setLayoutProperty('mock-ring', 'visibility', state.clouds ? 'visible' : 'none')
  ids.forEach(id => map.setLayoutProperty(id, 'visibility', state.clouds ? 'visible' : 'none'))

  if (state.clouds) {
    addFrame(map, state.index)

    const wanted = `mock-clouds-${state.index}`

    if (map.isSourceLoaded(wanted) || shownFrame === null) shownFrame = wanted
    map.getStyle().layers.filter(layer => layer.id.startsWith('mock-clouds-')).forEach(layer => map.setPaintProperty(layer.id, 'raster-opacity', layer.id === shownFrame ? 1 : 0))
  }

  const box = map.getContainer().getBoundingClientRect()

  for (const element of map.getContainer().querySelectorAll('.place-icon')) {
    const spot = element.getBoundingClientRect()
    const { lat, lng } = map.unproject([spot.left + spot.width / 2 - box.left, spot.top + spot.height / 2 - box.top])
    const clear = state.clouds ? clearAt(frame, lat, lng) : null

    element.dataset.clear = clear === null ? '' : clear ? 'yes' : 'no'
  }
}

function preload() {
  if (theMap) state.frames.forEach((_, index) => addFrame(theMap, index))
}

listeners.add(() => draw())



// HOSTS

function useHost(where, tag = 'div') {
  const [host] = useState(() => document.createElement(tag))

  useEffect(() => {
    function attach() {
      const spot = where(host)

      if (spot && !spot.placed) spot.parent.insertBefore(host, spot.before ?? null)
    }

    const watcher = new MutationObserver(attach)

    attach()
    watcher.observe(document.body, { childList: true, subtree: true })

    return () => watcher.disconnect()
  }, [host, where])

  return host
}

const inBox = host => {
  const box = document.querySelector('.map-answer-box')
  const how = box?.querySelector(':scope > .map-how')

  return box && { parent: box, before: how, placed: host.parentNode === box && host.nextSibling === how }
}

const inLayers = host => {
  const list = document.querySelector('#map-layers ul')

  return list && { parent: list, before: null, placed: host.parentNode === list }
}

const inBar = host => {
  const bar = document.querySelector('.map-bottom-bar')

  return bar && { parent: bar, before: null, placed: host.parentNode === bar }
}



// PANEL PARTS

function HourByHour() {
  const s = useStore()
  const { hours } = clearRuns(HOME)

  if (!hours.length) return null

  return (
    <details className="map-how cloud-hours">
      <summary>Clouds here tonight, hour by hour</summary>
      <table>
        <tbody>
          {hours.map(({ time, hour }) => {
            const cover = Math.round(coverAt(s.grid, hour, HOME.latitude, HOME.longitude))

            return (
              <tr key={time}>
                <th scope="row">{clock(time, false)}</th>
                <td>{cloudWord(cover)}</td>
                <td>{cover}%</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </details>
  )
}

function Answer() {
  const s = useStore()

  if (s.status) return <div className="cloud-answer"><b>Clouds tonight</b>{s.status}</div>
  if (!s.night) return null

  const { line, note, place } = answer()

  return (
    <div className="cloud-answer">
      <p>
        <b>Clouds tonight{s.sky === 'sample' && ' (made-up sample)'}</b>
        {line}
        {note && <small>{note}</small>}
        {place && <><br /><a href={directions(place)} target="_blank" rel="noreferrer">Get directions</a></>}
      </p>
      {s.grid && <HourByHour />}
    </div>
  )
}



// LAYERS MENU

function CloudSwitch() {
  const s = useStore()

  return (
    <>
      <button type="button" className="map-switch" role="switch" aria-checked={s.clouds} onClick={() => set({ clouds: !s.clouds })}>
        <span>
          Clouds
          <small>Satellite photos, last 3 hours</small>
        </span>
        <i aria-hidden="true" />
      </button>

      {s.clouds && (
        <fieldset className="map-view-choice">
          <legend className="visually-hidden">Show clouds near you ({REACH_MILES} miles) or worldwide</legend>
          <div className="map-choice-track">
            {[['near', 'Near you'], ['world', 'Worldwide']].map(([value, name]) => (
              <label key={value}>
                <input type="radio" name="clouds-reach" value={value} checked={s.reach === value} onChange={() => set({ reach: value })} />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </>
  )
}



// TIMELINE

let timer = null

function play() {
  if (state.playing) {
    clearInterval(timer)
    set({ playing: false })
    return
  }

  preload()
  set({ playing: true, index: 0 })
  timer = setInterval(() => {
    if (state.index >= state.frames.length - 1) {
      clearInterval(timer)
      set({ playing: false })
      return
    }

    set({ index: state.index + 1 })
  }, 450)
}

function readout(frame) {
  if (!frame) return ''

  const ago = Math.round((Date.now() - frame.time) / 60000)

  return [clock(frame.time), ago < 60 ? `${ago} minutes ago` : `${Math.round(ago / 6) / 10} hours ago`]
}

function Icon({ d, filled }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={filled ? 2 : 2.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Timeline() {
  const s = useStore()

  if (!s.clouds) return null
  if (!s.frames.length) return s.status ? <div className="cloud-timeline">{s.status}</div> : null

  const frame = s.frames[s.index]
  const [time, ago] = readout(frame)
  const latest = s.index === s.frames.length - 1

  const controls = (
    <div className="cloud-controls">
      <button type="button" aria-label="Earlier photo" title="Earlier photo" onClick={() => set({ index: Math.max(0, s.index - 1) })}><Icon d="M15 6l-6 6 6 6" /></button>
      <button type="button" aria-label={s.playing ? 'Pause' : 'Play the last 3 hours'} title={s.playing ? 'Pause' : 'Play the last 3 hours'} onClick={play}>{s.playing ? <Icon d="M9 6.5v11M15 6.5v11" /> : <Icon d="M9 6.8v10.4l8.2-5.2z" filled />}</button>
      <button type="button" aria-label="Later photo" title="Later photo" onClick={() => set({ index: Math.min(s.frames.length - 1, s.index + 1) })}><Icon d="M9 6l6 6-6 6" /></button>
    </div>
  )

  const ruler = (
    <div className="cloud-ruler">
      <input type="range" min="0" max={s.frames.length - 1} value={s.index} aria-label="Photo time" aria-valuetext={`${time}, ${ago}`} onChange={event => set({ index: Number(event.target.value) })} />
      <div className="cloud-parts" aria-hidden="true">
        <span>3 hours ago</span>
        <span>Now</span>
      </div>
    </div>
  )

  return (
    <div className="cloud-timeline">
      <p className="cloud-readout" aria-live="polite">
        <strong>{latest ? 'Latest satellite photo of clouds' : 'Satellite photo of clouds'}</strong>
        <span>Taken at {time} · {ago}</span>
      </p>
      {controls}
      {ruler}
    </div>
  )
}



// OPTIONS

function Options() {
  const s = useStore()

  return (
    <div className="mock-options" data-hidden={s.hidden || undefined}>
      {CHOICES.map(choice => (
        <div key={choice.key}>
          <span>{choice.label}</span>
          {choice.options.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={s[choice.key] === value} onClick={() => set({ [choice.key]: value, ...(choice.key === 'sky' && { grid: s.grids[value] }) })}>{label}</button>
          ))}
        </div>
      ))}
      <p>Mockup: real satellite photos from the last 3 hours. Turn clouds on or off, or switch Near you / Worldwide, in the Layers menu. “Sample night” makes up a partly cloudy forecast so the sentence has something to say.</p>
      <button type="button" className="mock-hide" onClick={() => set({ hidden: !s.hidden })}>{s.hidden ? 'Show options' : 'Hide options'}</button>
    </div>
  )
}



// MOCKUP

function Mockup() {
  const panel = useHost(inBox)
  const bar = useHost(inBar)
  const layers = useHost(inLayers, 'li')

  return (
    <>
      <Options />
      {createPortal(<Answer />, panel)}
      {createPortal(<CloudSwitch />, layers)}
      {createPortal(<Timeline />, bar)}
    </>
  )
}

load()

createRoot(document.getElementById('root')).render(
  <MemoryRouter initialEntries={['/map']}>
    <PlaceProvider>
      <SettingsProvider>
        <App />
        <Mockup />
      </SettingsProvider>
    </PlaceProvider>
  </MemoryRouter>
)
