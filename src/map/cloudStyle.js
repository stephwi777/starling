import { toRed } from './redLight.js'
import { ringLine, tileSpot } from './cloudMath.js'
import { cloudTileUrl } from './cloudUrls.js'



// SETTINGS

export const CLOUD_PREFIX = 'clouds-'
export const RING_ID = 'clouds-ring'

const CLOUDS_MAX_ZOOM = 8
const CLOUD_TILE = 256
const MAP_TILE = 512
const EDGE_LAT = 85.0511
const RING_COLOR = '#b4b6dc'



// RING

export function ringBounds(home) {
  const line = ringLine(home)
  const lons = line.map(([lon]) => lon)
  const lats = line.map(([, lat]) => lat)

  return [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]]
}



// STYLE

export function cloudId(frame) {
  return `${CLOUD_PREFIX}${frame.time}-${frame.sharp ? 'sharp' : 'world'}-${frame.world}-${frame.worldNext ?? 'none'}`
}

export function addClouds(style, { frames, loading, shownFrame, near, light }) {
  const border = style.layers.findIndex(layer => layer.id.startsWith('boundary'))
  const shownId = cloudId(shownFrame)
  const drawn = new Map([...loading.map(i => frames[i]).filter(Boolean), shownFrame].map(frame => [cloudId(frame), frame]))
  const layers = [...drawn].map(([id, frame]) => {
    style.sources[id] = { type: 'raster', tiles: [cloudTileUrl(frame, { near, light })], tileSize: CLOUD_TILE, maxzoom: CLOUDS_MAX_ZOOM, attribution: 'Clouds: NOAA nowCOAST' }

    return { id, type: 'raster', source: id, paint: { 'raster-opacity': id === shownId ? 1 : 0, 'raster-opacity-transition': { duration: 0 }, 'raster-fade-duration': 0 } }
  })

  if (near) {
    style.sources[RING_ID] = { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ringLine(near) } } }
    layers.push({ id: RING_ID, type: 'line', source: RING_ID, paint: { 'line-color': light === 'red' ? toRed(RING_COLOR) : RING_COLOR, 'line-width': 1.6, 'line-dasharray': [3, 3], 'line-opacity': 0.8 } })
  }

  style.layers.splice(border, 0, ...layers)
}



// TILES IN VIEW

export function cloudView({ west, south, east, north }, zoom) {
  const z = Math.min(Math.max(Math.round(zoom + Math.log2(MAP_TILE / CLOUD_TILE)), 0), CLOUDS_MAX_ZOOM)
  const n = 2 ** z
  const row = lat => Math.min(tileSpot(z, 0, Math.min(Math.max(lat, -EDGE_LAT), EDGE_LAT)).y, n - 1)
  const column = lon => Math.floor(((lon + 180) / 360) * n)

  return `${z}/${column(west)}/${column(east)}/${row(north)}/${row(south)}`
}

export function inCloudView(tile, view) {
  if (!view) return false

  const [z, left, right, top, bottom] = view.split('/').map(Number)
  const [tz, x, y] = tile.split('/').map(Number)
  const n = 2 ** z

  if (tz !== z || y < top || y > bottom) return false

  return right - left + 1 >= n || (((x - left) % n) + n) % n <= right - left
}
